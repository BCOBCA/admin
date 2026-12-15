import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const read=path=>readFileSync(new URL(`../${path}`,import.meta.url));
test('SPA template links the install manifest and branded iOS icon before app JavaScript',()=>{
  const html=read('public/index.html').toString();
  assert.match(html,/<html lang="vi"/);assert.match(html,/rel="manifest" href="\/manifest.json"/);
  assert.match(html,/rel="apple-touch-icon"/);assert.match(html,/apple-mobile-web-app-capable/);
  assert.match(html,/<div id="root"><\/div>/);assert.doesNotMatch(html,/serviceWorker|caches\.|localStorage|sessionStorage/);
  const entry=read('index.ts').toString();assert(entry.indexOf('web-app-install-runtime')<entry.indexOf('expo-router/entry'));
});
test('manifest identifies a standalone app on its own origin with valid transparent PNG sizes',()=>{
  const manifest=JSON.parse(read('public/manifest.json'));
  assert.equal(manifest.id,'/');assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.display,'standalone');
  assert.equal(manifest.prefer_related_applications,false);assert(manifest.name);assert(manifest.short_name);
  assert.deepEqual(manifest.icons.map(icon=>icon.sizes),['192x192','512x512']);
  for(const [file,size] of [['assets/web-favicon.png',64],['public/icons/web-app-180.png',180],...manifest.icons.map(icon=>[`public${icon.src}`,parseInt(icon.sizes)])]) {
    const png=read(file);assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.equal(png[24],8);assert.equal(png[25],6,'RGBA required');
    const data=[];for(let offset=8;offset<png.length;) {const length=png.readUInt32BE(offset);if(png.toString('ascii',offset+4,offset+8)==='IDAT')data.push(png.subarray(offset+8,offset+8+length));offset+=length+12;}
    assert.equal(inflateSync(Buffer.concat(data))[4],0,'Logo exterior must be transparent');
  }
  assert.equal(JSON.parse(read('app.json')).expo.web.favicon,'./assets/web-favicon.png');
});
