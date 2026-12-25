import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ClipboardList, RefreshCw, Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SupervisorMessageComposer } from '@/components/SupervisorMessageComposer';
import { createOrganizationContext, secureSelect, secureUpdate } from '@/lib/secure-queries';
import { ACCESS_REQUEST_STATUSES, AccessRequestStatus, accessRequestPhone, accessRequestStatusLabel, isPendingAccessRequest } from '@/lib/access-code-requests';

interface AccessRequest {
  id: string;
  title: string;
  description: string;
  email: string | null;
  status: string;
  supervisor_notes: string | null;
  created_at: string;
  updated_at: string;
}

// These are platform requests, not cabin records. Existing supervisor RLS controls access.
const context = createOrganizationContext('supervisor-access-requests');
const options = { skipIsolation: true, showTestWarning: false };

export function AccessCodeRequests() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AccessRequest | null>(null);
  const [replyingTo, setReplyingTo] = useState<AccessRequest | null>(null);
  const [status, setStatus] = useState<AccessRequestStatus>('new');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows: AccessRequest[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error: readError } = await secureSelect('feedback', context, options)
          .is('organization_id', null).eq('type', 'supervisor_request')
          .like('title', 'Access code request:%')
          .order('created_at', { ascending: false }).order('id', { ascending: false })
          .range(offset, offset + 999);
        if (readError) throw readError;
        const batch = (data || []) as AccessRequest[];
        rows.push(...batch);
        if (batch.length < 1000) break;
      }
      setRequests(rows);
    } catch {
      setError('Incoming requests could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const { data, error: updateError } = await secureUpdate('feedback', {
        status, supervisor_notes: notes.trim() || null, updated_at: new Date().toISOString(),
      }, context, options).eq('id', selected.id).is('organization_id', null)
        .eq('type', 'supervisor_request').like('title', 'Access code request:%').select().single();
      if (updateError || !data) throw updateError || new Error('Request was not saved');
      setRequests(current => current.map(row => row.id === selected.id ? data as AccessRequest : row));
      setSelected(null);
      toast.success('Request updated');
    } catch {
      toast.error('Request could not be saved. Your notes are still here; please try again.');
    } finally {
      setSaving(false);
    }
  };

  const pending = requests.filter(row => isPendingAccessRequest(row.status)).length;
  const visible = requests.filter(row => {
    const matchesStatus = filter === 'all' || (filter === 'pending' ? isPendingAccessRequest(row.status) : row.status === filter);
    return matchesStatus && `${row.title} ${row.description} ${row.email || ''}`.toLowerCase().includes(search.toLowerCase().trim());
  });

  return (
    <section className="space-y-4" aria-labelledby="incoming-requests-heading">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <ClipboardList className="h-5 w-5" />
          <h2 id="incoming-requests-heading" className="text-xl font-semibold">Incoming Requests</h2>
          <Badge variant={pending ? 'destructive' : 'secondary'}>{pending} awaiting response</Badge>
        </div>
        <Button variant="outline" size="icon" aria-label="Refresh incoming requests" title="Refresh incoming requests" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
        </Button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger aria-label="Filter incoming requests" className="sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Awaiting response</SelectItem>
            <SelectItem value="all">All requests</SelectItem>
            {Object.entries(ACCESS_REQUEST_STATUSES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input aria-label="Search incoming requests" placeholder="Search name, cabin, or email" value={search} onChange={e => setSearch(e.target.value)} className="sm:max-w-md" />
      </div>
      {error ? <p role="alert" className="text-destructive">{error}</p> : loading ? <p className="text-muted-foreground py-6">Loading requests…</p> : visible.length === 0 ? (
        <p className="text-muted-foreground py-6">{requests.length ? 'No requests match this filter.' : 'No incoming requests yet.'}</p>
      ) : <div className="divide-y border-y">
        {visible.map(row => (
          <div key={row.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold break-words">{row.title.replace(/^Access code request:\s*/, '')}</h3>
                <Badge variant={row.status === 'new' ? 'destructive' : 'secondary'}>{accessRequestStatusLabel(row.status)}</Badge>
              </div>
              <p className="text-sm whitespace-pre-wrap break-words">{row.description}</p>
              <p className="text-xs text-muted-foreground">Requested {format(new Date(row.created_at), 'MMM d, yyyy h:mm a')}</p>
              {row.supervisor_notes && <p className="text-sm whitespace-pre-wrap break-words"><span className="font-medium">Private notes: </span>{row.supervisor_notes}</p>}
              {row.updated_at !== row.created_at && <p className="text-xs text-muted-foreground">Updated {format(new Date(row.updated_at), 'MMM d, yyyy h:mm a')}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 self-start">
            <Button onClick={() => setReplyingTo(row)}><Send className="h-4 w-4 mr-2" />Reply</Button>
            <Button variant="outline" onClick={() => {
              setSelected(row); setNotes(row.supervisor_notes || '');
              setStatus(row.status in ACCESS_REQUEST_STATUSES ? row.status as AccessRequestStatus : 'reviewed');
            }}>Review Request</Button>
            </div>
          </div>
        ))}
      </div>}
      <Dialog open={!!selected} onOpenChange={open => { if (!open && !saving) setSelected(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Access Request</DialogTitle>
            <DialogDescription>{selected?.title.replace(/^Access code request:\s*/, '')}</DialogDescription>
          </DialogHeader>
          <p className="text-sm whitespace-pre-wrap break-words">{selected?.description}</p>
          {selected?.email && <Button variant="outline" asChild><a href={`mailto:${encodeURIComponent(selected.email)}?subject=CabinBuddy%20access%20request`}>Email Applicant</a></Button>}
          <div className="space-y-2">
            <Label htmlFor="access-request-status">Response status</Label>
            <Select value={status} onValueChange={value => setStatus(value as AccessRequestStatus)} disabled={saving}>
              <SelectTrigger id="access-request-status"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(ACCESS_REQUEST_STATUSES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="access-request-notes">Private supervisor notes</Label>
            <Textarea id="access-request-notes" value={notes} onChange={e => setNotes(e.target.value)} rows={4} disabled={saving} placeholder="Code sent, response date, or follow-up details" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={saving} onClick={() => setSelected(null)}>Cancel</Button>
            <Button disabled={saving} onClick={save}><Save className="h-4 w-4 mr-2" />{saving ? 'Saving…' : 'Save Request'}</Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!replyingTo} onOpenChange={open => { if (!open) setReplyingTo(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reply to Request</DialogTitle>
            <DialogDescription>
              {replyingTo?.title.replace(/^Access code request:\s*/, '')}. Your message is added to this request's private notes.
            </DialogDescription>
          </DialogHeader>
          {replyingTo && <SupervisorMessageComposer
            key={replyingTo.id}
            phone={accessRequestPhone(replyingTo.description)}
            email={replyingTo.email || ''}
            subject="Your CabinBuddy access request"
            requestId={replyingTo.id}
            onSent={() => { setReplyingTo(null); void load(); }}
          />}
        </DialogContent>
      </Dialog>
    </section>
  );
}