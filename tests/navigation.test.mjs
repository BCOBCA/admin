import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('root stack screen names remain unique across login, menu and detail routes', () => {
  const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');
  const menu = readFileSync(new URL('../src/navigation/items.ts', import.meta.url), 'utf8');
  const explicit = [...layout.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map(match => match[1]);
  const mapped = [...menu.matchAll(/href:\s*'([^']+)'/g)].map(match => match[1] === '/' ? 'index' : match[1].slice(1));
  const names = [...explicit, ...mapped];
  assert(names.length > 0, 'Expected registered screens');
  assert.deepEqual(names.filter((name, index) => names.indexOf(name) !== index), [], 'Duplicate root screen registrations');
  assert(names.includes('users/[id]/orders/[orderId]'), 'Purchased order detail remains registered');
  assert(names.includes('products/[id]'), 'Global product detail keeps product navigation active');
});

test('complaints replace orders and reviews in the menu while legacy routes stay protected', () => {
  const menu = readFileSync(new URL('../src/navigation/items.ts', import.meta.url), 'utf8');
  const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');
  assert.match(menu, /href: '\/complaints', label: 'Khiếu nại'/);
  assert.doesNotMatch(menu, /href: '\/(orders|reviews)'/);
  const protectedRoutes = layout.match(/<Stack\.Protected guard=\{!!user\}>([\s\S]*?)<\/Stack\.Protected>/)?.[1] ?? '';
  assert.match(protectedRoutes, /name="orders"/);
  assert.match(protectedRoutes, /name="reviews"/);
});

test('removes the standalone Affiliate sponsorship page from navigation and routes', () => {
  const menu = readFileSync(new URL('../src/navigation/items.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(menu, /affiliate-sponsorships/);
  assert.equal(existsSync(new URL('../app/affiliate-sponsorships.tsx', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/screens/AffiliateSponsorshipsScreen.tsx', import.meta.url)), false);
  assert.match(menu, /href: '\/affiliate'/);
});
