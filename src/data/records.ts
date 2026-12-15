// All site content lives here. Only facts from the approved spec belong in this file.

export type Status = 'Live' | 'Released' | 'In development' | 'Archived';

export interface Link {
	created?: string; // GitHub repository creation date in UTC
	label: string;
	href: string;
}

/** A project record in the ledger. `id` is the anchor slug used by evidence links. */
export interface Record {
	id: string;
	no: string;
	name: string;
	shortName?: string;
	featured: boolean;
	category?: string;
	headline?: string;
	insight?: string;
	evidence?: Link;
	period?: string;
	role?: string;
	status?: Status;
	stack: string[];
	summary: string;
	points: [decision: string, explanation: string][];
	/** Sources: repo, live site or docs. Empty when there is no public link. */
	links: Link[];
}

/** A skill area or public-sector theme, with 1 to 3 evidence record ids. */
export interface Capability {
	area: string;
	line: string;
	evidence: string[];
}

/** A dated or titled entry in Now or Involvement. */
export interface Experience {
	title: string;
	detail: string;
	href?: string;
}

export const profile = {
	name: 'Kent Andrew Parejas',
	handle: 'Zyxavy',
	intro: 'I build public service guides for my town and checkout software for a local juice stand.',
	positioning:
		'I study computer science at ACLC Tacloban and build software in Palo, Leyte.',
	email: 'kentandrewparejas@gmail.com',
	github: 'https://github.com/Zyxavy',
	linkedin: 'https://www.linkedin.com/in/kent-andrew-parejas-b5736932b/',
	lastUpdated: '2026-12-15',
};

export const now: Experience[] = [
	{
		title: 'Resolba',
		detail: 'I\'m designing a way for residents to report public works problems and track how the responsible office responds.',
		href: '#record-resolba',
	},
	{
		title: 'BetterPalo',
		detail:
			'I lead the team that checks Palo\'s service guides against official sources and maintains a directory template for other towns.',
		href: '#record-betterpalo',
	},
	{
		title: 'EatSeeTira',
		detail:
			'The register runs on a Core i3 laptop with 4 GB of memory. The owner can add an Android tablet as a second checkout.',
		href: '#record-eatseetira',
	},
	{
		title: 'Selectory.uk',
		detail: 'I maintain Selectory for paying customers. I use Sentry to match API errors with server logs.',
		href: '#record-selectory',
	},
];

export const records: Record[] = [
	{
		id: 'betterpalo',
		evidence: { label: 'Read the publishing rules', href: 'https://github.com/BetterPalo/BetterPalo/blob/main/docs/architecture.md' },
		category: 'Civic technology',
		headline: 'Before the trip to town hall',
		insight: 'During an outage, the browser can show a guide saved in the last 30 days. A 404 takes priority so a withdrawn guide stays withdrawn.',
		no: '001',
		name: 'BetterPalo',
		featured: true,
		period: '2026',
		role: 'Team lead',
		status: 'Live',
		stack: ['Astro', 'TypeScript', 'Zod', 'Pagefind', 'Tailwind v4', 'GitHub Actions', 'Cloudflare Workers Static Assets'],
		summary:
			'BetterPalo is an unofficial directory for Palo, Leyte. Residents can check requirements and fees, read the source and print a guide before applying at the municipal office.',
		points: [
			['Checking a business permit guide', 'We check the steps against the 2026 Citizen\'s Charter. The build rejects a verified guide if it lacks a source, edition, office, reviewer, retrieval date or verification date.'],
			['Matching the right office', 'We show a phone number only when the office name matches one verified entry. If two offices share a name, residents can still read the guide without risking a call to the wrong office.'],
			['Search on the device', 'Astro builds English and Filipino pages from one record. Pagefind indexes the published pages and runs searches in the browser. Residents can follow directory links with JavaScript off.'],
			['Recovering a release', 'GitHub Actions deploys the files that passed the tests. If the live site fails two checks and the workflow recorded the previous version, it tries to restore that version.'],
			['Reuse across LGUs', 'The template keeps local records separate from the page layouts. Another local government can replace Palo\'s data without rewriting the directory.'],
		],
		links: [
			{ label: 'Live site', href: 'https://betterpalo.betterpalogov.workers.dev' },
			{ label: 'Repository', href: 'https://github.com/BetterPalo/BetterPalo' },
		],
	},
	{
		id: 'eatseetira',
		category: 'Offline-first systems',
		headline: 'Two registers, one juice stand',
		insight: 'Each register updates stock as soon as it records a sale. The laptop\'s reports and backups include tablet sales only after the next sync.',
		no: '002',
		name: 'EatSeeTira Business Management System',
		shortName: 'EatSeeTira',
		featured: true,
		period: '2026',
		role: 'Full-stack developer with a design and product partner',
		status: 'In development',
		stack: ['Tauri 2', 'Rust', 'React', 'TypeScript', 'SQLite'],
		summary:
			'I\'m building an offline checkout and inventory system for a juice stand that records sales on paper. The cashier can keep selling on a tablet while the owner takes the laptop home.',
		points: [
			['A price changes in the cart', 'React sends the price the cashier saw. Rust checks the local catalog and returns a revised quote if the price has changed. The cashier can review it before the register saves the sale.'],
			['One checkout, one transaction', 'SQLite saves the sale, payment and stock changes together. It also saves an outbox entry that tells the register which rows to send at the next sync.'],
			['Checking stock totals', 'An integration test adds up the stock movements and compares the result with the balance the cashier sees.'],
			['Importing a shift twice', 'The laptop remembers the highest sequence number it received from the tablet. If the owner imports the file again, the laptop skips entries it already has.'],
			['Restoring a backup', 'The owner can save an encrypted backup on a removable drive. After a restore, the paired tablet can resend missing sales. Newer records that existed only on the laptop may be lost.'],
		],
		links: [],
	},
	{
		id: 'selectory',
		category: 'Production SaaS',
		headline: 'A run that waits for review',
		insight: 'The browser process closes while the user reviews the prepared answers. A different worker can resume the attempt as long as Redis still holds the saved context.',
		no: '003',
		name: 'Selectory.uk',
		featured: true,
		period: 'May 2026 to present',
		role: 'Founder & solo developer',
		status: 'Live',
		stack: [
			'Next.js',
			'FastAPI',
			'Playwright',
			'Google Cloud Run',
			'Cloud Tasks',
			'Cloudflare Workers',
			'Supabase Auth',
			'Postgres',
			'Upstash Redis',
			'Upstash Vector',
			'Sentry',
		],
		summary: 'I built Selectory to automate workflows in a learning management system. Customers pay with credits, track each run in the dashboard and review the answers before submitting.',
		points: [
			['Reserving credits', 'Customers buy credits through PayMongo QRPH. Postgres reserves credits when a run starts so two runs cannot spend the same balance. The worker charges each run just before its first attempt. Selectory releases any unused reservation when the run ends.'],
			['Waiting for review', 'FastAPI returns a run ID after it queues the work. The dashboard uses that ID to check progress after a refresh. If the saved attempt expires, Postgres keeps the history but the worker cannot resume the run.'],
			['Handling retries', 'If the dashboard repeats a start request with the same key, FastAPI can return the active run. If Cloud Tasks delivers a phase twice, a Redis lock helps prevent both workers from running it at once.'],
			['Choosing when to call a model', 'The worker reuses verified answers and confirmed image matches. For unresolved questions, optional course retrieval can add cited passages to the prompt. Feedback stays separate from model predictions.'],
			['Model failures', 'Workers share provider cooldowns through Redis. If one provider hits a limit, other workers can skip it and try the next available model.'],
		],
		links: [{ label: 'Live site', href: 'https://selectory.uk' }],
	},
	{
		id: 'auloud',
		evidence: { label: 'Read the bundle format', href: 'https://github.com/Zyxavy/Auloud/blob/main/docs/03-BundleSpec.md' },
		no: '004',
		name: 'Auloud',
		featured: true,
		period: '2026',
		status: 'Released',
		stack: ['Svelte 5', 'TypeScript', 'Tauri 2', 'Rust', 'Python', 'Kokoro', 'FFmpeg', 'Kotlin', 'Jetpack Compose', 'Media3', 'Room'],
		summary:
			'Assign voices to characters on Windows, then tap a sentence on Android to hear it. The tablet can also read an English EPUB aloud on its own.',
		points: [
			['Reviewing the cast', 'In a test on two books, the model suggested 33 speaker changes. It would have fixed 11 lines, broken 10 correct assignments and left 12 wrong. Scribe lets readers review each suggestion before applying it.'],
			['Timing a chapter', 'Python joins the speech clips and pauses before measuring each sentence. FFmpeg encodes the chapter as one MP3. This keeps the encoder from adding padding between clips that would shift the highlights.'],
			['Moving a book', 'The book folder carries the text, cast, audio and timings. You can copy it or send it over trusted Wi-Fi with a six-digit code. Reading progress stays on each device.'],
			['Keeping your place', 'If only chapters one and three have recordings, the second playlist entry is chapter three. Player saves the book chapter and sentence in Room. Saving chapter two later leaves your place intact.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Auloud' }],
	},
	{
		id: 'paragon',
		evidence: { label: 'Inspect the journal route', href: 'https://github.com/Zyxavy/Paragon/blob/main/packages/api/src/routes/journal-log.ts' },
		no: '005',
		name: 'Paragon',
		featured: true,
		period: 'Aug 2026 to present',
		role: 'Solo developer',
		status: 'Live',
		stack: ['SvelteKit', 'Hono', 'Cloudflare D1/R2/Queues', 'MongoDB', 'Better Auth'],
		summary:
			'I built Paragon on my own to review a week of journal entries at a time. The SvelteKit app and Hono API run on Cloudflare Workers.',
		points: [
			['Saving a journal entry', 'The API writes reflections to MongoDB Atlas. If that write fails, it tries D1. If both writes fail, it sends the entry to Cloudflare Queues for a later retry.'],
			['Reading during recovery', 'The journal route reads both MongoDB and the D1 fallback records. Entries written during an outage can still appear in the timeline.'],
			['Separating storage', 'Better Auth keeps accounts in D1. File attachments go to R2, keeping binary uploads out of the relational database.'],
		],
		links: [
			{ label: 'Live site', href: 'https://paragons.pages.dev' },
			{ label: 'Repository', href: 'https://github.com/Zyxavy/Paragon' },
		],
	},
	{
		id: 'resolba',
		no: '013',
		name: 'Resolba',
		featured: true,
		period: '2026',
		status: 'In development',
		stack: ['Proposed stack', 'FastAPI', 'PostgreSQL', 'PostGIS'],
		summary: 'I\'m designing an open-source service where residents in the Philippines can report problems with public works and check who verified the repair.',
		points: [
			['One case, many reports', 'The proposed workflow links reports to official project records when possible. Related reports share a case timeline so residents can see the agency\'s response and any independent verification.'],
			['Submitting on a weak connection', 'If a connection drops before a receipt arrives, the device would retry the same submission. The server would recognize the original report and return its receipt without creating a duplicate.'],
		],
		links: [
			{ label: 'Repository', href: 'https://github.com/Zyxavy/Resolba' },
			{ label: 'Design handbook', href: 'https://github.com/Zyxavy/Resolba/blob/main/START-HERE.md' },
		],
	},
	// Ledger: compact table entries. Each entry links to its source.
	{
		id: 'ruminarium',
		no: '006',
		name: 'Ruminarium',
		featured: false,
		stack: ['React', 'Vite', 'FastAPI', 'PostgreSQL', 'Docker', 'Nginx'],
		summary: 'Ruminarium lets you search past journal entries and ask for writing suggestions.',
		points: [
			['Finding a passage', 'PostgreSQL ranks matches by relevance and returns a snippet around the matching words. A database trigger keeps the search index current as entries change.'],
			['Keeping journals separate', 'FastAPI scopes journal queries to the signed-in owner. Nginx fronts the React app and API, which run together under Docker Compose.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Ruminarium', created: '2026-02-02' }],
	},
	{
		id: 'ecommerce',
		no: '007',
		name: 'E-commerce platform',
		featured: false,
		role: 'Team lead',
		stack: ['PHP', 'HTML', 'CSS', 'Docker'],
		summary: 'I led a team of five that built a PHP storefront. Checkout records each order and updates stock.',
		points: [
			['Checkout', 'The handler loads the signed-in customer\'s cart, checks the delivery and payment details, then creates an order and its line items.'],
			['Inventory', 'Checkout deducts each purchased quantity before clearing the cart. My role included architecture decisions, feature development and code review.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/hevprog/DBMS_final', created: '2025-12-02' }],
	},
	{
		id: 'shell-in-c',
		no: '008',
		name: 'Shell in C',
		featured: false,
		stack: ['C','GNU Readline','POSIX'],
		summary: 'I wrote a Unix shell that parses commands and launches programs.',
		points: [
			['Reading commands', 'The parser tracks quotation marks so a path containing spaces stays together. GNU Readline lets you recall earlier commands.'],
			['Launching programs', 'The shell dispatches built-ins through a table of C function pointers. For external commands it forks, calls execvp in the child and waits for the process to finish.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Shell', created: '2025-09-06' }],
	},
	{
		id: 'kilo-text-editor',
		no: '009',
		name: 'Kilo text editor',
		featured: false,
		stack: ['C'],
		summary: 'I built a terminal editor in C that highlights syntax and finds matches as you type.',
		points: [
			['Text versus display', 'Each row keeps the original characters and a rendered copy. Expanding tabs in the display copy preserves the file\'s actual indentation.'],
			['Search without losing your place', 'The editor updates matches as you type. Arrow keys move between results, and Escape returns the cursor to where the search began.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Text-Editor', created: '2025-10-18' }],
	},
	{
		id: 'levolog-groundr',
		no: '010',
		name: 'LevoLog and Groundr',
		featured: false,
		stack: ['Flutter','SQLite','Drift','Riverpod','sqflite'],
		summary: 'LevoLog tracks workouts. Groundr maps romantic relationships. Both Flutter apps store data on the device.',
		points: [
			['LevoLog · Workout history', 'Build a routine with exercise order, rep ranges and rest times. Drift and Riverpod stream saved sessions into the history view, where you can compare volume and personal records.'],
			['Groundr · Relationship graph', 'People appear as draggable nodes. Directed arrows show who is interested in whom. You can zoom, search for a person and edit their relationships on a SQLite-backed canvas.'],
		],
		links: [
			{ label: 'LevoLog', href: 'https://github.com/Zyxavy/LevoLog', created: '2026-03-01' },
			{ label: 'Groundr', href: 'https://github.com/Zyxavy/Groundr', created: '2026-08-31' },
		],
	},
	{
		id: 'homelab-journey',
		no: '011',
		name: 'homelab-journey',
		featured: false,
		stack: ['Debian','Docker Compose','Pi-hole','Jellyfin'],
		summary: 'I turned an old PC into a Debian server and documented how I set up Pi-hole and Jellyfin in Docker.',
		points: [
			['Pi-hole · Network filtering', 'The router directs DNS requests to Pi-hole, so devices share one set of filtering rules. Docker volumes keep its configuration across container replacements.'],
			['Jellyfin · Local streaming', 'I mounted a separate media directory into the Jellyfin container and tested the library with a video copied from my computer. The media stays on the host when the container changes.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/homelab-journey', created: '2025-12-19' }],
	},
	{
		id: '2d-rpg-game',
		no: '012',
		name: '2D RPG Adventure',
		featured: false,
		stack: ['C++', 'raylib', 'raygui'],
		summary: 'Players explore the map, collect items and choose skills in turn-based battles.',
		points: [
			['Moving between modes', 'The game switches from the exploration map to a battle scene for an encounter. Once the encounter ends, it restores the zone and resets the battle state.'],
			['Turns and animation', 'The battle loop keeps track of whose turn it is while the animation system advances with elapsed frame time.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/2D-RPG_GAME', created: '2025-02-19' }],
	},
];

export const capabilities: { name: string; skills: Capability[] }[] = [
	{
		name: 'Engineering',
		skills: [
			{
				area: 'Frontend',
				line: 'I built service guides in Astro and a journal in SvelteKit. My Next.js dashboard pauses polling when you switch tabs.',
				evidence: ['betterpalo', 'selectory', 'paragon'],
			},
			{
				area: 'Backend and APIs',
				line: 'I moved long browser jobs into a worker so FastAPI can answer other requests. In Paragon, I use a queue to retry failed journal writes.',
				evidence: ['selectory', 'paragon'],
			},
			{
				area: 'Deployment and operations',
				line: 'I run Pi-hole and Jellyfin in Docker at home. Selectory runs on Cloudflare Workers and Google Cloud Run.',
				evidence: ['homelab-journey', 'selectory', 'betterpalo'],
			},
		],
	},
	{
		name: 'Data & AI',
		skills: [
			{
				area: 'Data integrity',
				line: 'I use database transactions to keep stock movements in step with payments and to prevent two requests from spending the same credits.',
				evidence: ['eatseetira', 'selectory'],
			},
			{
				area: 'Search and analytics',
				line: 'I used PostgreSQL to rank journal entries, Pagefind to index public guides and Redis telemetry to track browser jobs.',
				evidence: ['ruminarium', 'betterpalo', 'selectory'],
			},
			{
				area: 'AI and speech synthesis',
				line: 'Selectory retries requests with another model when a provider hits a limit. In Auloud, I use an optional Rust orchestrator to divide speech generation among Python workers.',
				evidence: ['selectory', 'auloud'],
			},
		],
	},
	{
		name: 'Product',
		skills: [
			{
				area: 'Research and policy',
				line: 'I mapped the Citizen\'s Charter to resident-facing guides. For Resolba, I\'m designing a public timeline for reports and agency responses.',
				evidence: ['betterpalo', 'resolba'],
			},
			{
				area: 'UX and technical writing',
				line: 'I turned checkout requirements into a clickable prototype and documented design decisions for an offline register and a reusable civic portal.',
				evidence: ['eatseetira', 'betterpalo'],
			},
			{
				area: 'Team leadership',
				line: 'I lead a team of five maintainers on BetterPalo. On the storefront project, I led a team of five and reviewed code.',
				evidence: ['betterpalo', 'ecommerce'],
			},
		],
	},
];

export const publicSector: Capability[] = [
	{
		area: 'Public service guides',
		line: 'I lead the BetterPalo team. We check each guide against the Citizen\'s Charter and use census data from the Philippine Statistics Authority.',
		evidence: ['betterpalo'],
	},
	{
		area: 'A template for other towns',
		line: 'BetterLGU lists BetterPalo in its directory. Other towns can reuse our page layouts and supply their own service records.',
		evidence: ['betterpalo'],
	},
	{
		area: 'Local business',
		line: 'I worked with a juice stand owner to map out how the cashier records sales and how the owner checks stock after each shift.',
		evidence: ['eatseetira'],
	},
];

export const education: Experience = {
	title: 'BS Computer Science, ACLC College of Tacloban, Leyte',
	detail: 'I started in August 2024 and expect to graduate in May 2028.',
};

export const involvement: Experience[] = [
	{
		title: 'Integrated Society for Computer Studies, ACLC Tacloban',
		detail:
			'I joined in 2025 and coordinate logistics for campus events.',
	},
	{
		title: 'Cybersecurity workshop',
		detail:
			'In 2025, I practiced network scanning with Nmap and took part in capture the flag challenges as part of my Network+ training.',
	},
	{
		title: 'Homelab',
		detail:
			'I documented how I run Pi-hole and Jellyfin in Docker on an old PC.',
		href: '#record-homelab-journey',
	},
];
