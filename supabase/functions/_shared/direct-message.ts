export type DirectMessageChannel = 'sms' | 'email' | 'both';

export interface DirectMessage {
  channel: DirectMessageChannel;
  phone?: string;
  email?: string;
  subject?: string;
  message: string;
  requestId?: string;
}

/** Longest message accepted; Twilio rejects texts over 1,600 characters including the app label. */
export const DIRECT_MESSAGE_LIMIT = 1500;

/** Returns an E.164 number, or null when the entry is not a usable phone number. */
export function normalizeMessagePhone(raw: string): string | null {
  const text = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  if (text.startsWith('+') && !digits.startsWith('1')) return /^[2-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  const local = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(local) ? `+1${local}` : null;
}

/** Validates one message to one typed recipient. Errors are written for the supervisor to read. */
export function validateDirectMessage(value: unknown): DirectMessage {
  if (!value || typeof value !== 'object') throw new Error('Message details are required.');
  const fields = value as Record<string, unknown>;
  const read = (key: string) => typeof fields[key] === 'string' ? (fields[key] as string).trim() : '';
  const channel = read('channel');
  if (channel !== 'sms' && channel !== 'email' && channel !== 'both') throw new Error('Choose text, email, or both.');

  const result: DirectMessage = { channel, message: read('message') };
  if (channel !== 'email') {
    const phone = normalizeMessagePhone(read('phone'));
    if (!phone) throw new Error('Enter a complete phone number, including area code.');
    result.phone = phone;
  }
  if (channel !== 'sms') {
    const email = read('email').toLowerCase();
    if (email.length > 255 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) throw new Error('Enter one valid email address.');
    const subject = read('subject').replace(/\s+/g, ' ');
    if (!subject || subject.length > 150) throw new Error('Enter an email subject of up to 150 characters.');
    result.email = email;
    result.subject = subject;
  }
  if (!result.message) throw new Error('Write a message first.');
  if (result.message.length > DIRECT_MESSAGE_LIMIT) throw new Error(`Keep the message under ${DIRECT_MESSAGE_LIMIT} characters.`);

  const requestId = read('request_id');
  if (requestId) {
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) throw new Error('That access request could not be found.');
    result.requestId = requestId;
  }
  return result;
}

/** Adds a sent-message line to an access request's private notes, keeping what is already there. */
export function appendSentNote(existing: string | null, sentTo: string[], message: string, when: Date): string {
  const stamp = when.toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'medium', timeStyle: 'short' });
  return [existing?.trim(), `[${stamp} MT] Sent to ${sentTo.join(' and ')}: ${message}`].filter(Boolean).join('\n\n');
}
