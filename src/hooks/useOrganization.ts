import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { apiCache, cacheKeys } from '@/lib/cache';
import { onOrganizationSwitched } from '@/lib/org-events';

import { useSecurityMonitoring } from '@/hooks/useSecurityMonitoring';
import { secureSelect, secureInsert, secureUpdate, assertOrganizationOwnership, createOrganizationContext } from '@/lib/secure-queries';

interface OrganizationData {
  name: string;
  code: string;
  admin_name?: string;
  admin_email?: string;
  admin_phone?: string;
  treasurer_name?: string;
  treasurer_email?: string;
  treasurer_phone?: string;
  calendar_keeper_name?: string;
  calendar_keeper_email?: string;
  calendar_keeper_phone?: string;
}

export const useOrganization = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { logSecurityEvent } = useSecurityMonitoring();
  const [loading, setLoading] = useState(false);
  const [organization, setOrganization] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Check if user just signed up (same logic as security monitoring)
  const isRecentSignup = useCallback(() => {
    const signupFlag = localStorage.getItem('recent-signup');
    if (signupFlag) {
      const signupTime = parseInt(signupFlag);
      const now = Date.now();
      return (now - signupTime) < 30000; // 30 second grace period
    }
    return false;
  }, []);

  const fetchUserOrganization = useCallback(async () => {
    if (!user) {
      setError("User not authenticated");
      return;
    }

    // Check cache first - but validate it belongs to current user
    const cacheKey = cacheKeys.primaryOrganization(user.id);
    const cachedOrg = apiCache.get<any>(cacheKey);
    if (cachedOrg && typeof cachedOrg === 'object' && cachedOrg._cached_user_id === user.id) {
      setOrganization(cachedOrg);
      setError(null);
      return;
    } else if (cachedOrg && typeof cachedOrg === 'object' && cachedOrg._cached_user_id !== user.id) {
      // Cache is for different user - clear it
      apiCache.invalidate(cacheKey);
    }

    setLoading(true);
    setError(null);
    try {
      // Use the new multi-organization system - get primary organization
      const { data: primaryOrgId, error: primaryError } = await supabase
        .rpc('get_user_primary_organization_id');

      if (primaryError) {
        console.error('Error fetching primary organization:', primaryError);
        setError("Failed to fetch organization access");
        logSecurityEvent({
          type: 'permission_error',
          message: 'Failed to fetch primary organization ID',
          details: { error: primaryError.message }
        });
        return;
      }

      if (!primaryOrgId) {
        // Don't show security errors for new users during signup grace period
        if (isRecentSignup()) {
          console.log('🔐 No primary organization found, but user recently signed up - this is normal');
          setError("No organization access found");
          return;
        }
        
        setError("No organization access found");
        logSecurityEvent({
          type: 'organization_mismatch',
          message: 'User has no primary organization',
          details: { userId: user.id }
        });
        return;
      }

      // Check if organization details are cached with user validation
      const orgCacheKey = cacheKeys.organization(primaryOrgId);
      const cachedOrgDetails = apiCache.get<any>(orgCacheKey);
      if (cachedOrgDetails && typeof cachedOrgDetails === 'object' && cachedOrgDetails._cached_user_id === user.id) {
        setOrganization(cachedOrgDetails);
        // Cache as primary organization with user ID
        const orgWithUserId = { ...cachedOrgDetails, _cached_user_id: user.id };
        apiCache.set(cacheKeys.primaryOrganization(user.id), orgWithUserId);
        setError(null);
        return;
      } else if (cachedOrgDetails && typeof cachedOrgDetails === 'object' && cachedOrgDetails._cached_user_id !== user.id) {
        // Cache is for different user - clear it
        apiCache.invalidate(orgCacheKey);
      }

      // Fetch the organization details
      // Note: We use direct query here because we already validated access via user_organizations
      // and this is fetching the org details, not org-specific data
      const { data: org, error: orgError } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', primaryOrgId)
        .single();

      if (orgError) {
        if (orgError.code === 'PGRST116') {
          setError("Organization not found");
          logSecurityEvent({
            type: 'organization_mismatch',
            message: 'Organization exists in user_organizations but not in organizations table',
            details: { organizationId: primaryOrgId, error: orgError.message }
          });
        } else {
          console.error('Error fetching organization:', orgError);
          setError("Failed to load organization details");
          logSecurityEvent({
            type: 'permission_error',
            message: 'Failed to fetch organization details',
            details: { organizationId: primaryOrgId, error: orgError.message }
          });
        }
      } else if (org) {
        setOrganization(org);
        setError(null);
        // Cache both the organization and as primary with user ID validation
        const orgWithUserId = { ...org, _cached_user_id: user.id };
        apiCache.set(cacheKeys.organization(primaryOrgId), orgWithUserId);
        apiCache.set(cacheKeys.primaryOrganization(user.id), orgWithUserId);
      }
    } catch (error) {
      console.error('Error in fetchUserOrganization:', error);
      setError("Unexpected error occurred");
      logSecurityEvent({
        type: 'permission_error',
        message: 'Unexpected error in fetchUserOrganization',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    } finally {
      setLoading(false);
    }
  }, [user, logSecurityEvent, isRecentSignup]);

  const createOrganization = async (orgData: OrganizationData, accessCode?: string) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to create an organization.",
        variant: "destructive",
      });
      return null;
    }

    setLoading(true);
    try {
      // Cabins are created only through the database function, which requires a valid
      // access code (or supervisor status) and adds the creator as admin in one step.
      const { data: rpcData, error: rpcError } = await supabase.rpc('create_organization_with_user_link' as any, {
        p_name: orgData.name,
        p_code: (orgData.code || '').toUpperCase(),
        p_admin_name: orgData.admin_name || null,
        p_admin_email: orgData.admin_email || null,
        p_admin_phone: orgData.admin_phone || null,
        p_treasurer_name: orgData.treasurer_name || null,
        p_treasurer_email: orgData.treasurer_email || null,
        p_treasurer_phone: orgData.treasurer_phone || null,
        p_calendar_keeper_name: orgData.calendar_keeper_name || null,
        p_calendar_keeper_email: orgData.calendar_keeper_email || null,
        p_calendar_keeper_phone: orgData.calendar_keeper_phone || null,
        p_access_code: accessCode?.trim().toUpperCase() || null,
      } as any);
      const result = rpcData as any;

      if (rpcError || !result?.success) {
        console.error('Error creating organization:', rpcError || result?.error);
        toast({
          title: "Could not start the cabin",
          description: result?.error || "Failed to create organization. Please try again.",
          variant: "destructive",
        });
        return null;
      }

      const newOrg = result.organization;

      setOrganization(newOrg);
      
      // Invalidate relevant caches and set new ones with user ID
      apiCache.invalidateByPrefix(`user_organizations_${user.id}`);
      apiCache.invalidate(cacheKeys.primaryOrganization(user.id));
      const orgWithUserId = { ...newOrg, _cached_user_id: user.id };
      apiCache.set(cacheKeys.organization(newOrg.id), orgWithUserId);
      
      toast({
        title: "Success",
        description: "Organization created successfully!",
      });

      return newOrg;
    } catch (error) {
      console.error('Error in createOrganization:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateOrganization = async (updates: Partial<OrganizationData>) => {
    if (!user || !organization) {
      toast({
        title: "Error",
        description: "No organization to update.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const orgContext = createOrganizationContext(organization.id);
      const { data: updatedOrg, error } = await secureUpdate(
        'organizations',
        updates,
        orgContext
      )
        .eq('id', organization.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating organization:', error);
        toast({
          title: "Error",
          description: "Failed to update organization. Please try again.",
          variant: "destructive",
        });
        return;
      }

      setOrganization(updatedOrg);
      
      // Update cache with user ID validation
      const orgWithUserId = { ...updatedOrg, _cached_user_id: user.id };
      apiCache.set(cacheKeys.organization(organization.id), orgWithUserId);
      apiCache.set(cacheKeys.primaryOrganization(user.id), orgWithUserId);
      
      toast({
        title: "Success",
        description: "Organization updated successfully!",
      });
    } catch (error) {
      console.error('Error in updateOrganization:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserOrganization();
    } else {
      // Clear state and cache when user logs out or changes
      setOrganization(null);
      setError(null);
      apiCache.clear(); // Clear all cache on user change
    }
  }, [user, fetchUserOrganization]);

  // Refetch the primary organization whenever the app switches organizations
  useEffect(() => {
    return onOrganizationSwitched(() => {
      if (!user) return;
      apiCache.invalidate(cacheKeys.primaryOrganization(user.id));
      fetchUserOrganization();
    });
  }, [user, fetchUserOrganization]);



  return {
    organization,
    loading,
    error,
    createOrganization,
    updateOrganization,
    refetchOrganization: fetchUserOrganization,
  };
};