import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bannerInput, bannerStatus, imageUpload, newBannerDraft, readBanners, readUploadedImage } from '../src/features/banners.ts';

const now = Date.parse('2026-12-08T03:30:00Z');
const draft = () => ({ ...newBannerDraft(now), imageUrl: ' https://example.test/banner.png ', targetUrl: '' });

test('new banner defaults to active with a thirty day schedule in Vietnam time', () => {
  const input = bannerInput(draft());
  assert.equal(input.startsAt, '2026-12-08T03:30:00.000Z');
  assert.equal(Date.parse(input.endsAt) - Date.parse(input.startsAt), 30 * 86400000);
  assert.equal(input.isActive, true); assert.equal(input.imageUrl, 'https://example.test/banner.png');
  assert.equal(input.targetUrl, '');
});
test('rejects missing/unsafe images, unsafe targets, invalid dates and reversed scheduling', () => {
  for (const change of [{ imageUrl: '' }, { imageUrl: 'data:image/png;base64,AAA' }, { targetUrl: 'javascript:alert(1)' }, { startsAt: 'invalid' }, { startsAt: '2026-02-30T08:30' }, { endsAt: '2026-12-01T08:30' }])
    assert.throws(() => bannerInput({ ...draft(), ...change }));
});
test('decodes paged banners and distinguishes display status at exact schedule boundaries', () => {
  const b = { id: 'banner', ...bannerInput(draft()) };
  const result = readBanners({ items: [b], page: 1, pageSize: 12, totalItems: 1, totalPages: 1 });
  assert.equal(result.items[0].id, 'banner');
  assert.equal(bannerStatus(b, now), 'active');
  assert.equal(bannerStatus(b, now - 1), 'scheduled');
  assert.equal(bannerStatus(b, Date.parse(b.endsAt)), 'expired');
  assert.equal(bannerStatus({ ...b, isActive: false }, now), 'inactive');
  assert.throws(() => readBanners({ items: [{}] }));
  assert.throws(() => readBanners({ ...result, totalItems: -1 }));
});
test('uploads only supported nonempty images up to 5MiB and checks provider response', () => {
  const file = new File([new Uint8Array(32)], 'banner.png', { type: 'image/png' });
  assert.equal(imageUpload(file).get('file').name, 'banner.png');
  for (const f of [new File(['svg'], 'image.svg', { type: 'image/svg+xml' }), new File([], 'empty.png', { type: 'image/png' }), new File([new Uint8Array(5242881)], 'big.png', { type: 'image/png' })]) assert.throws(() => imageUpload(f));
  assert.equal(readUploadedImage({ url: 'https://example.test/upload.png', publicId: 'test' }), 'https://example.test/upload.png');
  assert.throws(() => readUploadedImage({ url: 'javascript:alert(1)' }));
});
