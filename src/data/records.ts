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
	period?: string;
	role?: string;
	status?: Status;
	stack: string[];
	summary: string;
	points: string[];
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
	positioning:
		'CS student at ACLC Tacloban, Leyte. Ships civic tech, offline-first systems and production SaaS.',
	email: 'kentandrewparejas@gmail.com',
	github: 'https://github.com/Zyxavy',
	lastUpdated: '2026-11-16',
};

export const now: Experience[] = [
	{
		title: 'BetterPalo',
		detail:
			'Maintaining the community portal and its template for other LGUs. Template submission PR #417 is open.',
		href: '#record-betterpalo',
	},
	{
		title: 'EatSeeTira Business Management System',
		detail:
			'In development. Process so far: discovery, scope, PRD/SRD/ADRs, UX principles, a clickable HTML prototype, and a task-by-task spec.',
		href: '#record-eatseetira',
	},
];

export const records: Record[] = [
	{
		id: 'betterpalo',
		no: '001',
		name: 'BetterPalo',
		featured: true,
		period: '2026',
		role: 'Core maintainer (41 of 56 commits)',
		status: 'Live',
		stack: ['Astro', 'TypeScript', 'Tailwind v4', 'Cloudflare Workers'],
		summary:
			'Unofficial, community-run portal for Palo, Leyte’s public services, built from the Citizen’s Charter (RA 11032 layout). Early stage.',
		points: [
			'Verified-only gate: the build fails unless a guide has a source, edition, verifier, and verification date.',
			'English and Filipino routes, with Pagefind search.',
			'CI with unit, e2e, accessibility and Lighthouse checks, a dependency audit, and auto-rollback.',
			'Template repo with pnpm init:lgu, so other LGUs can adopt it.',
			'Listed in the BetterLGU directory (PR #359, merged).',
		],
		links: [
			{ label: 'Live site', href: 'https://betterpalo.betterpalogov.workers.dev' },
			{ label: 'Repository', href: 'https://github.com/BetterPalo/BetterPalo' },
		],
	},
	{
		id: 'eatseetira',
		no: '002',
		name: 'EatSeeTira Business Management System',
		featured: true,
		period: '2026',
		role: 'Backend (Rust), team of 2',
		status: 'In development',
		stack: ['Tauri 2', 'Rust', 'React', 'TypeScript', 'SQLite'],
		summary:
			'Offline-first POS, inventory, expense and analytics system for a juice stand in the Philippines that currently records sales on paper.',
		points: [
			'Runs on an old Core i3 laptop with 4 GB RAM under Windows.',
			'Configurable recipes and modifiers, with ingredient deduction per sale.',
			'Stock movements are kept as records and never overwritten.',
			'Physical-count reconciliation and a branch-ready data model.',
			'Process: discovery, scope, PRD/SRD/ADRs, UX principles, clickable HTML prototype, then a task-by-task spec.',
		],
		links: [],
	},
	{
		id: 'selectory',
		no: '003',
		name: 'Selectory.uk',
		featured: true,
		period: 'Aug 2024–present',
		role: 'Founder & solo developer',
		status: 'Live',
		stack: [
			'Next.js',
			'FastAPI',
			'Playwright',
			'GCP',
			'Cloudflare',
			'Supabase',
			'Redis',
		],
		summary: 'Built and launched a revenue-generating SaaS solo. Live, with paying users.',
		points: [
			'Playwright (Chromium) in a dedicated GCP Cloud Run worker.',
			'Async orchestration with Google Cloud Tasks and Redis.',
			'AI provider pool across Groq, Google Gemini, Nvidia, and OpenRouter, with fallback logic and per-provider cooldowns.',
			'Payments via PayMongo QRPH with an atomic credit ledger (RPC-level reservation and settlement) to prevent double-spending.',
			'Frontend on Cloudflare Workers (OpenNext); backend on GCP Cloud Run.',
			'Sentry observability, structured logging, and Redis telemetry.',
		],
		links: [{ label: 'Live site', href: 'https://selectory.uk' }],
	},
	{
		id: 'auloud',
		no: '004',
		name: 'Auloud',
		featured: true,
		period: '2026',
		status: 'Released',
		stack: ['Kokoro TTS', 'Kotlin', 'Media3'],
		summary:
			'Turns EPUB and PDF books into multi-voice audiobooks entirely on the user’s own hardware.',
		points: [
			'Scribe is the Windows renderer (Kokoro TTS, GPU and CPU builds).',
			'Player is the Android app (Kotlin, Media3).',
			'LAN-only transfer between Scribe and Player.',
			'Released v3.0.0.',
		],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Auloud' }],
	},
	{
		id: 'paragon',
		no: '005',
		name: 'Paragon',
		featured: true,
		period: '2024–present',
		role: 'Solo developer',
		status: 'Live',
		stack: ['SvelteKit', 'Hono', 'Cloudflare D1/R2/Queues', 'MongoDB', 'Better Auth'],
		summary:
			'A full-stack SvelteKit and Hono app deployed entirely on Cloudflare (Workers, D1, R2, Cron Triggers, Queues, Workers AI).',
		points: [
			'AI-assisted system creation via DeepSeek R1 Distill.',
			'MongoDB Atlas for journal entries.',
			'Better Auth for self-hosted email and password auth on D1.',
		],
		links: [
			{ label: 'Live site', href: 'https://paragons.pages.dev' },
			{ label: 'Repository', href: 'https://github.com/Zyxavy/Paragon' },
		],
	},
	{
		id: 'healthfox',
		no: '006',
		name: 'Healthfox',
		featured: true,
		period: '2025–present',
		role: 'Co-founder & CTO',
		status: 'In development',
		stack: ['Dart', 'Flutter', 'On-device AI'],
		summary:
			'A privacy-first, offline-first Flutter app: families log episodes, illnesses and medications, and records export to PDF for clinics.',
		points: ['Owns all engineering decisions: data model, on-device AI integration, release strategy.'],
		links: [],
	},
	// Ledger: compact table entries. Clones, forks and private repos are left out.
	{
		id: 'ruminarium',
		no: '007',
		name: 'Ruminarium',
		featured: false,
		period: '2024',
		stack: ['React', 'Vite', 'FastAPI', 'PostgreSQL', 'Docker', 'Nginx'],
		summary:
			'A full-stack journaling app with AI-assisted writing, containerised with Docker Compose behind Nginx. FastAPI and SQLAlchemy, PostgreSQL native full-text search, JWT and Argon2 auth.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Ruminarium' }],
	},
	{
		id: 'ecommerce-capstone',
		no: '008',
		name: 'E-commerce Platform',
		featured: false,
		period: '2024',
		stack: [],
		summary:
			'Collaborative final output by a 5-developer team. Contributed to architecture decisions, feature development, and code review.',
		points: [],
		links: [],
	},
	{
		id: '2d-rpg',
		no: '009',
		name: '2D RPG',
		featured: false,
		period: '2024',
		stack: ['C', 'Raylib'],
		summary: 'A 2D RPG built in C with Raylib and no engine: game loop, rendering pipeline, and input handling at the systems level.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/2D-RPG_GAME' }],
	},
	{
		id: 'shell-in-c',
		no: '010',
		name: 'Shell in C',
		featured: false,
		stack: ['C'],
		summary: 'Creating a shell in C.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Shell' }],
	},
	{
		id: 'kilo-text-editor',
		no: '011',
		name: 'Kilo text editor',
		featured: false,
		stack: ['C'],
		summary: 'A kilo text editor in C.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Text-Editor' }],
	},
	{
		id: 'c-image-processing',
		no: '012',
		name: 'C Image Processing',
		featured: false,
		stack: ['C'],
		summary: 'A simple image processor in C.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/C-Image-Processing' }],
	},
	{
		id: 'python-ai-agent',
		no: '013',
		name: 'Python AI Agent',
		featured: false,
		stack: ['Python'],
		summary: 'Using a pre-trained LLM to build an agent from scratch.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Python-AI-Agent' }],
	},
	{
		id: 'boolean-expression-evaluator',
		no: '014',
		name: 'Boolean Expression Evaluator',
		featured: false,
		stack: ['C'],
		summary: 'A boolean expression evaluator in C.',
		points: [],
		links: [
			{ label: 'Repository', href: 'https://github.com/Zyxavy/Boolean-Expression-Evaluator' },
		],
	},
	{
		id: 'game-of-life',
		no: '015',
		name: 'Game of Life',
		featured: false,
		stack: ['C++'],
		summary: 'Conway’s Game of Life.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/The-Game-of-Life' }],
	},
	{
		id: 'data-structures',
		no: '016',
		name: 'Data Structures',
		featured: false,
		stack: ['C++'],
		summary: 'Basic data structures in C++.',
		points: [],
		links: [{ label: 'Repository', href: 'https://github.com/Zyxavy/Data-Structures' }],
	},
	{
		id: 'levolog-groundr',
		no: '017',
		name: 'LevoLog and Groundr',
		featured: false,
		stack: ['Flutter'],
		summary: 'Two Flutter apps: LevoLog, a workout tracker, and Groundr, a love tracker.',
		points: [],
		links: [
			{ label: 'LevoLog', href: 'https://github.com/Zyxavy/LevoLog' },
			{ label: 'Groundr', href: 'https://github.com/Zyxavy/Groundr' },
		],
	},
	{
		id: 'homelab-journey',
		no: '018',
		name: 'homelab-journey',
		featured: false,
		stack: [],
		summary:
			'A home server built from old PC hardware, running Linux, Docker containers, Pi-hole, and Jellyfin.',
		points: [],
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
		line: 'Selectory’s AI provider pool with fallback, Auloud’s Kokoro TTS, Paragon’s Workers AI, an agent built on a pre-trained LLM, and on-device AI in Healthfox.',
		evidence: ['selectory', 'auloud', 'paragon', 'python-ai-agent', 'healthfox'],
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
		line: 'BetterPalo maintainer team of 5, the 5-developer E-commerce Platform team, and client discovery for EatSeeTira.',
		evidence: ['betterpalo', 'ecommerce-capstone', 'eatseetira'],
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
		line: 'A maintainer team of 5 on BetterPalo, and client discovery with a small business on EatSeeTira.',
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
			'Member and Event Coordinator, 2024–present. Managed and coordinated school-wide events from planning through execution: logistics and leadership.',
	},
	{
		title: 'Cybersecurity Workshop & Training',
		detail:
			'2024. Hands-on nmap, network scanning, and CTF challenges. Fulfilled requirements toward CompTIA Network+ certification.',
	},
	{
		title: 'Homelab',
		detail:
			'A home server built from old PC hardware: Linux, Docker containers, Pi-hole, and Jellyfin. Documented in homelab-journey.',
		href: '#record-homelab-journey',
	},
];
