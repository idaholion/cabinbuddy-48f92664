import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test';

let handler: (request: Request) => Promise<Response>;
let rows: Array<Record<string, unknown>> = [];
let events: string[] = [];
let saveFails = false;
let duplicate = false;
const originalFetch = globalThis.fetch;

mock.module('https://esm.sh/@supabase/supabase-js@2.39.3', () => ({
  createClient: () => ({
    from: (table: string) => table === 'feedback' ? {
      upsert: (row: Record<string, unknown>, options: Record<string, unknown>) => {
        events.push('save');
        rows.push({ ...row, options });
        return { select: async () => ({ data: duplicate ? [] : [{ id: row.id }], error: saveFails ? new Error('save failed') : null }) };
      },
    } : {
      select: () => ({ eq: async () => ({ data: [{ email: 'supervisor@example.com', phone: '+15551234567' }], error: null }) }),
    },
  }),
}));

Object.defineProperty(globalThis, 'Deno', { configurable: true, value: {
  env: { get: () => 'test-only' },
  serve: (callback: typeof handler) => { handler = callback; },
} });
await import('./index');

beforeEach(() => {
  rows = []; events = []; saveFails = false; duplicate = false;
  globalThis.fetch = mock(async () => {
    events.push('alert');
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
});
afterAll(() => { globalThis.fetch = originalFetch; mock.restore(); });

const request = () => new Request('http://localhost/request', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ feedback_id: '12345678-1234-4123-8123-123456789abc', access_request: {
    name: 'Test Applicant', email: 'test@example.com', cabin: 'Test Cabin', note: 'Five families',
  } }),
});

describe('access request persistence and alerts', () => {
  test('saves an unassigned New request before email and SMS', async () => {
    const response = await handler(request());
    expect(await response.json()).toMatchObject({ saved: true, emailSent: true, smsSent: 1 });
    expect(events).toEqual(['save', 'alert', 'alert']);
    expect(rows[0]).toMatchObject({ status: 'new', user_id: null, organization_id: null, email: 'test@example.com', title: 'Access code request: Test Cabin' });
  });
  test('duplicate retries do not overwrite status or resend alerts', async () => {
    duplicate = true;
    const response = await handler(request());
    expect(await response.json()).toMatchObject({ saved: true });
    expect(events).toEqual(['save']);
    expect(rows[0]?.options).toEqual({ onConflict: 'id', ignoreDuplicates: true });
  });
  test('failed save does not claim success or send alerts', async () => {
    saveFails = true;
    const response = await handler(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toHaveProperty('error');
    expect(events).toEqual(['save']);
  });
  test('email failure retains the request and still attempts SMS', async () => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      events.push('alert');
      if (String(url).includes('resend')) throw new Error('Email unavailable');
      return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch;
    const response = await handler(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ saved: true, emailSent: false, smsSent: 1 });
    expect(events).toEqual(['save', 'alert', 'alert']);
  });
});