import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('root stack screen names remain unique across login, menu and detail routes', () => {
  const layout = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');
  const menu = readFileSync(new URL('../src/navigation/items.ts', import.meta.url), 'utf8');
  const explicit = [...layout.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map(match => match[1]);
  const mapped = [...menu.matchAll(/href:\s*'([^']+)'/g)].map(match => match[1] === '/' ? 'index' : match[1].slice(1));
  const names = [...explicit, ...mapped];
  assert(names.length > 0, 'Expected registered screens');
  assert.deepEqual(names.filter((name, index) => names.indexOf(name) !== index), [], 'Duplicate root screen registrations');
  assert(names.includes('users/[id]/orders/[orderId]'), 'Purchased order detail remains registered');
});
