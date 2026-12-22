import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Home, Users, DollarSign, Calendar, MessageSquare, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { CABIN_SETUP_STEPS } from "@/lib/cabin-setup-steps";

interface CBOnboardingGuideProps {
  onComplete: () => void;
  onSkip: () => void;
  completionLabel?: string;
}

const STEPS = [
  {
    icon: Home,
    title: "Hi! I'm CB, your CabinBuddy guide",
    description: "We'll take your cabin setup one topic at a time. I'll explain the choices before you open each settings page. You can pause and return whenever you're ready.",
    bullets: ["Start with cabin details and key people", "Choose use fees and a booking method", "Review reminders and cabin instructions"],
  },
  ...CABIN_SETUP_STEPS.map((step, index) => ({
    icon: [Users, DollarSign, Calendar, MessageSquare][index],
    title: `Topic ${index + 1}: ${step.title}`,
    description: step.description,
    bullets: [...step.prepare],
  })),
  {
    icon: Sparkles,
    title: "Start small. Make it your own.",
    description: "The setup home has a focused guide for each topic. Save your choices on the settings pages, then review your family group, rules, and checklists before inviting members.",
    bullets: ["Browsing this tour doesn't save settings or send messages", "You're free to revisit any topic", "Existing reservations and selection turns stay unchanged"],
  },
];

export const CBOnboardingGuide = ({ onComplete, onSkip, completionLabel = "Open Setup Guide" }: CBOnboardingGuideProps) => {
  const returnFocusTo = useRef(document.activeElement);
  const [currentStep, setCurrentStep] = useState(0);
  const step = STEPS[currentStep];
  const StepIcon = step.icon;
  const isLastStep = currentStep === STEPS.length - 1;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onSkip(); }}>
      <DialogContent
        className="max-h-[90dvh] w-[calc(100%_-_2rem)] overflow-y-auto rounded-xl sm:max-w-lg"
        onEscapeKeyDown={(event) => { event.preventDefault(); onSkip(); }}
        onKeyDownCapture={(event) => {
          if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onSkip(); }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocusTo.current instanceof HTMLElement && returnFocusTo.current.isConnected) {
            returnFocusTo.current.focus();
          }
        }}
      >
        <div className="space-y-2 pt-3">
          <Progress value={((currentStep + 1) / STEPS.length) * 100} className="h-2" aria-label="CB tour progress" />
          <p className="text-center text-xs text-muted-foreground">Tour page {currentStep + 1} of {STEPS.length} · No settings changed</p>
        </div>
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10"><StepIcon className="h-8 w-8 text-primary" /></div>
          <DialogTitle className="text-2xl" aria-live="polite">{step.title}</DialogTitle>
          <DialogDescription className="text-base leading-relaxed">{step.description}</DialogDescription>
        </div>
        <ul className="space-y-3 rounded-lg bg-muted/60 p-4">
          {step.bullets.map((bullet) => <li key={bullet} className="flex items-start gap-3 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{bullet}</li>)}
        </ul>
        <div className="flex justify-center gap-2" aria-label="Tour pages">
          {STEPS.map((topic, index) => <button key={topic.title} type="button" onClick={() => setCurrentStep(index)} aria-label={`Go to tour page ${index + 1}`} aria-current={index === currentStep ? "step" : undefined} className="flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className={index === currentStep ? "h-2 w-6 rounded-full bg-primary" : "h-2 w-2 rounded-full bg-muted-foreground/40"} /></button>)}
        </div>
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" disabled={currentStep === 0} onClick={() => setCurrentStep(currentStep - 1)}><ChevronLeft className="mr-1 h-4 w-4" />Back</Button>
          <Button onClick={() => isLastStep ? onComplete() : setCurrentStep(currentStep + 1)}>{isLastStep ? completionLabel : currentStep === 0 ? "Let's Go!" : "Next"}{!isLastStep && <ChevronRight className="ml-1 h-4 w-4" />}</Button>
        </div>
        <Button variant="link" className="text-muted-foreground" onClick={onSkip}>Skip tour</Button>
      </DialogContent>
    </Dialog>
  );
};
