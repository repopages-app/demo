# Agent instructions

## Documentation lives in docs/ and is published to Confluence from main
Pages are Markdown files. Diagrams are Mermaid fences. Images exported from other tools (draw.io, Excalidraw, screenshots) go in docs/img/ and are linked with relative paths.

## Code areas and the pages that describe them
- .github/workflows/repopages.yml → docs/getting-started.md, docs/how-it-works.md (the workflow in step 3, what a push sends)
- .github/workflows/docs-check.yml → docs/guides/docs-check.md
- .github/docs-check/check.mjs → docs/guides/docs-check.md

One line per code area: a path (a folder ends with /), an arrow, then the pages. The docs check in CI reads these lines.

## Rule for every change
Before finishing a change to a mapped path, open the pages listed for that area and check
whether they still describe the behaviour. If not, update them in the same change:
text, tables and the Mermaid diagram. If no page needs a change, say so in the PR
description with one sentence of reasoning.

## The check in CI
Every pull request runs `.github/docs-check/check.mjs`: it sends the pages whose code or text changed, with their mapped code, to Claude and
comments on the pull request when a page no longer matches. Fix the page in the same pull request.
