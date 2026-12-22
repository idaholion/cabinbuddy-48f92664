import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DefaultFeatureShowcase } from "@/components/DefaultFeatureShowcase";
import { StartNewCabinDialog } from "@/components/StartNewCabinDialog";
import { CBOnboardingGuide } from "@/components/CBOnboardingGuide";

const PublicFeatures = () => {
  const [startOpen, setStartOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Button variant="ghost" asChild className="-ml-3">
            <Link to="/"><ArrowLeft className="mr-2 h-4 w-4" />Back to Welcome</Link>
          </Button>
          <Button variant="outline" onClick={() => setShowGuide(true)}>
            <Sparkles className="mr-2 h-4 w-4" />Preview CB Guide
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="mx-auto mb-12 max-w-3xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">CabinBuddy for your family</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">One shared cabin. One clear place to manage it.</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Once your family organization is set up, CabinBuddy brings reservations, expenses, cabin information, and family coordination together. Explore what you can use season after season.
          </p>
        </section>

        <DefaultFeatureShowcase />

        <section className="mt-14 rounded-2xl border bg-card px-6 py-8 text-center shadow-sm sm:px-10">
          <h2 className="text-2xl font-bold">Make CabinBuddy fit your cabin</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Start with the guided setup, choose your cabin's reservation and billing approach, then add your family members and instructions.
          </p>
          <Button size="lg" className="mt-6" onClick={() => setStartOpen(true)}>
            Start a New Cabin<ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </section>
      </main>

      <StartNewCabinDialog open={startOpen} onOpenChange={setStartOpen} />
      {showGuide && (
        <CBOnboardingGuide
          onComplete={() => setShowGuide(false)}
          onSkip={() => setShowGuide(false)}
          completionLabel="Finish Preview"
        />
      )}
    </div>
  );
};

export default PublicFeatures;
