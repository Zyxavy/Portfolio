# Portfolio

Static portfolio for Kent Andrew Parejas (Zyxavy), built with Astro and deployed to GitHub Pages at `https://zyxavy.github.io/Portfolio/`.

## Local development

Requires Node 24 (see `.nvmrc`) and pnpm 12.

```sh
pnpm install
pnpm dev        # http://localhost:4321/Portfolio/
pnpm build      # static output in dist/
pnpm preview    # serve dist/ locally
pnpm check:content  # scan dist/ for banned strings and links missing the /Portfolio/ base
pnpm astro check    # type-check Astro and TypeScript files
```

## Editing content

Project facts, records, and links live in `src/data/records.ts`. Diagram nodes, boundaries and connections live in `src/data/systems.ts`. Each connection supplies a text description for narrow screens. Use the same project ID for the record and diagram. Internal links and asset paths must use `import.meta.env.BASE_URL`, because the site is served under `/Portfolio/`.

## Deployment

`.github/workflows/deploy.yml` runs on every push to `main` (and on manual dispatch). It builds with `withastro/action`, runs `pnpm check:content` against the built output, then publishes with `actions/deploy-pages`.

In the repository settings, set **Pages > Source** to **GitHub Actions**.

## Portfolio layout

See [PRODUCT.md](PRODUCT.md) for the audience and [DESIGN.md](DESIGN.md) for typography, artwork and responsive behavior. The homepage lives in `src/pages/index.astro` and shared styles in `src/styles/global.css`. The generated landscape and its matching paper tile are local WebP files in `public/`.

Set `featured` to move a project between Selected work and Other explorations. Keep IDs stable so links such as `#record-betterpalo` continue to open the matching project. After edits, check those links and the mobile layout in preview.
