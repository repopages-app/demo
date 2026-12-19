# RepoPages demo

[![Sync to Confluence](https://github.com/repopages-app/demo/actions/workflows/repopages.yml/badge.svg)](https://github.com/repopages-app/demo/actions/workflows/repopages.yml)
[![Uses repopages-app/ci](https://img.shields.io/badge/uses-repopages--app%2Fci%40v1-2ea44f?logo=github)](https://github.com/marketplace/actions/repopages-for-confluence)
[![Atlassian Marketplace](https://img.shields.io/badge/Atlassian%20Marketplace-RepoPages-0052CC)](https://marketplace.atlassian.com/apps/3052580529/repopages-real-pages-from-git-markdown?hosting=cloud&tab=overview)

The reference setup for [RepoPages](https://marketplace.atlassian.com/apps/3052580529/repopages-real-pages-from-git-markdown?hosting=cloud&tab=overview): a `docs/` folder of Markdown files published to Confluence as real pages on every push to `main`.

Edit anything under `docs/`, push, and the matching Confluence page is updated within seconds. Folders become parent pages, relative links become page links, Mermaid and PlantUML fences become diagrams. Rename a file and its page moves. Delete a file and its page is archived.

## Set this up for your own repository

1. **Install RepoPages** on your Confluence site from the [Atlassian Marketplace](https://marketplace.atlassian.com/apps/3052580529/repopages-real-pages-from-git-markdown?hosting=cloud&tab=overview).
2. **Map a space** in Confluence under Settings → RepoPages. This gives you a sync URL and a secret (shown once).
3. **Add the secrets** to your repository: `REPOPAGES_URL` and `REPOPAGES_SECRET` under Settings → Secrets and variables → Actions.
4. **Copy the workflow**: [`.github/workflows/repopages.yml`](.github/workflows/repopages.yml) is the whole integration. Push a Markdown change to `main`, or run the workflow manually with "full import" checked to publish everything at once.

The app never connects to your Git host. The only thing that reads the repository is this workflow, and the push to Confluence is signed with the secret. Private, self-hosted and VPN-only repositories work unchanged.

## What's in `docs/`

- [index.md](docs/index.md): the space home page
- [getting-started.md](docs/getting-started.md): the setup walk-through as a published page
- [how-it-works.md](docs/how-it-works.md): architecture, with a Mermaid sequence diagram
- [guides/authoring.md](docs/guides/authoring.md): writing pages with links, tables and images
- [guides/diagrams.md](docs/guides/diagrams.md): Mermaid and PlantUML, including how a broken diagram fails safely

[`AGENTS.md`](AGENTS.md) shows a convention for keeping these pages honest: it maps code areas to the pages that describe them, so a coding agent updates the mapped pages in the same pull request that changes the behaviour.

## Resources

- [RepoPages on the Atlassian Marketplace](https://marketplace.atlassian.com/apps/3052580529/repopages-real-pages-from-git-markdown?hosting=cloud&tab=overview)
- [CI client, GitHub action and Docker image](https://github.com/repopages-app/ci) (MIT)
