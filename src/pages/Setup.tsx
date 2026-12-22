import { useOrganization } from "@/hooks/useOrganization";
import { useOrgAdmin } from "@/hooks/useOrgAdmin";
import { useCBOnboarding } from "@/hooks/useCBOnboarding";
import { OrganizationFinancialSettings } from "@/components/OrganizationFinancialSettings";
import { CBOnboardingGuide } from "@/components/CBOnboardingGuide";
import { CabinSetupJourney } from "@/components/CabinSetupJourney";

const Setup = () => {
  const { organization } = useOrganization();
  const { isAdmin } = useOrgAdmin();
  const { shouldShowGuide, completeGuide, skipGuide, resetGuide } = useCBOnboarding();

  return (
    <>
      {shouldShowGuide && <CBOnboardingGuide onComplete={completeGuide} onSkip={skipGuide} />}
      <CabinSetupJourney
        key={organization?.id ?? "new-cabin"}
        cabinName={organization?.name}
        onShowGuide={resetGuide}
        financialSettings={isAdmin ? <OrganizationFinancialSettings /> : undefined}
      />
    </>
  );
};

export default Setup;
