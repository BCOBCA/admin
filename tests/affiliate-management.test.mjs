import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sponsorshipRequest, vietnamMonth } from '../src/features/affiliate-management.ts';

const form = () => ({ name: 'Tài trợ tháng',description: '',status: 'DRAFT',scope: 'ALL',rate: '10',budget: '1000000',perOrderCap: '',priority: '1',startsAt: '2027-01-01 00:00',endsAt: '2027-02-01 00:00',targetIds: [],expectedRevision: 0 });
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
