import { describe, expect, test } from 'bun:test';
import { accessRequestPhone, isPendingAccessRequest } from './access-code-requests';
import { accessRequestDescription, validateAccessCodeRequest } from '../../supabase/functions/_shared/access-code-request';

describe('access-code request accounting', () => {
  test('new requests need a response', () => expect(isPendingAccessRequest('new')).toBe(true));
  test('reviewed requests still need a response', () => expect(isPendingAccessRequest('reviewed')).toBe(true));
  test('code sent closes the pending request', () => expect(isPendingAccessRequest('code_sent')).toBe(false));
  test('declined closes the pending request', () => expect(isPendingAccessRequest('declined')).toBe(false));
  test('request email must be valid', () => {
    expect(() => validateAccessCodeRequest({ name: 'Test Applicant', email: 'bad', cabin: 'Test Cabin' })).toThrow('Invalid email');
  });
  test('blank applicant cannot create a request', () => {
    expect(() => validateAccessCodeRequest({ name: ' ', email: 'test@example.com', cabin: 'Test Cabin' })).toThrow('Invalid name');
  });
  test('blank cabin cannot create a request', () => {
    expect(() => validateAccessCodeRequest({ name: 'Test Applicant', email: 'test@example.com', cabin: ' ' })).toThrow('Invalid cabin');
  });
  test('request details are normalized before storage', () => {
    expect(validateAccessCodeRequest({ name: ' Test Applicant ', email: ' TEST@example.com ', cabin: ' Test Cabin ', howHeard: ' Google ', note: ' Five families ' }))
      .toEqual({ name: 'Test Applicant', email: 'test@example.com', cabin: 'Test Cabin', howHeard: 'Google', note: 'Five families' });
  });
  test('the referral answer is saved with the request details', () => {
    const details = validateAccessCodeRequest({ name: 'Test Applicant', email: 'test@example.com', cabin: 'Test Cabin', howHeard: 'A friend' });
    expect(accessRequestDescription(details)).toContain('How they found CabinBuddy: A friend');
  });
  test('older published forms without a referral answer still submit during rollout', () => {
    expect(validateAccessCodeRequest({ name: 'Test Applicant', email: 'test@example.com', cabin: 'Test Cabin' }).howHeard).toBe('');
  });
  test('an optional mobile number is kept with the request for replies', () => {
    const base = { name: 'Test Applicant', email: 'test@example.com', cabin: 'Test Cabin' };
    expect(accessRequestPhone(accessRequestDescription(validateAccessCodeRequest({ ...base, phone: '801-555-0123' })))).toBe('+18015550123');
    expect(accessRequestPhone(accessRequestDescription(validateAccessCodeRequest(base)))).toBe('');
    expect(() => validateAccessCodeRequest({ ...base, phone: '555' })).toThrow('Invalid phone');
  });
});
