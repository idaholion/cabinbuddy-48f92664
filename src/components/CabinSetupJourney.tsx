import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Home, MessageSquare, Sparkles, Users, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CABIN_SETUP_STEPS } from "@/lib/cabin-setup-steps";
import { CabinDetailsExample } from "@/components/CabinDetailsExample";
import { cn } from "@/lib/utils";

interface CabinSetupJourneyProps {
  cabinName?: string;
  onShowGuide: () => void;
  financialSettings?: React.ReactNode;
  guestSettings?: React.ReactNode;
}

export const CabinSetupJourney = ({ cabinName, onShowGuide, financialSettings, guestSettings }: CabinSetupJourneyProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedStep = Number(searchParams.get("topic") ?? "1");
  const activeStep = Number.isInteger(requestedStep) && requestedStep >= 1 && requestedStep <= CABIN_SETUP_STEPS.length ? requestedStep - 1 : 0;
  const setActiveStep = (index: number) => setSearchParams((previous) => {
    const next = new URLSearchParams(previous);
    next.set("topic", String(index + 1));
    return next;
  });
  const step = CABIN_SETUP_STEPS[activeStep];

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" asChild><Link to="/home"><Home className="mr-2 h-4 w-4" />Home</Link></Button>
          <Button variant="outline" onClick={onShowGuide}><Sparkles className="mr-2 h-4 w-4" />Preview CB Guide</Button>
        </div>

        <header className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">CB's setup companion</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Let's get your cabin ready</h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            {cabinName ? `Set up ${cabinName} at your own pace.` : "Start with the basics, then make it your own."} I'll explain each topic before you open its settings. You don't need to tackle everything at once.
          </p>
        </header>

        <nav aria-label="Cabin setup topics" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CABIN_SETUP_STEPS.map((topic, index) => (
            <button key={topic.title} type="button" aria-current={index === activeStep ? "step" : undefined}
              onClick={() => setActiveStep(index)}
              className={cn("flex min-h-16 items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", index === activeStep ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:bg-muted")}>
              <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", index === activeStep ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>{index + 1}</span>
              {topic.shortTitle}
            </button>
          ))}
        </nav>

        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
          <Card className="border-primary/20 shadow-sm">
            <CardHeader>
              <p className="text-sm font-medium text-primary">Topic {activeStep + 1} of {CABIN_SETUP_STEPS.length}</p>
              <CardTitle className="text-2xl" aria-live="polite">{step.title}</CardTitle>
              <CardDescription className="text-base">{step.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h2 className="mb-3 font-semibold">What to decide before you start</h2>
                <ul className="space-y-3">
                  {step.prepare.map((item) => <li key={item} className="flex items-start gap-3 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{item}</li>)}
                </ul>
              </div>
              <div className="rounded-lg bg-muted/60 p-4 text-sm leading-relaxed">{step.explanation}</div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button asChild className="w-full sm:w-auto"><Link to={step.route}>{step.action}<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                {activeStep === 0 && <CabinDetailsExample />}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">Save your choices on the settings page. Use Back to Setup to return here. Changing topics below only changes this guide—it doesn't save or mark anything complete.</p>
              <div className="flex items-center justify-between gap-3 border-t pt-4">
                <Button variant="ghost" disabled={activeStep === 0} onClick={() => setActiveStep(activeStep - 1)}><ChevronLeft className="mr-1 h-4 w-4" />Previous topic</Button>
                {activeStep < CABIN_SETUP_STEPS.length - 1 ? (
                  <Button variant="outline" onClick={() => setActiveStep(activeStep + 1)}>Next topic<ChevronRight className="ml-1 h-4 w-4" /></Button>
                ) : <Button variant="outline" asChild><Link to="/calendar">View Calendar<ArrowRight className="ml-1 h-4 w-4" /></Link></Button>}
              </div>
            </CardContent>
          </Card>
          <aside className="space-y-4" aria-label="CB's advice">
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-lg"><MessageSquare className="h-5 w-5 text-primary" />A tip from CB</CardTitle></CardHeader>
              <CardContent><p className="text-sm leading-relaxed" aria-live="polite">{step.tip}</p></CardContent>
            </Card>
            <p className="px-1 text-sm leading-relaxed text-muted-foreground">These are suggested topics, not locked steps. You can jump to any topic or come back through Cabin Account Setup in the menu.</p>
          </aside>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-xl">Make it yours before inviting families</CardTitle><CardDescription>When your basic settings are saved, review these at your own pace.</CardDescription></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border p-4 space-y-2"><h2 className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-primary" />Your family group</h2><p className="text-sm text-muted-foreground">Add your own members and check their contact information before sending invitations.</p><Button variant="link" asChild className="h-auto p-0"><Link to="/family-group-setup">Open Family Group Setup<ArrowRight className="ml-1 h-4 w-4" /></Link></Button></div>
            <div className="rounded-lg border p-4 space-y-2"><h2 className="font-semibold">Cabin instructions</h2><p className="text-sm text-muted-foreground">Review any starter rules and checklists. Replace general instructions with the details families need at your cabin.</p><div className="flex flex-wrap gap-x-4 gap-y-2"><Link to="/cabin-rules" className="text-sm font-medium text-primary underline underline-offset-4">Review Cabin Rules</Link><Link to="/checklist-creator" className="text-sm font-medium text-primary underline underline-offset-4">Review Checklists</Link></div></div>
          </CardContent>
        </Card>

        {guestSettings && <details className="rounded-xl border bg-card p-5"><summary className="cursor-pointer font-medium">Guest Access — supervisor preview</summary><div className="mt-4">{guestSettings}</div></details>}
        {financialSettings && <details className="rounded-xl border bg-card p-5"><summary className="cursor-pointer font-medium"><Shield className="mr-2 inline h-4 w-4 text-primary" />Advanced: Financial Access Settings</summary><div className="mt-4"><p className="mb-4 text-sm text-muted-foreground">Choose who can see the financial dashboard and expense information.</p>{financialSettings}</div></details>}
      </div>
    </div>
  );
};