import { describe, expect, test } from 'bun:test';
import {
  isContinuationOfPreviousStay, hasConsecutiveNextStay, getChainedEndDate,
  findActiveVisitReservation, shouldShowDepartureChecklist,
} from '../../supabase/functions/_shared/consecutive-stays';

const first = {
  id: 'week-1', organization_id: 'andrew', family_group: 'Debbie', status: 'confirmed',
  start_date: '2027-07-02', end_date: '2027-07-09',
  host_assignments: [{ host_name: 'Debbie', host_email: 'debbie@example.test' }],
};
const second = {
  ...first, id: 'week-2', start_date: '2027-07-09', end_date: '2027-07-16', host_assignments: [],
};

describe('back-to-back stay reminders and Departure Checklist', () => {
  test('an unassigned second host suppresses the intermediate arrival reminder', () => {
    expect(isContinuationOfPreviousStay(second, [first, second])).toBe(true);
  });
  test('an unassigned second host suppresses the intermediate departure reminder', () => {
    expect(hasConsecutiveNextStay(first, [first, second])).toBe(true);
  });
  test('same explicitly assigned host continues the visit', () => {
    expect(isContinuationOfPreviousStay({ ...second, host_assignments: first.host_assignments }, [first])).toBe(true);
  });
  test('different explicit host email gets a normal arrival reminder', () => {
    const handoff = { ...second, host_assignments: [{ host_name: 'Son', host_email: 'son@example.test' }] };
    expect(isContinuationOfPreviousStay(handoff, [first])).toBe(false);
  });
  test('different explicit host name preserves a normal departure reminder', () => {
    const prior = { ...first, host_assignments: [{ host_name: 'Debbie' }] };
    const handoff = { ...second, host_assignments: [{ host_name: 'Son' }] };
    expect(hasConsecutiveNextStay(prior, [handoff])).toBe(false);
  });
  test('different families never share a visit even with the same host', () => {
    expect(hasConsecutiveNextStay(first, [{ ...second, family_group: 'Grandy', host_assignments: first.host_assignments }])).toBe(false);
  });
  test('different organizations never share a visit', () => {
    expect(hasConsecutiveNextStay(first, [{ ...second, organization_id: 'paul' }])).toBe(false);
  });
  test('a gap between stays preserves the departure reminder', () => {
    expect(hasConsecutiveNextStay(first, [{ ...second, start_date: '2027-07-10' }])).toBe(false);
  });
  test('cancelled stays cannot suppress reminders', () => {
    expect(hasConsecutiveNextStay(first, [{ ...second, status: 'cancelled' }])).toBe(false);
  });
  test('unused stays cannot suppress reminders', () => {
    expect(hasConsecutiveNextStay(first, [{ ...second, status: 'unused' }])).toBe(false);
  });
  test('transferred-out stays cannot suppress reminders', () => {
    expect(hasConsecutiveNextStay(first, [{ ...second, transfer_type: 'transferred_out' }])).toBe(false);
  });
  test('three consecutive weeks show the true final departure date', () => {
    const third = { ...second, id: 'week-3', start_date: '2027-07-16', end_date: '2027-07-23' };
    expect(getChainedEndDate(first, [third, second, first])).toBe('2027-07-23');
  });
  test('an unassigned segment cannot bridge to a different explicit host in the arrival date projection', () => {
    const third = { ...second, id: 'week-3', start_date: '2027-07-16', end_date: '2027-07-23',
      host_assignments: [{ host_name: 'Son', host_email: 'son@example.test' }] };
    expect(getChainedEndDate(first, [first, second, third])).toBe('2027-07-16');
  });
  test('transition Friday selects the new segment regardless of query order', () => {
    expect(findActiveVisitReservation([first, second], '2027-07-09')?.id).toBe('week-2');
  });
  test('a third-week different host gets an arrival reminder after an unassigned week', () => {
    const third = { ...second, id: 'week-3', start_date: '2027-07-16', end_date: '2027-07-23',
      host_assignments: [{ host_name: 'Son', host_email: 'son@example.test' }] };
    expect(isContinuationOfPreviousStay(third, [first, second, third])).toBe(false);
  });
  test('the unassigned week keeps its departure reminder before a later host handoff', () => {
    const third = { ...second, id: 'week-3', start_date: '2027-07-16', end_date: '2027-07-23',
      host_assignments: [{ host_name: 'Son', host_email: 'son@example.test' }] };
    expect(hasConsecutiveNextStay(second, [first, second, third])).toBe(false);
    expect(getChainedEndDate(second, [first, second, third])).toBe('2027-07-16');
  });
  test('the Departure Checklist is hidden before the final segment', () => {
    expect(shouldShowDepartureChecklist(first, [first, second])).toBe(false);
  });
  test('the Departure Checklist is available for the final segment', () => {
    expect(shouldShowDepartureChecklist(second, [first, second])).toBe(true);
  });
  test('a real host handoff keeps the outgoing host Departure Checklist', () => {
    const handoff = { ...second, host_assignments: [{ host_name: 'Son', host_email: 'son@example.test' }] };
    expect(shouldShowDepartureChecklist(first, [first, handoff])).toBe(true);
  });
  test('projection never changes saved reservation dates', () => {
    const stays = [structuredClone(first), structuredClone(second)];
    const before = JSON.stringify(stays);
    getChainedEndDate(stays[0], stays);
    findActiveVisitReservation(stays, '2027-07-09');
    shouldShowDepartureChecklist(stays[0], stays);
    expect(JSON.stringify(stays)).toBe(before);
  });
});