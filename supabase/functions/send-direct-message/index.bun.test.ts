import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test';

let handler: (request: Request) => Promise<Response>;
let signedIn = true;
let supervisor = true;
let notes: string | null = null;
let failing = '';
let sends: Array<{ url: string; body: string }> = [];
const originalFetch = globalThis.fetch;

const query = {
  select: () => query, eq: () => query, is: () => query, like: () => query,
  single: async () => ({ data: { supervisor_notes: notes }, error: null }),
  update: (row: { supervisor_notes: string }) => {
    notes = row.supervisor_notes;
    return { eq: () => ({ select: async () => ({ data: [{ id: 'x' }], error: null }) }) };
  },
};
mock.module('https://esm.sh/@supabase/supabase-js@2.39.3', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'u' } : null }, error: null }) },
    rpc: async () => ({ data: supervisor, error: null }),
    from: () => query,
  }),
}));
Object.defineProperty(globalThis, 'Deno', { configurable: true, value: {
  env: { get: () => 'test-only' },
  serve: (callback: typeof handler) => { handler = callback; },
} });
await import('./index');

beforeEach(() => {
  signedIn = true; supervisor = true; notes = null; failing = ''; sends = [];
  globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
    if (failing && String(url).includes(failing)) return new Response(JSON.stringify({ code: 21614 }), { status: 400 });
    sends.push({ url: String(url), body: String(init?.body) });
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
});
afterAll(() => { globalThis.fetch = originalFetch; mock.restore(); });

const send = (body: Record<string, unknown>, authorization = 'Bearer session') => handler(new Request('http://localhost', {
  method: 'POST', headers: authorization ? { Authorization: authorization } : {}, body: JSON.stringify(body),
}));
const text = { channel: 'sms', phone: '(801) 555-0123', message: 'Hello there' };

describe('supervisor direct messages', () => {
  test('a visitor who is not signed in cannot send', async () => {
    expect((await send(text, '')).status).toBe(401);
    signedIn = false;
    expect((await send(text)).status).toBe(401);
    expect(sends).toEqual([]);
  });
  test('a signed-in member who is not a supervisor cannot send', async () => {
    supervisor = false;
    expect((await send(text)).status).toBe(403);
    expect(sends).toEqual([]);
  });
  test('a supervisor can text a typed number that belongs to no cabin', async () => {
    expect(await (await send(text)).json()).toMatchObject({ sms: { sent: true } });
    expect(sends).toHaveLength(1);
    expect(new URLSearchParams(sends[0].body).get('To')).toBe('+18015550123');
  });
  test('an incomplete number sends nothing', async () => {
    expect((await send({ ...text, phone: '555-0123' })).status).toBe(400);
    expect(sends).toEqual([]);
  });
  test('email goes to exactly one typed address with its text escaped', async () => {
    const email = { channel: 'email', email: 'new@example.com', subject: 'Hi', message: '<b>Hi</b>' };
    await send(email);
    const sent = JSON.parse(sends[0].body);
    expect(sent.to).toEqual(['new@example.com']);
    expect(sent.html).toContain('&lt;b&gt;Hi&lt;/b&gt;');
    expect((await send({ ...email, email: 'a@example.com,b@example.com' })).status).toBe(400);
    expect(sends).toHaveLength(1);
  });
  test('each channel reports its own result, and notes list only what was sent', async () => {
    failing = 'twilio'; notes = 'Called first';
    const result = await (await send({ ...text, channel: 'both', email: 'new@example.com', subject: 'Hi', request_id: '12345678-1234-4123-8123-123456789abc' })).json();
    expect(result).toMatchObject({ sms: { sent: false }, email: { sent: true }, noteSaved: true });
    expect(notes).toStartWith('Called first');
    expect(notes).toContain('Sent to new@example.com: Hello there');
    expect(notes).not.toContain('+18015550123');
  });
});
