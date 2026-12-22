import { useGuestAccess } from '@/contexts/GuestAccessContext';

// The token-checked context snapshot is the only guest data source.
export const useGuestOrganization = () => {
  const { isGuestMode, guestOrganization, isValidating } = useGuestAccess();
  return {
    isGuestMode, guestOrganization,
    organizationData: guestOrganization ? { organization: guestOrganization, familyGroups: [], features: guestOrganization.features ?? [] } : null,
    loading: isValidating, error: null,
  };
};
