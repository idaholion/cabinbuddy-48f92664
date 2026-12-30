import { normalizeMessagePhone } from './direct-message.ts';

export interface AccessCodeRequestInput {
  name: string;
  email: string;
  phone?: string;
  cabin: string;
  howHeard: string;
  note: string;
}

export function validateAccessCodeRequest(value: unknown): AccessCodeRequestInput {
  if (!value || typeof value !== 'object') throw new Error('Request details are required');
  const fields = value as Record<string, unknown>;
  const read = (key: string, limit: number, required = true) => {
    const text = typeof fields[key] === 'string' ? fields[key].trim() : '';
    if ((required && !text) || text.length > limit) throw new Error(`Invalid ${key}`);
    return text;
  };
  const email = read('email', 255).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email');
  const typedPhone = read('phone', 30, false);
  const phone = typedPhone ? normalizeMessagePhone(typedPhone) : undefined;
  if (phone === null) throw new Error('Invalid phone');
  // Optional here so the older published form keeps working while the required field rolls out.
  return { name: read('name', 100), email, phone, cabin: read('cabin', 120), howHeard: read('howHeard', 200, false), note: read('note', 1000, false) };
}

export function accessRequestDescription(input: AccessCodeRequestInput): string {
  return [`Name: ${input.name}`, `Email: ${input.email}`, input.phone ? `Phone: ${input.phone}` : '', `Cabin / organization: ${input.cabin}`, input.howHeard ? `How they found CabinBuddy: ${input.howHeard}` : '', input.note ? `Note: ${input.note}` : ''].filter(Boolean).join('\n');
}