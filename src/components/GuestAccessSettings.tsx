import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { validGuestLinkHours } from '@/lib/guest-link-policy';
import { toast } from 'sonner';

interface GuestAccessSettingsProps { organizationId: string; }

export const GuestAccessSettings = ({ organizationId }: GuestAccessSettingsProps) => {
  const [hours, setHours] = useState(168);
  const [newLink, setNewLink] = useState('');
  const queryClient = useQueryClient();
  const key = ['admin-guest-link', organizationId];
  const permission = useQuery({
    queryKey: ['can-manage-guest-links', organizationId],
    queryFn: async () => {
      const result = await (supabase as any).rpc('can_manage_guest_links', { org_id: organizationId });
      if (result.error) throw result.error;
      return result.data === true;
    },
  });
  const { data, isLoading, error } = useQuery({
    queryKey: key,
    enabled: permission.data === true,
    queryFn: async () => {
      const result = await (supabase as any).rpc('get_admin_guest_link_settings', { org_id: organizationId });
      if (result.error) throw result.error;
      return result.data as { active: boolean; expires_at: string | null };
    },
  });
  const mutation = useMutation({
    mutationFn: async (action: 'create' | 'revoke') => {
      if (action === 'create' && !validGuestLinkHours(hours)) throw new Error('Choose whole hours between 1 and 8760.');
      const result = action === 'create'
        ? await supabase.rpc('generate_guest_access_token', { org_id: organizationId, expires_hours: hours })
        : await supabase.rpc('revoke_guest_access', { org_id: organizationId });
      if (result.error || !result.data) throw result.error ?? new Error('The guest link could not be updated.');
      return { action, token: result.data };
    },
    onSuccess: ({ action, token }) => {
      setNewLink(action === 'create' ? `${window.location.origin}/guest?${new URLSearchParams({ org: organizationId, token: String(token) })}` : '');
      queryClient.invalidateQueries({ queryKey: key });
      toast.success(action === 'create' ? 'Guest link created. Previous links no longer work.' : 'Guest access revoked.');
    },
    onError: () => toast.error('Unable to update guest access. Check your administrator access and required guest-link update.'),
  });
  if (permission.isLoading) return <p>Checking administrator access...</p>;
  if (permission.error) return <p role="alert">Guest link settings require the accompanying Supabase update.</p>;
  if (!permission.data) return <p>Only this cabin's administrator can manage guest links.</p>;
  if (isLoading) return <p>Loading guest link settings...</p>;
  if (error) return <p role="alert">Guest link settings are unavailable. The required guest-link update must be installed in Supabase, and only this cabin's administrator can use these controls.</p>;
  return <section className="space-y-4" aria-label="Guest Access controls">
    <p className="text-sm text-muted-foreground">Share only your cabin's name and enabled feature descriptions. Guests cannot see member names, contact details, reservations, documents, or finances, and cannot book or change anything.</p>
    <p className="font-medium">{data?.active ? `Guest link active until ${new Date(data.expires_at!).toLocaleString()}` : 'No active guest link'}</p>
    <p className="text-sm text-muted-foreground">Anyone with the link can view this limited overview until it expires or you revoke it. Creating a replacement invalidates the previous link. Creating a link does not email or text anyone.</p>
    <div className="space-y-2"><Label htmlFor="guest-link-hours">Link expires in (hours)</Label><Input id="guest-link-hours" type="number" min={1} max={8760} step={1} value={hours} onChange={e => setHours(Number(e.target.value))} className="max-w-xs" />
      {!validGuestLinkHours(hours) && <p role="alert" className="text-sm text-destructive">Choose whole hours between 1 and 8760.</p>}</div>
    <div className="flex flex-wrap gap-2"><Button disabled={mutation.isPending || !validGuestLinkHours(hours)} onClick={() => mutation.mutate('create')}>{data?.active ? 'Replace Guest Link' : 'Create Guest Link'}</Button>
      {data?.active && <Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate('revoke')}>Revoke Guest Link</Button>}</div>
    {newLink && <div className="space-y-2 rounded-lg border p-4"><Label htmlFor="new-guest-link">New Guest Link</Label><Input id="new-guest-link" readOnly value={newLink} /><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(newLink); toast.success('Guest link copied.'); } catch { toast.error('Copy failed. Select and copy the link above.'); } }}>Copy Guest Link</Button></div>}
    <p className="text-xs text-muted-foreground">For security, an existing link cannot be recovered after leaving this page. Keep your copied link or create a replacement.</p>
  </section>;
};
