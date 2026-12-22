# Docs check

A page in this space is only useful while it matches the code. The docs check catches the moment it stops matching: on every pull request, before the merge publishes anything.

## How it works

1. `AGENTS.md` maps each code area to the pages that describe it, one line each:

   ```
   - .github/workflows/repopages.yml → docs/getting-started.md, docs/how-it-works.md
   ```

2. When a pull request changes a mapped file or a mapped page, the workflow `.github/workflows/docs-check.yml` runs `.github/docs-check/check.mjs`.
3. The script sends the pages involved, the code mapped to them and the diff of any changed code to Claude, and asks for a verdict per page: accurate, or outdated with the exact sentence that is wrong and a corrected version.
4. The verdict is posted as a comment on the pull request, and the check fails when a page is outdated. The author fixes the page in the same pull request.
5. After the merge, RepoPages publishes the corrected page to Confluence.

```mermaid
flowchart LR
    PR[Pull request] --> Map[AGENTS.md: which pages?]
    Map --> LLM[Claude compares code and pages]
    LLM -->|outdated| Comment[Comment on the PR, check fails]
    LLM -->|accurate| Merge[Merge]
    Comment --> Fix[Fix the page in the same PR] --> LLM
    Merge --> RP[RepoPages publishes to Confluence]
```

A pull request that changes no mapped code and no mapped page skips the call. A pull request that only edits a page is checked too, so a fix to a page is confirmed before it is published. Running the workflow by hand checks every mapping against the whole repository, which is useful after adding new mappings.

## Setup

- Add `ANTHROPIC_API_KEY` as an Actions secret.
- Add a line to `AGENTS.md` for each code area and its pages.

Pull requests from forks get no secrets, so the check skips them.
