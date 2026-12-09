export interface AccessCodeRequestInput {
  name: string;
  email: string;
  cabin: string;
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
  return { name: read('name', 100), email, cabin: read('cabin', 120), note: read('note', 1000, false) };
}

export function accessRequestDescription(input: AccessCodeRequestInput): string {
  return [`Name: ${input.name}`, `Email: ${input.email}`, `Cabin / organization: ${input.cabin}`, input.note ? `Note: ${input.note}` : ''].filter(Boolean).join('\n');
}