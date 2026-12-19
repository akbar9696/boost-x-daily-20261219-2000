// Waffle Puffin Cherub — checker for a make.fun Boost-X entry (Node 22, stdlib only).
// The scored thing is four public X posts; this program only guards the address
// list in POSTS.json before copying it to the output folder for the house.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const addressPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;

function fail(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(sourceDir, 'POSTS.json'), 'utf8');
} catch {
  fail('file is missing or unreadable');
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch {
  fail('file is not valid JSON');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.length === 0 || posts.length > 4) {
  fail('posts must be an array holding between one and four addresses');
}

const seenIds = new Set<string>();
let owner: string | null = null;
for (const entry of posts) {
  if (typeof entry !== 'string') fail('every post address must be a string');
  const match = addressPattern.exec(entry);
  if (!match) fail(`not an X status address: ${entry}`);
  const [, handle, id] = match;
  if (handle.toLowerCase() === 'makefunai') fail('the house account cannot be the entrant');
  if (owner === null) owner = handle.toLowerCase();
  if (handle.toLowerCase() !== owner) fail('all posts must come from a single account');
  if (seenIds.has(id)) fail(`status id repeated: ${id}`);
  seenIds.add(id);
}

const ordered = [...(posts as string[])].sort((a, b) => {
  const left = BigInt(addressPattern.exec(a)![2]);
  const right = BigInt(addressPattern.exec(b)![2]);
  return left < right ? -1 : left > right ? 1 : 0;
});

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'POSTS.json'), JSON.stringify({ posts: ordered }, null, 2) + '\n');
console.log(`ok: ${ordered.length} post(s) from @${owner} written to ${outputDir}/POSTS.json`);
