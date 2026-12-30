import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { normalizeMessagePhone } from "../../supabase/functions/_shared/direct-message";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const RequestAccessCodeDialog = ({ open, onOpenChange }: Props) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cabin, setCabin] = useState("");
  const [howHeard, setHowHeard] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);

  const reset = () => {
    requestId.current = null;
    setName(""); setEmail(""); setPhone(""); setCabin(""); setHowHeard(""); setNote(""); setSent(false); setError("");
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (phone.trim() && !normalizeMessagePhone(phone)) {
      setError("Please enter a complete mobile number with area code, or leave it blank.");
      return;
    }
    setSending(true);
    setError("");
    requestId.current ??= crypto.randomUUID();
    try {
      const { data, error: fnError } = await supabase.functions.invoke("send-feedback-notification", {
        body: {
          feedback_id: requestId.current,
          access_request: { name: name.trim(), email: email.trim(), phone: phone.trim(), cabin: cabin.trim(), howHeard: howHeard.trim(), note: note.trim() },
          type: "supervisor_request",
          page: window.location.pathname,
        },
      });
      if (fnError || data?.error || !data?.saved) throw new Error('Request was not saved');
      setSent(true);
    } catch {
      setError("We couldn't save your request. Please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request an Access Code</DialogTitle>
          <DialogDescription>
            An access code lets you start a new cabin in CabinBuddy. Tell us a little about your cabin and CabinBuddy will email you a code. Replies come from cabinbuddy.org—please check your spam or junk folder if you don't see a response.
          </DialogDescription>
        </DialogHeader>
        {sent ? (
          <div className="text-center space-y-3 py-4">
            <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
            <p className="font-medium">Request sent!</p>
            <p className="text-sm text-muted-foreground">
              CabinBuddy will review your details and email your access code to {email}.
            </p>
            <p className="text-sm text-muted-foreground">
              Please check your spam or junk folder for replies from cabinbuddy.org if you don't see our message in your inbox.
            </p>
            <Button className="w-full" onClick={() => handleOpenChange(false)}>Close</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="req-name">Your name</Label>
              <Input id="req-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="req-email">Email</Label>
              <Input id="req-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="req-phone">Mobile phone (optional)</Label>
              <Input id="req-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} aria-describedby="req-phone-help" />
              <p id="req-phone-help" className="text-xs text-muted-foreground">If you add a number, you agree CabinBuddy may text you about this request.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="req-cabin">Cabin or organization name</Label>
              <Input id="req-cabin" placeholder="e.g. Bear Lake Cabin" value={cabin} onChange={(e) => setCabin(e.target.value)} required maxLength={120} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="req-how-heard">How did you hear about us?</Label>
              <Input id="req-how-heard" placeholder="e.g. Google, a friend, or social media" value={howHeard} onChange={(e) => setHowHeard(e.target.value)} required maxLength={200} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="req-note">Anything else? (optional)</Label>
              <Textarea id="req-note" placeholder="e.g. 5 families share our cabin each summer" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={sending}>
              {sending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Sending...</> : "Send Request"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
