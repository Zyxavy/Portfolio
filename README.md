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

All text, records, and links live in `src/data/records.ts`. The page, styles, and components read from that file. Internal links and asset paths must use `import.meta.env.BASE_URL`, because the site is served under `/Portfolio/`.

## Deployment

`.github/workflows/deploy.yml` runs on every push to `main` (and on manual dispatch). It builds with `withastro/action`, runs `pnpm check:content` against the built output, then publishes with `actions/deploy-pages`.

In the repository settings, set **Pages > Source** to **GitHub Actions**.
