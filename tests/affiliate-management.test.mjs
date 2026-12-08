import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sponsorshipCalendarDays, sponsorshipHistoryPath, sponsorshipRequest, vietnamMonth } from '../src/features/affiliate-management.ts';

const form = () => ({ name: 'Tài trợ tháng',description: '',status: 'DRAFT',scope: 'ALL',rate: '10',budget: '1000000',perOrderCap: '',priority: '1',startsAt: '2027-01-01 00:00',endsAt: '2027-02-01 00:00',targetIds: [],expectedRevision: 0 });

test('sponsorship history encodes filters and requests twenty programs per page', () => {
  const path = sponsorshipHistoryPath(2, '  Tết & ưu đãi  ', 'ENDED');
  const [resource, query] = path.split('?');
  assert.equal(resource, '/admin/affiliate/sponsorships');
  assert.deepEqual(Object.fromEntries(new URLSearchParams(query)), { page: '2', pageSize: '20', search: 'Tết & ưu đãi', status: 'ENDED' });
  assert.equal(new URLSearchParams(sponsorshipHistoryPath(1, '', '').split('?')[1]).has('status'), false);
});

test('sponsorship calendar starts weeks on Monday and handles leap years', () => {
  const december = sponsorshipCalendarDays('2026-12');
  assert.equal(december[0], null);
  assert.equal(december[1], '2026-12-01');
  assert.equal(december.filter(Boolean).length, 31);
  assert.equal(december.length % 7, 0);
  assert.equal(sponsorshipCalendarDays('2028-02').filter(Boolean).length, 29);
  assert.equal(sponsorshipCalendarDays('2027-02').filter(Boolean).length, 28);
  assert.deepEqual(sponsorshipCalendarDays('2026-13'), []);
});
test('sponsorship rates cap at 10% and timestamps use Vietnam timezone', () => {
  const value = form(); const request = sponsorshipRequest(value);
  assert.equal(request.rate,.1); assert.equal(request.startsAt,'2026-12-31T17:00:00.000Z');
  value.rate = '10.01'; assert.throws(() => sponsorshipRequest(value), /10%/);
});
test('targeted campaigns need targets and an ordered interval', () => {
  const value = form(); value.scope = 'PRODUCT';
  assert.throws(() => sponsorshipRequest(value), /phạm vi/);
  value.targetIds = ['product']; value.endsAt = value.startsAt;
  assert.throws(() => sponsorshipRequest(value), /kết thúc/);
});
test('default month follows Vietnam at a UTC month boundary', () => {
  assert.equal(vietnamMonth(new Date('2026-12-31T17:00:00Z')), '2027-01');
});
test('invalid calendar dates are not silently moved into the next month', () => {
  const value = form(); value.startsAt = '2027-02-30 00:00'; value.endsAt = '2027-04-01 00:00';
  assert.throws(() => sponsorshipRequest(value), /thời gian|Thời gian/);
});
