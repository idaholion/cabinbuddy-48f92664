import { useState } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { DIRECT_MESSAGE_LIMIT, validateDirectMessage, type DirectMessageChannel } from '../../supabase/functions/_shared/direct-message';

interface Props {
  phone?: string;
  email?: string;
  subject?: string;
  /** Access request this answers; the sent message is added to its private notes. */
  requestId?: string;
  onSent?: () => void;
}

interface Delivery { sent: boolean; error?: string }

const CHANNELS: Array<{ value: DirectMessageChannel; label: string }> = [
  { value: 'sms', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'both', label: 'Both' },
];

export function SupervisorMessageComposer({ phone: initialPhone = '', email: initialEmail = '', subject: initialSubject = '', requestId, onSent }: Props) {
  const [channel, setChannel] = useState<DirectMessageChannel>(!initialPhone && initialEmail ? 'email' : 'sms');
  const [phone, setPhone] = useState(initialPhone);
  const [email, setEmail] = useState(initialEmail);
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const body = { channel, phone, email, subject, message, request_id: requestId };
    try {
      validateDirectMessage(body);
    } catch (invalid) {
      setError((invalid as Error).message);
      return;
    }
    setError('');
    setSending(true);
    try {
      const { data, error: sendError } = await supabase.functions.invoke('send-direct-message', { body });
      if (sendError) {
        const details = sendError instanceof FunctionsHttpError ? await sendError.context.json().catch(() => null) : null;
        setError(details?.error || 'We could not confirm the message was sent. Check with the recipient before sending it again.');
        return;
      }
      const sms = data?.sms as Delivery | undefined;
      const mail = data?.email as Delivery | undefined;
      if (data?.noteSaved === false) toast.warning('Message sent, but it could not be added to the request notes.');
      const sent = [sms?.sent && 'Text', mail?.sent && 'Email'].filter(Boolean).join(' and ');
      const failed = [sms && !sms.sent && `Text not sent: ${sms.error}`, mail && !mail.sent && `Email not sent: ${mail.error}`].filter(Boolean).join(' ');
      if (!sent) {
        setError(failed || 'The message could not be sent.');
        return;
      }
      if (failed) {
        // Leave only the part that failed selected, so trying again cannot repeat the part that worked.
        setChannel(sms?.sent ? 'email' : 'sms');
        setError(`${sent} sent. ${failed}`);
        return;
      }
      toast.success(`${sent} sent`);
      setPhone(initialPhone); setEmail(initialEmail); setSubject(initialSubject); setMessage('');
      onSent?.();
    } catch {
      setError('We could not confirm the message was sent. Check with the recipient before sending it again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={send} noValidate className="space-y-4">
      <fieldset disabled={sending} className="space-y-4">
        <div className="space-y-2">
          <Label id="direct-message-channel">Send by</Label>
          <RadioGroup aria-labelledby="direct-message-channel" value={channel} onValueChange={value => { setChannel(value as DirectMessageChannel); setError(''); }} className="flex gap-6">
            {CHANNELS.map(({ value, label }) => (
              <div key={value} className="flex items-center gap-2">
                <RadioGroupItem id={`direct-message-by-${value}`} value={value} />
                <Label htmlFor={`direct-message-by-${value}`} className="cursor-pointer text-base font-normal">{label}</Label>
              </div>
            ))}
          </RadioGroup>
        </div>
        {channel !== 'email' && (
          <div className="space-y-2">
            <Label htmlFor="direct-message-phone">Phone number</Label>
            <Input id="direct-message-phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 123-4567" maxLength={30} className="text-base" />
          </div>
        )}
        {channel !== 'sms' && <>
          <div className="space-y-2">
            <Label htmlFor="direct-message-email">Email address</Label>
            <Input id="direct-message-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" maxLength={255} className="text-base" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="direct-message-subject">Email subject</Label>
            <Input id="direct-message-subject" value={subject} onChange={e => setSubject(e.target.value)} maxLength={150} className="text-base" />
          </div>
        </>}
        <div className="space-y-2">
          <Label htmlFor="direct-message-body">Message</Label>
          <Textarea id="direct-message-body" value={message} onChange={e => setMessage(e.target.value)} rows={5} maxLength={DIRECT_MESSAGE_LIMIT} className="text-base" />
          <p className="text-sm text-muted-foreground">
            Sent from CabinBuddy, not your personal phone or email. Replies do not come back here, so say how to reach you if you need an answer.
          </p>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit">
          {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Send className="mr-2 h-4 w-4" />}
          {sending ? 'Sending…' : 'Send Message'}
        </Button>
      </fieldset>
    </form>
  );
}
