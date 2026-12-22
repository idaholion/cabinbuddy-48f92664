import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface GuestAccessContextType {
  isGuestMode: boolean;
  guestOrganization: any | null;
  isValidating: boolean;
  validateGuestAccess: (orgId: string, token: string) => Promise<boolean>;
  exitGuestMode: () => void;
}

const GuestAccessContext = createContext<GuestAccessContextType | undefined>(undefined);

export const useGuestAccess = () => {
  const context = useContext(GuestAccessContext);
  if (context === undefined) {
    throw new Error('useGuestAccess must be used within a GuestAccessProvider');
  }
  return context;
};

interface GuestAccessProviderProps {
  children: ReactNode;
}

export const GuestAccessProvider = ({ children }: GuestAccessProviderProps) => {
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [guestOrganization, setGuestOrganization] = useState<any | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  
  // Safely handle router hooks
  let location: any = null;
  let navigate: any = null;
  
  try {
    location = useLocation();
    navigate = useNavigate();
  } catch (error) {
    // Router hooks not available, which is fine for guest access
    console.warn('Router hooks not available in GuestAccessProvider');
  }

  const validateGuestAccess = async (orgId: string, token: string): Promise<boolean> => {
    setIsValidating(true);
    try {
      setIsGuestMode(false);
      setGuestOrganization(null);
      const { data, error } = await (supabase as any).rpc('get_guest_cabin_preview', { org_id: orgId, token });
      if (error || !data) return false;
      setGuestOrganization(data);
      setIsGuestMode(true);
      return true;
    } catch (error) {
      console.error('Guest access validation failed:', error);
      toast.error('Failed to validate guest access');
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  const exitGuestMode = () => {
    setIsGuestMode(false);
    setGuestOrganization(null);
    if (navigate) {
      navigate('/');
    } else {
      window.location.href = '/';
    }
    toast.info('Exited preview mode');
  };

  const value = {
    isGuestMode,
    guestOrganization,
    isValidating,
    validateGuestAccess,
    exitGuestMode,
  };

  return (
    <GuestAccessContext.Provider value={value}>
      {children}
    </GuestAccessContext.Provider>
  );
};