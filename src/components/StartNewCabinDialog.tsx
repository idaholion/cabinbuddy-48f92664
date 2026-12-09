import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RequestAccessCodeDialog } from "@/components/RequestAccessCodeDialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const StartNewCabinDialog = ({ open, onOpenChange }: Props) => {
  const navigate = useNavigate();
  const [requestOpen, setRequestOpen] = useState(false);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Start a New Cabin</DialogTitle>
            <DialogDescription>
              Starting a new cabin requires an access code. Do you already have one?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Button onClick={() => {
              onOpenChange(false);
              navigate("/signup?mode=start");
            }}>
              <KeyRound className="mr-2 h-4 w-4" />
              I Have a Code
            </Button>
            <Button variant="outline" onClick={() => {
              onOpenChange(false);
              setRequestOpen(true);
            }}>
              <Mail className="mr-2 h-4 w-4" />
              Request an Access Code
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <RequestAccessCodeDialog open={requestOpen} onOpenChange={setRequestOpen} />
    </>
  );
};