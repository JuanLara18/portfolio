# System diagrams

Two views of how juanlara.dev works, from the domain to the reader's browser. The labels are in Spanish.

The source is [`site.drawio`](site.drawio), one file with two pages. Open it at [app.diagrams.net](https://app.diagrams.net) or in the draw.io desktop app.

## 1. How the components talk

Every message between GitHub, Cloudflare DNS, the certificate authority, the browser and R2, in three moments: connecting the domain (once), publishing a change, and opening a page.

![Sequence of messages between the components of juanlara.dev](messages.png)

Three facts that explain most failures:

- **The DNS only answers with an address.** The site itself travels straight from GitHub Pages to the browser. The only thing Cloudflare serves is the narration, from R2.
- **GitHub finds the site by name.** Many sites share the same four addresses. The browser sends `Host: juanlara.dev`, and GitHub matches it with the custom domain set in the repository's Pages settings.
- **Publishing never touches the domain.** If the domain fails, look at part A. If a change does not show up, look at part B.

## 2. The full lifecycle

Five lanes: create, review, publish, serve and maintain, with the decisions and what happens when a check fails.

![Lifecycle of a change, from an idea to a served page, plus maintenance](lifecycle.png)

## Updating them

1. Edit `site.drawio`.
2. Export each page as PNG at 200 % (File › Export as › PNG) over `messages.png` and `lifecycle.png`.
3. Update the date at the bottom right of the page, and commit the three files together.

The repository is public: keep payment details, account data and verification codes out of the diagrams.
