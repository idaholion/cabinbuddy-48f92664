import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const keyPeople = [
  { role: "Administrator", name: "Jordan Miller", phone: "(555) 010-2030", email: "jordan@example.com" },
  { role: "Treasurer", name: "Jordan Miller", phone: "(555) 010-2030", email: "jordan@example.com" },
  { role: "Calendar Keeper", name: "Casey Miller", phone: "(555) 010-2031", email: "casey@example.com" },
];

const familyGroups = [
  { name: "Miller Family", lead: "Jordan Miller" },
  { name: "Lee Family", lead: "Taylor Lee" },
  { name: "Gomez Family", lead: "Alex Gomez" },
];

export const CabinDetailsExample = () => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full sm:w-auto">
          <BookOpen className="mr-2 h-4 w-4" />
          See an example
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="pr-6">
          <DialogTitle className="text-2xl">Example Cabin Details</DialogTitle>
          <DialogDescription className="text-base">
            A made-up cabin shows what a completed page can look like. Nothing here is saved or connected to your cabin.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <section>
            <h3 className="font-semibold">Cabin names</h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border bg-muted/30 p-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Property Name</dt>
                <dd className="mt-1 font-medium">Pine Ridge Cabin</dd>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Family Organization Name</dt>
                <dd className="mt-1 font-medium">Miller Family Cabin Association</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3 className="font-semibold">Key people</h3>
            <p className="mt-1 text-sm text-muted-foreground">Jordan covers two roles in this example. One person can fill more than one role.</p>
            <div className="mt-3 space-y-3">
              {keyPeople.map((person) => (
                <div key={person.role} className="rounded-lg border p-3">
                  <h4 className="font-medium">{person.role}</h4>
                  <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
                    <div><dt className="text-muted-foreground">Name</dt><dd>{person.name}</dd></div>
                    <div><dt className="text-muted-foreground">Phone</dt><dd>{person.phone}</dd></div>
                    <div className="min-w-0"><dt className="text-muted-foreground">Email</dt><dd className="break-words">{person.email}</dd></div>
                  </dl>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Family groups</h3>
              <span className="text-sm text-muted-foreground">3 groups</span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {familyGroups.map((group) => (
                <div key={group.name} className="rounded-lg border bg-muted/30 p-3">
                  <h4 className="font-medium">{group.name}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">Group lead: {group.lead}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="rounded-lg bg-primary/5 p-3 text-sm leading-relaxed text-muted-foreground">
            Use this as a starting point, then enter your own cabin's details. Closing the example changes nothing.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
