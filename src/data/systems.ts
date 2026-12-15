// Node centres sit on a 280 × 180 grid. Routes end at the shape outline.
// Each connection also supplies the text alternative for small screens.
type Shape = 'screen' | 'api' | 'queue' | 'worker' | 'db' | 'ai' | 'logs' | 'file' | 'check' | 'search' | 'audio' | 'phone' | 'cloud';
type Node = [label: string, caption: string, shape: Shape, x: number, y: number];
type Link = [from: number, action: string, to: number, path: string, kind?: 'async' | 'optional'];
type Route = [title: string, description: string, links: Link[]];
export interface System {
  id: string;
  name: string;
  summary: string;
  height: number;
  zones: [name: string, x: number, y: number, width: number, height: number][];
  nodes: Node[];
  routes: Route[];
}

export const systems: System[] = [
  {
    id: 'selectory', name: 'Selectory', height: 556,
    summary: 'The web app starts a job and checks its progress. A Cloud Run worker owns the browser session, so the job can continue after the tab closes.',
    zones: [['Google Cloud', 285, 22, 830, 145], ['AI services', 568, 378, 545, 146]],
    nodes: [
      ['Next.js', 'Cloudflare Workers', 'screen', 140, 100],
      ['FastAPI', 'Cloud Run API', 'api', 420, 100],
      ['Cloud Tasks', 'Phase queue', 'queue', 700, 100],
      ['Playwright', 'Cloud Run worker', 'worker', 980, 100],
      ['Sentry', 'API exceptions', 'logs', 140, 280],
      ['Supabase', 'Auth & Postgres', 'db', 420, 280],
      ['Upstash Redis', 'Cache & cooldowns', 'db', 700, 280],
      ['AI pipeline', 'Verified results first', 'ai', 980, 280],
      ['Model pool', 'Fallback & retries', 'ai', 700, 460],
      ['Upstash Vector', 'Similarity search', 'db', 980, 460],
      ['Moodle', 'Quiz session', 'screen', 140, 460],
    ],
    routes: [
      ['Run a job', 'Next.js polls FastAPI for updates. Cloud Tasks dispatches each phase to a worker that runs Chromium in a separate process.', [
        [0,'Starts a run and polls',1,'M252 100H308'],
        [1,'Queues a phase',2,'M532 100H588','async'],
        [2,'Dispatches the phase',3,'M812 100H868','async'],
        [3,'Drives the browser session',10,'M1092 100H1119V542H140V504'],
      ]],
      ['Shared state', 'Postgres keeps the credit ledger, results and run history. Redis carries short-lived context between phases and shares model cooldowns across workers.', [
        [1,'Reserves credits and saves run state',5,'M420 144V225'],
        [1,'Stores phase context',6,'M474 144V185H650V229'],
        [3,'Reads and writes run state',5,'M910 144V204H470V229'],
        [6,'Provides phase context',3,'M750 229V185H950V144'],
      ]],
      ['AI pipeline', 'The worker reuses verified results first. Unresolved items go to providers including Groq, Gemini, NVIDIA and OpenRouter. Vector retrieval is optional and evaluated separately from automatic selection.', [
        [3,'Sends unresolved items',7,'M980 144V236'],
        [7,'Checks provider cooldowns',6,'M868 280H800'],
        [7,'Requests inference',8,'M910 324V346H738V416'],
        [7,'Looks for related references',9,'M980 324V405','optional'],
      ]],
      ['Monitoring', 'FastAPI sends exceptions with request context to Sentry. Queue timestamps in the run record help distinguish queue delays from time spent in the worker.', [
        [1,'Reports exceptions',4,'M356 144V194H140V236','async'],
      ]],
    ],
  },
  {
    id: 'eatseetira', name: 'EatSeeTira', height: 380,
    summary: 'A sale completes on the device. React handles the cart, Rust calculates the final totals and a single SQLite transaction records the payment and stock changes.',
    zones: [['Tauri 2 · local application', 8, 22, 1104, 343]],
    nodes: [
      ['React cart', 'Items & payment', 'screen', 140, 100],
      ['Tauri command', 'Session & role', 'api', 420, 100],
      ['Rust core', 'Pricing & recipes', 'worker', 700, 100],
      ['Database layer', 'One transaction', 'api', 980, 100],
      ['SQLite', 'Local storage', 'db', 980, 280],
      ['Checkout result', 'Sale & low stock', 'check', 140, 280],
    ],
    routes: [
      ['Price the order', 'The cart sends line items, payment and discount. The Tauri command checks the session before Rust calculates prices, ingredient quantities and cost snapshots.', [
        [0,'Submits checkout',1,'M252 100H308'],
        [1,'Passes the authorized order',2,'M532 100H588'],
        [2,'Supplies totals and ingredient quantities',3,'M812 100H868'],
      ]],
      ['Commit locally', 'The database commits the sale, payment, stock movements, daily totals and audit entry together. The app returns the saved sale and any items that crossed a low-stock threshold.', [
        [3,'Commits all sale records',4,'M980 144V225'],
        [4,'Returns the committed sale',5,'M880 280H252'],
        [5,'Confirms checkout',0,'M140 236V144'],
      ]],
    ],
  },
  {
    id: 'betterpalo', name: 'BetterPalo', height: 380,
    summary: 'The team checks service guides at build time. Cloudflare serves static pages, and residents search a prebuilt index in their browser.',
    zones: [['Build time', 284, 22, 828, 145], ['Browser', 8, 200, 265, 164]],
    nodes: [
      ['YAML records', 'Services & offices', 'file', 140, 100],
      ['Zod schemas', 'Required fields', 'check', 420, 100],
      ['Publishing rules', 'Verified guides', 'check', 700, 100],
      ['Astro', 'English & Filipino', 'worker', 980, 100],
      ['Pagefind', 'Search index', 'search', 980, 280],
      ['Static files', 'HTML & index', 'file', 700, 280],
      ['Cloudflare', 'Workers assets', 'cloud', 420, 280],
      ['Resident', 'Browse & search', 'screen', 140, 280],
    ],
    routes: [
      ['Publish a guide', 'Malformed records fail the build. Only verified services with source and office information get public pages. The same records supply the English and Filipino routes.', [
        [0,'Loads records',1,'M252 100H308'],
        [1,'Passes valid records',2,'M532 100H588'],
        [2,'Supplies publishable content',3,'M812 100H868'],
        [3,'Writes HTML pages',5,'M920 144V190H700V236'],
      ]],
      ['Search locally', 'Pagefind indexes the generated pages. The browser downloads the search assets from Cloudflare and searches locally, without a separate search API.', [
        [3,'Provides rendered pages',4,'M980 144V236'],
        [4,'Adds the search index',5,'M868 280H812'],
        [5,'Deploys the static site',6,'M588 280H532'],
        [6,'Serves pages and search files',7,'M308 280H252'],
      ]],
    ],
  },
  {
    id: 'auloud', name: 'Auloud', height: 380,
    summary: 'Scribe prepares a book on the PC. Its Rust engine distributes speech synthesis across Python workers. The Android player can read the book even before every chapter has audio.',
    zones: [['Scribe · PC', 8, 22, 1104, 148], ['Player · Android', 8, 201, 544, 162]],
    nodes: [
      ['EPUB or PDF', 'Source book', 'file', 140, 100],
      ['Python draft', 'Text & voice cast', 'api', 420, 100],
      ['Rust scheduler', 'Sentence batches', 'worker', 700, 100],
      ['Python workers', 'Speech synthesis', 'audio', 980, 100],
      ['Python assembly', 'Chapters & timing', 'worker', 980, 280],
      ['Book bundle', 'Manifest & files', 'file', 700, 280],
      ['Android player', 'Import & playback', 'phone', 420, 280],
      ['Read along', 'Text & audio', 'audio', 140, 280],
    ],
    routes: [
      ['Render speech', 'Python assigns voices. The Rust orchestrator sends batches of sentences to child processes over standard input and output. Workers return audio paths and durations.', [
        [0,'Imports book text',1,'M252 100H308'],
        [1,'Passes the cast and sentences',2,'M532 100H588'],
        [2,'Distributes parallel batches',3,'M812 100H868','async'],
        [3,'Provides clips and timing',4,'M980 144V236','async'],
      ]],
      ['Transfer and play', 'Python assembles a manifest, sentence text and any rendered chapters. The tablet accepts a local network transfer or file copy. It can read missing audio aloud with an on-device voice.', [
        [4,'Packages available chapters',5,'M868 280H812'],
        [5,'Transfers over LAN or by file copy',6,'M588 280H532'],
        [6,'Highlights the spoken text',7,'M308 280H252'],
      ]],
    ],
  },
];
