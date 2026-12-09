import { describe, expect, test } from 'bun:test';
import { isPendingAccessRequest } from './access-code-requests';
import { validateAccessCodeRequest } from '../../supabase/functions/_shared/access-code-request';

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
    expect(validateAccessCodeRequest({ name: ' Test Applicant ', email: ' TEST@example.com ', cabin: ' Test Cabin ', note: ' Five families ' }))
      .toEqual({ name: 'Test Applicant', email: 'test@example.com', cabin: 'Test Cabin', note: 'Five families' });
  });
});