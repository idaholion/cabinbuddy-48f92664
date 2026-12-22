import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function GuestAccess() {
  const [params] = useSearchParams();
  const org = params.get('org');
  const token = params.get('token');
  const { data, isLoading, error } = useQuery({
    queryKey: ['guest-cabin-preview', org, token],
    enabled: Boolean(org && token),
    retry: false,
    gcTime: 0,
    refetchInterval: 60_000,
    queryFn: async () => {
      const result = await (supabase as any).rpc('get_guest_cabin_preview', { org_id: org, token });
      if (result.error) throw result.error;
      return result.data as { name: string; features: { id: string; title: string; description: string }[] } | null;
    },
  });
  return <main className="min-h-screen bg-background px-4 py-8"><div className="mx-auto max-w-4xl space-y-6">
    <Button variant="outline" asChild><Link to="/">Back to Welcome</Link></Button>
    {isLoading ? <p>Checking guest link...</p> : error || !data ? <Card><CardHeader><CardTitle>Guest link unavailable</CardTitle></CardHeader><CardContent>This link has expired, been revoked, or is not valid. Ask the cabin administrator for a new link.</CardContent></Card> : <>
      <header className="space-y-3"><p className="font-medium text-primary">Read-only guest overview</p><h1 className="text-3xl font-bold">{data.name}</h1><p className="text-muted-foreground">This limited preview shows the cabin's enabled features. Member information, bookings, documents, and finances are private. Guests cannot make reservations or change anything.</p></header>
      <div className="grid gap-4 sm:grid-cols-2">{data.features.map(feature => <Card key={feature.id}><CardHeader><CardTitle className="text-lg">{feature.title}</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">{feature.description}</p></CardContent></Card>)}</div>
    </>}
  </div></main>;
}
