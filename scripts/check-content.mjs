// Scans dist/**/*.html after the build. Fails on banned strings and on
// root-relative links or assets that skip the /Portfolio/ base path.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const base = '/Portfolio/';
const banned = [/₱/, /co-authored/i, /todo/i, /tbd/i, /\u2014|&mdash;|&#8212;/];
const attr = /\b(?:href|src)\s*=\s*["']([^"']*)["']/gi;

function htmlFiles(dir) {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return htmlFiles(path);
		return name.endsWith('.html') ? [path] : [];
	});
}

let files;
try {
	files = htmlFiles(dist);
} catch {
	console.error('check:content: dist/ not found. Run pnpm build first.');
	process.exit(1);
}
if (files.length === 0) {
	console.error('check:content: no HTML files in dist/.');
	process.exit(1);
}

const failures = [];
for (const file of files) {
	const text = readFileSync(file, 'utf8');
	const where = (index) => `${relative(root, file)}:${text.slice(0, index).split('\n').length}`;

	for (const pattern of banned) {
		const m = pattern.exec(text);
		if (m) failures.push(`${where(m.index)}  banned "${m[0]}" (${pattern})`);
	}

	for (const m of text.matchAll(attr)) {
		const value = m[1];
		if (value.startsWith('/') && !value.startsWith(base)) {
			failures.push(`${where(m.index)}  link without base "${value}"`);
		}
	}
}

if (failures.length > 0) {
	console.error(`check:content failed (${failures.length}):`);
	for (const f of failures) console.error(`  ${f}`);
	process.exit(1);
}
console.log(`check:content passed: ${files.length} HTML file(s) scanned.`);
