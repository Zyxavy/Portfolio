// All site content lives here. Only facts from the approved spec belong in this file.

export type Status = 'Live' | 'Released' | 'In development' | 'Archived';

export interface Link {
	label: string;
	href: string;
}

/** A project record in the ledger. `id` is the anchor slug used by evidence links. */
export interface Record {
	id: string;
	no: string;
	name: string;
	featured: boolean;
	category?: string;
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
	intro: 'I build software for local communities, from public service guides to tools that work offline.',
	positioning:
		'CS student at ACLC Tacloban. Based in Palo, Leyte. Ships civic tech, offline-first systems and production SaaS.',
	email: 'kentandrewparejas@gmail.com',
	github: 'https://github.com/Zyxavy',
	linkedin: 'https://www.linkedin.com/in/kent-andrew-parejas-b5736932b/',
	lastUpdated: '2026-11-16',
};

export const now: Experience[] = [
	{
		title: 'BetterPalo',
		detail:
			'Leading the team behind the community portal and its template for other LGUs.',
		href: '#record-betterpalo',
	},
	{
		title: 'EatSeeTira Business Management System',
		detail:
			'Building an offline checkout and inventory system for a juice stand, with a tablet at the counter and a Windows laptop for the back office.',
		href: '#record-eatseetira',
	},
	{
		title: 'Selectory.uk',
		detail: 'Live with paying users. Currently improving it.',
		href: '#record-selectory',
	},
];

export const records: Record[] = [
	{
		id: 'betterpalo',
		evidence: { label: 'Read the publishing rules', href: 'https://github.com/BetterPalo/BetterPalo/blob/main/docs/architecture.md' },
		category: 'Civic technology',
		insight: 'Our build rejects any guide missing its source, edition, verifier or verification date.',
		no: '001',
		name: 'BetterPalo',
		featured: true,
		period: '2026',
		role: 'Team lead',
		status: 'Live',
		stack: ['Astro', 'TypeScript', 'Tailwind v4', 'Cloudflare Workers'],
		summary:
			'Unofficial, community-run portal for Palo, Leyte’s public services, built from the Citizen’s Charter (RA 11032 layout). Early stage.',
		points: [
			['Publishing rules', 'Zod validates the service records before Astro generates pages. Drafts stay in the repository. A guide marked verified must identify its office and document when someone retrieved and checked the source.'],
			['Search without a server', 'Astro generates English and Filipino pages, then Pagefind indexes the published HTML. Residents can search the static site without a separate search API.'],
			['Reuse across towns', 'The template keeps local records separate from the page layouts. Another local government can replace Palo’s data without rewriting the directory.'],
		],
		links: [
			{ label: 'Live site', href: 'https://betterpalo.betterpalogov.workers.dev' },
			{ label: 'Repository', href: 'https://github.com/BetterPalo/BetterPalo' },
		],
	},
	{
		id: 'eatseetira',
		category: 'Offline-first systems',
		insight: 'Every sale leaves a permanent stock record. The system runs locally on a Core i3 laptop with 4 GB of RAM.',
		no: '002',
		name: 'EatSeeTira Business Management System',
		featured: true,
		period: '2026',
		role: 'Full-stack developer, team of 2 (partner on design and product)',
		status: 'In development',
		stack: ['Tauri 2', 'Rust', 'React', 'TypeScript', 'SQLite'],
		summary:
			'Offline-first POS, inventory, expense and analytics system for a juice stand in the Philippines that currently records sales on paper.',
		points: [
			['One checkout, one transaction', 'Rust calculates the order from the catalog and recipe. SQLite commits the sale, payment and stock movements together so an interrupted checkout can’t leave the register and inventory out of step.'],
			['Checking the count', 'The system records each stock movement. An integration test rebuilds balances from those records and compares them with the totals the cashier sees.'],
			['Working through outages', 'The design keeps the open cart in a local SQLite draft. The Android tablet handles sales while the Windows laptop manages prices, recipes and stock.'],
		],
		links: [],
	},
	{
		id: 'selectory',
		category: 'Production SaaS',
		insight: 'I built a credit ledger that reserves credits at the start of a run so concurrent requests can’t spend the same credits twice.',
		no: '003',
		name: 'Selectory.uk',
		featured: true,
		period: 'May 2026–present',
		role: 'Founder & solo developer',
		status: 'Live',
		stack: [
			'Next.js',
			'FastAPI',
			'Playwright',
			'GCP',
			'Cloudflare',
			'Supabase',
			'Upstash Redis',
			'Upstash Vector',
			'Sentry',
		],
		summary: 'I built and launched a quiz automation service with browser workers, AI assistance and human review. It has paying users.',
		points: [
			['Concurrent purchases', 'Customers buy credits through PayMongo QRPH. A Postgres function reserves credits when a run starts, then settles each quiz separately. Two tabs can’t claim the same balance.'],
			['Long browser sessions', 'FastAPI queues the work. Each phase runs Playwright in a separate process so a slow browser session doesn’t tie up the API. The frontend pauses polling when the tab is hidden.'],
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
		stack: ['Python', 'Rust', 'Tauri', 'Kokoro TTS', 'Kotlin', 'Media3'],
		summary:
			'Turns EPUB and PDF books into multi-voice audiobooks entirely on the user’s own hardware.',
		points: [
			['A shared book format', 'Scribe assigns voices on the PC and exports a bundle that the Android player can read. Validation checks the bundle before it moves between devices.'],
			['Two ways to listen', 'The player highlights text alongside rendered audio. When a book has no audio yet, Android can read it aloud using an on-device voice.'],
			['Local transfer', 'The tablet displays an address and pairing code. Scribe sends the book over the local network, and readers can also copy the bundle manually.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Auloud' }],
	},
	{
		id: 'paragon',
		evidence: { label: 'Inspect the journal route', href: 'https://github.com/Zyxavy/Paragon/blob/main/packages/api/src/routes/journal-log.ts' },
		no: '005',
		name: 'Paragon',
		featured: true,
		period: 'Aug 2026–present',
		role: 'Solo developer',
		status: 'Live',
		stack: ['SvelteKit', 'Hono', 'Cloudflare D1/R2/Queues', 'MongoDB', 'Better Auth'],
		summary:
			'A daily tracking and journaling app with weekly reviews. SvelteKit and Hono run on Cloudflare Workers.',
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
	// Ledger: compact table entries. Each entry links to its source.
	{
		id: 'ruminarium',
		no: '006',
		name: 'Ruminarium',
		featured: false,
		period: 'Feb 2026',
		stack: ['React', 'Vite', 'FastAPI', 'PostgreSQL', 'Docker', 'Nginx'],
		summary: 'A private journal with AI writing assistance and full-text search across past entries.',
		points: [
			['Finding a passage', 'PostgreSQL ranks matches by relevance and returns a snippet around the matching words. A database trigger keeps the search index current as entries change.'],
			['Keeping journals separate', 'FastAPI scopes journal queries to the signed-in owner. Nginx fronts the React app and API, which run together under Docker Compose.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Ruminarium' }],
	},
	{
		id: 'ecommerce',
		no: '007',
		name: 'E-commerce Platform',
		featured: false,
		period: 'Dec 2025',
		role: 'Team lead',
		stack: ['PHP', 'HTML', 'CSS', 'Docker'],
		summary: 'I led a five-person team building a PHP storefront, from managing carts to recording orders and updating stock.',
		points: [
			['Checkout', 'The handler loads the signed-in customer’s cart, checks the delivery and payment details, then creates an order and its line items.'],
			['Inventory', 'Checkout deducts each purchased quantity before clearing the cart. My role included architecture decisions, feature development and code review.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/hevprog/DBMS_final' }],
	},
	{
		id: 'shell-in-c',
		no: '008',
		name: 'Shell in C',
		featured: false,
		stack: ['C','GNU Readline','POSIX'],
		summary: 'An interactive Unix shell that turns a line of text into a command, arguments and a running process.',
		points: [
			['Reading commands', 'The parser tracks quotation marks so a path containing spaces stays together. GNU Readline lets you recall earlier commands.'],
			['Launching programs', 'The shell dispatches built-ins through a table of C function pointers. For external commands it forks, calls execvp in the child and waits for the process to finish.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Shell' }],
	},
	{
		id: 'kilo-text-editor',
		no: '009',
		name: 'Kilo text editor',
		featured: false,
		stack: ['C'],
		summary: 'A terminal editor in C with incremental search, syntax highlighting and keyboard navigation.',
		points: [
			['Text versus display', 'Each row keeps the original characters and a rendered copy. Expanding tabs in the display copy preserves the file’s actual indentation.'],
			['Search without losing your place', 'The editor updates matches as you type. Arrow keys move between results, and Escape returns the cursor to where the search began.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Text-Editor' }],
	},
	{
		id: 'levolog-groundr',
		no: '010',
		name: 'LevoLog and Groundr',
		featured: false,
		stack: ['Flutter','SQLite','Drift','Riverpod','sqflite'],
		summary: 'Two local-first Flutter apps, one for tracking workouts and one for mapping romantic relationships.',
		points: [
			['LevoLog · Workout history', 'Build a routine with exercise order, rep ranges and rest times. Drift and Riverpod stream saved sessions into the history view, where you can compare volume and personal records.'],
			['Groundr · Relationship graph', 'People appear as draggable nodes. Directed arrows show who is interested in whom. You can zoom, search for a person and edit their relationships on a SQLite-backed canvas.'],
		],
		links: [
			{ label: 'LevoLog', href: 'https://github.com/Zyxavy/LevoLog' },
			{ label: 'Groundr', href: 'https://github.com/Zyxavy/Groundr' },
		],
	},
	{
		id: 'homelab-journey',
		no: '011',
		name: 'homelab-journey',
		featured: false,
		stack: ['Debian','Docker Compose','Pi-hole','Jellyfin'],
		summary: 'I repurposed an old PC as a Debian home server and documented each step, from installation to running two Docker services.',
		points: [
			['Pi-hole · Network filtering', 'The router directs DNS requests to Pi-hole, so devices share one set of filtering rules. Docker volumes keep its configuration across container replacements.'],
			['Jellyfin · Local streaming', 'I mounted a separate media directory into the Jellyfin container and tested the library with a video copied from my computer. The media stays on the host when the container changes.'],
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/homelab-journey' }],
	},
];

export const capabilities: Capability[] = [
	{
		area: 'Frontend',
		line: 'Web front ends in Astro (BetterPalo, with English and Filipino routes), SvelteKit (Paragon), and Next.js (Selectory).',
		evidence: ['betterpalo', 'paragon', 'selectory'],
	},
	{
		area: 'Backend and APIs',
		line: 'Backend APIs in FastAPI (Selectory, Ruminarium) and Hono (Paragon), plus async jobs with Cloud Tasks and Redis on Selectory.',
		evidence: ['selectory', 'ruminarium', 'paragon'],
	},
	{
		area: 'Data and analytics',
		line: 'Sales reports and physical-count reconciliation for EatSeeTira, telemetry on Selectory, and PSA census data on BetterPalo.',
		evidence: ['eatseetira', 'selectory', 'betterpalo'],
	},
	{
		area: 'ML and AI',
		line: 'Selectory’s AI provider pool with fallback, Auloud’s Kokoro TTS, and Paragon’s Workers AI.',
		evidence: ['selectory', 'auloud', 'paragon'],
	},
	{
		area: 'Product and UX',
		line: 'Product and design docs for BetterPalo (DESIGN.md, PRODUCT.md), and UX principles and a clickable prototype for EatSeeTira.',
		evidence: ['betterpalo', 'eatseetira'],
	},
	{
		area: 'Research and policy',
		line: 'Research on the Citizen’s Charter and RA 11032 for BetterPalo, and discovery work for EatSeeTira.',
		evidence: ['betterpalo', 'eatseetira'],
	},
	{
		area: 'DevOps',
		line: 'CI with auto-rollback on BetterPalo, GCP and Cloudflare deployments on Selectory, and a home server running Docker.',
		evidence: ['betterpalo', 'selectory', 'homelab-journey'],
	},
	{
		area: 'Docs and technical writing',
		line: 'A template guide and ADRs for BetterPalo, and PRD, SRD and ADRs for EatSeeTira.',
		evidence: ['betterpalo', 'eatseetira'],
	},
	{
		area: 'Project coordination',
		line: 'Team lead of BetterPalo (5 maintainers) and of the 5-developer E-commerce Platform team, plus client discovery for EatSeeTira.',
		evidence: ['betterpalo', 'ecommerce', 'eatseetira'],
	},
];

export const publicSector: Capability[] = [
	{
		area: 'Civic tech',
		line: 'BetterPalo is an unofficial, community-run portal for Palo’s public services, listed in the BetterLGU directory and offered as a template for other LGUs.',
		evidence: ['betterpalo'],
	},
	{
		area: 'Open data and APIs',
		line: 'BetterPalo works from PSA census data. API work on Ruminarium (FastAPI) and Paragon (Hono).',
		evidence: ['betterpalo', 'ruminarium', 'paragon'],
	},
	{
		area: 'Government information systems',
		line: 'An unofficial public information portal for government services in Palo, built from the Citizen’s Charter (RA 11032).',
		evidence: ['betterpalo'],
	},
	{
		area: 'Multi-sector collaboration',
		line: 'Leads a maintainer team of 5 on BetterPalo, and client discovery with a small business on EatSeeTira.',
		evidence: ['betterpalo', 'eatseetira'],
	},
];

export const education: Experience = {
	title: 'BS Computer Science, ACLC College of Tacloban, Leyte',
	detail: 'Aug 2024–present (expected May 2028).',
};

export const involvement: Experience[] = [
	{
		title: 'ISCS (Integrated Society for Computer Studies), ACLC Tacloban',
		detail:
			'Member and Event Coordinator, 2025–present. Managed and coordinated school-wide events from planning through execution: logistics and leadership.',
	},
	{
		title: 'Cybersecurity Workshop & Training',
		detail:
			'2025. Hands-on nmap, network scanning, and CTF challenges. Fulfilled requirements toward CompTIA Network+ certification.',
	},
	{
		title: 'Homelab',
		detail:
			'A home server built from old PC hardware: Linux, Docker containers, Pi-hole, and Jellyfin. Documented in homelab-journey.',
		href: '#record-homelab-journey',
	},
];
