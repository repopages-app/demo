// Docs check: asks Claude whether the documentation pages mapped in AGENTS.md
// still describe the code, for the pages a pull request touches.
//
//   node .github/docs-check/check.mjs --base=origin/main   pull request mode: pages whose code or text changed since base
//   node .github/docs-check/check.mjs --all                every mapping, against the whole current code
//   add --dry-run to print what would be sent, without calling the API
//
// Writes docs-check-report.md and exits 1 when a page is outdated.
// Needs ANTHROPIC_API_KEY (a repository secret in CI).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";

const args = process.argv.slice(2);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
const dryRun = args.includes("--dry-run");
const all = args.includes("--all");
const base = opt("base") ?? "origin/main";
const reportPath = opt("report") ?? "docs-check-report.md";

const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const lines = (s) => s.split("\n").filter(Boolean);
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "(this file does not exist)");

// AGENTS.md lines like:  - .github/workflows/repopages.yml → docs/getting-started.md, docs/how-it-works.md
function readMap() {
  const map = [];
  for (const line of fs.readFileSync("AGENTS.md", "utf8").split("\n")) {
    const m = line.match(/^- (\S+)\s+→\s+(.+)$/);
    if (!m) continue;
    const docs = [...m[2].matchAll(/(docs\/\S+?\.md)/g)].map((x) => x[1]);
    if (docs.length) map.push({ code: m[1], docs });
  }
  return map;
}
const covers = (file, code) => (code.endsWith("/") ? file.startsWith(code) : file === code);

const map = readMap();
const tracked = lines(git("ls-files"));
const changed = all ? tracked : lines(git("diff", "--name-only", `${base}...HEAD`));
// A page is checked when its mapped code changed, or when the page itself changed.
const docs = [...new Set([
  ...map.filter((m) => changed.some((f) => covers(f, m.code))).flatMap((m) => m.docs),
  ...changed.filter((f) => map.some((m) => m.docs.includes(f))),
])].filter((d) => fs.existsSync(d));
// Each checked page is compared with all the current code mapped to it.
const codeFiles = tracked.filter((f) => fs.existsSync(f) && map.some((m) => m.docs.some((d) => docs.includes(d)) && covers(f, m.code)));
const changedCode = changed.filter((f) => codeFiles.includes(f));

if (docs.length === 0) {
  fs.writeFileSync(reportPath, "### Docs check\n\nThis pull request changes no mapped code and no mapped page. Nothing to check.\n");
  console.log("No mapped code or page changed.");
  process.exit(0);
}

const section = (tag, path, body) => `<${tag} path="${path}">\n${body}\n</${tag}>`;
let codeText = codeFiles.map((f) => section("code_file", f, read(f))).join("\n\n");
if (!all && changedCode.length) codeText = `<diff base="${base}">\n${git("diff", `${base}...HEAD`, "--", ...changedCode)}\n</diff>\n\n${codeText}`;
const pagesText = docs.map((d) => section("page", d, read(d))).join("\n\n");

const system = `You check whether documentation pages still describe the code correctly.
A page is outdated when a reader who follows it would get a different result than the code now gives:
a wrong name, value, path, option, trigger, step, default or behaviour, or a code sample that no longer matches the real file.
Do not report wording, style, or details the page simply leaves out. Report only what the code shown here proves.
For every problem, quote the exact text from the page, say what the code does instead, and give the corrected text.
In the explanation, wrap file names, paths, options and code in backticks.
When you quote or correct a code sample, give only its lines, without the Markdown fence lines around it.`;

const user = `${all || !changedCode.length ? "Current code" : "A pull request changed this code (diff first, then the full files)"}:

${codeText}

Documentation pages that describe this code:

${pagesText}

Check each page against the code.`;

const schema = {
  type: "object",
  properties: {
    pages: {
      type: "array",
      items: {
        type: "object",
        properties: {
          path: { type: "string" },
          status: { type: "string", enum: ["accurate", "outdated"] },
          problems: {
            type: "array",
            items: {
              type: "object",
              properties: {
                quote: { type: "string" },
                problem: { type: "string" },
                fix: { type: "string" },
              },
              required: ["quote", "problem", "fix"],
              additionalProperties: false,
            },
          },
        },
        required: ["path", "status", "problems"],
        additionalProperties: false,
      },
    },
  },
  required: ["pages"],
  additionalProperties: false,
};

console.log(`Code: ${codeFiles.join(", ")}\nPages: ${docs.join(", ")}`);
if (dryRun) {
  console.log(`\n--- system ---\n${system}\n\n--- user (${user.length} chars) ---\n${user}`);
  process.exit(0);
}

const client = new Anthropic();
const response = await client.beta.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
  system,
  messages: [{ role: "user", content: user }],
  output_config: { format: { type: "json_schema", schema } },
});

if (response.stop_reason === "refusal") {
  console.error("The model declined the request:", response.stop_details?.explanation ?? "");
  process.exit(2);
}
const text = response.content.find((b) => b.type === "text")?.text ?? "";
const result = JSON.parse(text);

// Quotes and fixes are shown as code blocks, indented to sit inside the numbered item.
// The fence is longer than any run of backticks in the text, so the text cannot close it.
// Drops a fence line the model copied from the page, such as ```yaml at the start and ``` at the end.
const unfence = (t) => t.replace(/\n+$/, "").replace(/^\s*(`{3,}|~{3,})[^\n]*\n/, "").replace(/\n\s*(`{3,}|~{3,})\s*$/, "");
const block = (t) => {
  t = unfence(t);
  const fence = "`".repeat(Math.max(3, ...(t.match(/`+/g) ?? []).map((r) => r.length + 1)));
  return [fence, ...t.split("\n"), fence].map((l) => `   ${l}`).join("\n");
};
const outdated = result.pages.filter((p) => p.status === "outdated");
let report = "### Docs check\n\n";
if (outdated.length === 0) {
  const n = result.pages.length;
  report += `${n === 1 ? "The mapped page still matches" : `All ${n} mapped pages still match`} the code:\n\n${result.pages.map((p) => `- \`${p.path}\``).join("\n")}\n`;
} else {
  report += `${outdated.length} of ${result.pages.length} mapped pages no longer match the code.\n`;
  for (const p of result.pages) {
    if (p.status === "accurate") {
      report += `\n**\`${p.path}\`**: still accurate\n`;
      continue;
    }
    report += `\n**\`${p.path}\`**: outdated\n`;
    p.problems.forEach((x, i) => {
      report += `\n${i + 1}. ${x.problem}\n\n   The page says:\n\n${block(x.quote)}\n\n   Suggested text:\n\n${block(x.fix)}\n`;
    });
  }
}
const { input_tokens: tin = 0, output_tokens: tout = 0 } = response.usage ?? {};
report += `\n<sub>Checked by ${response.model} · ${tin} input and ${tout} output tokens</sub>\n`;
fs.writeFileSync(reportPath, report);
console.log(report);
process.exit(outdated.length ? 1 : 0);
