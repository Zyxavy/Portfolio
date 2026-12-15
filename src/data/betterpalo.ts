import type { System } from './systems';

export default {
  id: 'betterpalo', name: 'BetterPalo', height: 380,
  summary: 'BetterPalo publishes a service guide only after a maintainer verifies its source. Astro builds the pages in advance, and residents search them in their browser.',
  zones: [['Build time', 284, 22, 828, 145], ['Browser', 8, 200, 265, 164]],
  nodes: [
    ['YAML records', 'Service guides', 'file', 140, 100,
      'Maintainers write one file per service and keep a separate list of offices. Each guide uses its file name as the service ID in the page address.'],
    ['Zod schemas', 'Required fields', 'check', 420, 100,
      'Zod stops the build if a verified guide lacks its source, edition, office or review history. That history names the reviewer and records when they checked the guide.'],
    ['Publishing rules', 'Verified guides', 'check', 700, 100,
      'Drafts stay out of the public directory. A guide gets contact details only when its office name matches exactly one verified office.'],
    ['Astro', 'English and Filipino', 'worker', 980, 100,
      'Astro builds a page for each language. When a guide still needs translation, the Filipino page shows the English text with a notice.'],
    ['Pagefind', 'Search index', 'search', 980, 280,
      'Pagefind indexes the pages Astro generated. A draft never enters the index because it has no public page.'],
    ['Static files', 'Pages and index', 'file', 700, 280,
      'The build puts the pages and search index in the same folder. GitHub Actions deploys that folder only after the tests and Lighthouse checks pass.'],
    ['Cloudflare', 'Static hosting', 'cloud', 420, 280,
      'Cloudflare Workers serves the files directly. Opening a guide requires no server code or database query.'],
    ['Resident', 'Local search', 'screen', 140, 280,
      'The browser loads Pagefind when a resident starts a search. If they change the query, only the latest search can update the results.'],
  ],
  routes: [
    ['Publish a guide', 'A missing source stops the build for a verified guide. If several offices match the name in the guide, the directory lists it under "Other offices" without an office link.', [
      [0,'Astro loads the service file.',1,'M252 100H308'],
      [1,'Zod checks the required fields.',2,'M532 100H588'],
      [2,'The directory passes verified guides to Astro.',3,'M812 100H868'],
      [3,'Astro writes both language versions.',5,'M920 144V190H700V236'],
    ]],
    ['Search locally', 'Pagefind builds the index before deployment. The browser fetches search files from Cloudflare and runs each query locally.', [
      [3,'Astro supplies the public pages.',4,'M980 144V236'],
      [4,'Pagefind writes the index alongside the pages.',5,'M868 280H812'],
      [5,'GitHub Actions deploys the static files.',6,'M588 280H532'],
      [6,'Cloudflare sends the search files to the browser.',7,'M308 280H252'],
    ]],
  ],
} satisfies System;
