import type { System } from './systems';

const overview: System = {
  id: 'betterpalo', name: 'BetterPalo', height: 626,
  summary: 'Editors check municipal records before publication. Cloudflare serves the finished guides. Residents can search, print and save them without sending a query to an application server.',
  decisions: [
    ['Build guides before a visit', 'Cloudflare serves files without a database query. A correction needs editorial review and a release before residents see it.'],
    ['Search in the browser', 'The browser downloads the index and searches locally. Search needs JavaScript, but residents can still browse directory links without it.'],
    ['Prefer the latest guide', 'The browser checks the network first. Only a network failure permits a saved copy less than 30 days old. A live 404 keeps a withdrawn guide out of circulation.'],
  ],
  zones: [
    ['Editorial team', 12, 24, 296, 376],
    ['On the device', 360, 228, 396, 377],
    ['Production', 812, 24, 296, 376],
  ],
  nodes: [
    ['Editors', 'Source review in Git', 'screen', 160, 112,
      'An editor checks each guide against an official source and records the edition, reviewer and dates in Git. The municipal office handles the application.'],
    ['GitHub Actions', 'Build and tests', 'worker', 560, 112,
      'The workflow validates the records, builds the site and tests the output. An eligible release from main deploys the same files that passed those checks.'],
    ['Cloudflare', 'Workers Static Assets', 'cloud', 960, 112,
      'Cloudflare serves prebuilt pages, search files and downloads. Opening a guide requires no database query or server rendering.'],
    ['Browser', 'Service directory', 'screen', 560, 320,
      'Residents can follow directory links without JavaScript. They can check the source, print the guide or save it as a PDF before visiting the office.'],
    ['Pagefind', 'Local search', 'search', 560, 516,
      'The browser downloads the search index as needed and runs the query locally. Search requires JavaScript, but the directory links work independently.'],
    ['GitHub Issues', 'Correction reports', 'logs', 160, 320,
      'Residents can report an error through a GitHub form. Editors review the report and edit the source record. The correction appears after the next release.'],
    ['Release checks', 'Production tests', 'check', 960, 320,
      'The workflow repeats a failed production check before attempting a rollback. A separate hourly monitor tracks outages in GitHub Issues.'],
    ['OpenStreetMap', 'External map tiles', 'cloud', 960, 516,
      'Opening the map loads Leaflet. BetterPalo supplies barangay boundaries as GeoJSON. The browser requests tiles from OpenStreetMap only when the resident opens the map.'],
  ],
  routes: [
    ['Find a guide', 'A resident can search for a business permit, check the fees and print the steps. Cloudflare sends static files and the browser searches them locally.', [
      [0,'Editors commit the reviewed records.',1,'M272 112H448',undefined,['YAML records',373,97]],
      [1,'GitHub Actions deploys the tested files.',2,'M672 112H848',undefined,['Tested files',741,97]],
      [2,'The browser downloads the guide and search files.',3,'M884 156V191H560V276',undefined,['HTTPS',700,179]],
      [3,'Pagefind runs the search on the device.',4,'M560 364V472',undefined,['Local query',618,423]],
    ]],
    ['Open the map', 'The browser contacts OpenStreetMap only when a resident opens the map. Browsing the directory does not load third-party tiles.', [
      [3,'Leaflet requests the tiles for the visible area.',7,'M672 344H718V516H848','optional',['Map tiles',798,501]],
    ]],
    ['Report an error', 'A resident reports a mistake on GitHub. The editorial team checks the source before changing the guide. A new release publishes the correction.', [
      [3,'The resident opens the correction form.',5,'M448 320H272','optional',['Report',403,305]],
      [5,'An editor reviews the report and updates the record in Git.',0,'M160 276V156',undefined,['Review',202,218]],
    ]],
    ['Failed release', 'If production checks fail twice, the workflow tries to roll back only if it recorded the previous version. The hourly monitor tracks outages separately.', [
      [2,'The workflow tests the live site and repeats a failed check.',6,'M926 156V276',undefined,['Retest',890,231]],
      [6,'The workflow attempts to restore the previous version when available.',2,'M1010 276V156','optional',['Rollback',1058,231]],
    ], 'recovery'],
  ],
};

const publishing: System = {
  id: 'betterpalo-publishing', name: 'Publishing', height: 640,
  summary: 'The business permit guide starts with the 2026 Citizen\'s Charter. Editors record the requirements, fees and steps once. Astro uses the same record for the English and Filipino pages.',
  zones: [
    ['GitHub Actions', 6, 20, 1108, 602],
    ['Guide generation', 28, 212, 1064, 177],
    ['Release', 28, 442, 672, 158],
  ],
  nodes: [
    ['Service record', 'YAML in Git', 'file', 160, 110,
      'The record lists the requirements, fees and application steps. It also identifies the office and the edition of the source that the editor checked.'],
    ['Zod schemas', 'Astro collections', 'check', 560, 110,
      'Astro loads the records and uses Zod to check their structure. An invalid record stops the build. A valid draft can stay in Git without appearing on the site.'],
    ['Publishing rules', 'Verification history', 'check', 960, 110,
      'A verified guide needs a source, retrieval date, reviewer, verification date, edition and office. Tourism listings can carry an unverified label, but service guides cannot.'],
    ['One match?', 'Office name', 'decision', 960, 305,
      'The directory matches the office name against verified offices. Only one exact match allows the guide to show a phone number.'],
    ['Astro', 'English and Filipino', 'worker', 560, 305,
      'Astro builds /services/business-permit/ and /fil/services/business-permit/ using the same record. A translation notice identifies text that is still in English.'],
    ['Pagefind', 'Search index', 'search', 160, 305,
      'Pagefind indexes the HTML that Astro generated. A draft has no public page, so it cannot appear in search results.'],
    ['Site files', 'Pages, index and data', 'file', 160, 516,
      'The output folder also includes a legislation snapshot at /open-data/legislation.json. Changes to the data appear with the next release.'],
    ['Release checks', 'Tests and audits', 'check', 560, 516,
      'The workflow checks for sample content and runs Playwright, accessibility and Lighthouse checks. The deploy job downloads the tested output instead of rebuilding it.'],
    ['No phone listed', 'Guide stays public', 'outcome', 960, 516,
      'If no verified office matches or several offices share the name, the guide still lists the requirements. It omits the phone number to avoid directing residents to the wrong office.'],
  ],
  routes: [
    ['Verify a guide', 'A valid draft stays in Git. A guide marked verified must identify its source and office and record who checked the information and when.', [
      [0,'Astro reads the service record.',1,'M272 110H448',undefined,['Record fields',360,96]],
      [1,'The publication rules check the evidence for a verified guide.',2,'M672 110H848',undefined,['Valid record',760,96]],
      [2,'The directory looks up the named office.',3,'M960 154V235',undefined,['Office name',1022,188]],
      [3,'One verified match supplies the office contact.',4,'M834 305H672',undefined,['Yes · contact',751,291]],
    ]],
    ['Build and test', 'Astro generates both language versions and the public data files. Pagefind adds its index to the same folder. The deployment uses the files that passed the tests.', [
      [4,'Pagefind reads the searchable pages.',5,'M448 305H272',undefined,['Public HTML',360,291]],
      [5,'Pagefind writes the search index.',6,'M160 349V472',undefined,['Index',197,415]],
      [4,'Astro writes the pages and downloadable data.',6,'M504 349V421H240V472',undefined,['Pages and JSON',376,411],'parallel'],
      [6,'GitHub Actions tests the finished site.',7,'M272 516H448',undefined,['Site build',360,502]],
    ]],
    ['Unclear office', 'Two verified offices share a name, or the directory has no match. BetterPalo publishes the guide without a phone number so residents can still check the requirements.', [
      [3,'The lookup finds no unique contact.',8,'M960 375V472','optional',['No',990,420]],
      [8,'Astro builds both pages without the phone number.',4,'M848 516H778V374H624V349',undefined,['Guide only',720,364]],
    ], 'recovery'],
  ],
};

const offline: System = {
  id: 'betterpalo-offline', name: 'Offline guides', height: 800,
  summary: 'When a resident reopens a guide, the browser asks Cloudflare for the latest page first. Only a network failure lets the browser use a saved copy.',
  zones: [
    ['Browser', 8, 22, 720, 372],
    ['Offline', 8, 454, 1104, 322],
  ],
  nodes: [
    ['Reopen guide', 'Service page', 'screen', 160, 112,
      'A resident opens a guide they visited before. In production the browser can save the first visit even if the page loaded before the service worker took control.'],
    ['Service worker', 'Browser navigation', 'worker', 560, 112,
      'This worker runs in the browser. It asks for a fresh guide before checking local storage. Cloudflare Workers Static Assets hosts the files separately.'],
    ['Cloudflare', 'Published guide', 'cloud', 960, 112,
      'Cloudflare returns the published HTML or an HTTP error. An error response still means the site was reachable.'],
    ['Current guide', 'Live HTML', 'file', 160, 316,
      'The reader sees the latest published guide. Its verification date tells the reader when a reviewer checked the source.'],
    ['Guide cache', '30 pages maximum', 'db', 960, 532,
      'The browser keeps up to 30 guide pages and selected assets. It records when it saved each page and refreshes the copy after a successful visit.'],
    ['HTTP error', 'Live response', 'outcome', 960, 316,
      'If Cloudflare returns a 404 for a withdrawn guide, the service worker passes it through. An older copy cannot override that response.'],
    ['Saved guide', 'Save date visible', 'file', 160, 532,
      'During an outage, the reader can open a copy less than 30 days old. The save date shows when this browser stored the page. The verification date refers to the editorial review.'],
    ['No offline copy', 'Missing or expired', 'outcome', 960, 705,
      'The browser cannot show a guide offline if it never saved the page or the copy is at least 30 days old. The resident needs a connection to request the page again.'],
    ['Response?', 'Network', 'decision', 560, 316,
      'A successful page refreshes the saved copy. An HTTP error reaches the reader. Only a network failure triggers the offline check.'],
    ['Under 30 days?', 'Saved guide', 'decision', 560, 532,
      'A missing copy and a copy at least 30 days old both leave the guide unavailable offline.'],
  ],
  routes: [
    ['Refresh a guide', 'A successful visit displays the latest guide and refreshes the local copy. The browser records the save date separately from the date an editor verified the guide.', [
      [0,'The browser sends the navigation request to its service worker.',1,'M272 112H448',undefined,['Open guide',360,98]],
      [1,'The worker requests the latest page.',2,'M672 98H848',undefined,['HTTPS',778,84]],
      [2,'The worker checks the response.',8,'M960 156V202H560V246'],
      [8,'The browser displays the live guide.',3,'M434 316H272',undefined,['HTML',350,302]],
      [8,'The worker saves the page and the time of the visit.',4,'M637 343V412H960V477',undefined,['Refresh copy',800,401],'parallel'],
    ]],
    ['Network outage', 'The connection drops. The browser finds a copy less than 30 days old and shows the date it saved the page.', [
      [8,'The request fails without a response. The worker checks the local copy.',9,'M560 386V462','optional',['Network failure',485,419]],
      [4,'The cache supplies the save date.',9,'M860 532H686',undefined,['Save date',775,517]],
      [9,'The browser displays the recent copy.',6,'M434 532H272',undefined,['Yes',357,517]],
    ], 'recovery'],
    ['Expired copy', 'The guide is unavailable offline when the copy is at least 30 days old or the browser never saved it.', [
      [8,'The worker checks the cache after a network failure.',9,'M560 386V462','optional',['Network failure',485,419]],
      [9,'The browser has no recent guide to display.',7,'M560 602V705H848',undefined,['No · missing or expired',708,690]],
    ], 'recovery'],
    ['Withdrawn guide', 'Cloudflare returns a 404. The reader sees that response even if the browser saved the guide yesterday.', [
      [1,'The worker asks for the published page.',2,'M672 98H848',undefined,['HTTPS',778,84]],
      [2,'The worker receives the live response.',8,'M960 156V202H560V246'],
      [8,'The worker passes the error through without opening the cache.',5,'M686 316H848',undefined,['HTTP error',774,301]],
    ], 'recovery'],
  ],
};

export default { ...overview, views: [publishing, offline] } satisfies System;
