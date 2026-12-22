BEGIN;
CREATE OR REPLACE FUNCTION public.can_manage_guest_links(org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (public.is_supervisor() OR EXISTS (
    SELECT 1 FROM public.user_organizations u JOIN public.organizations o ON o.id = u.organization_id
    WHERE u.user_id = auth.uid() AND u.organization_id = org_id
      AND (u.role IN ('admin', 'owner') OR lower(o.admin_email) = lower(auth.jwt()->>'email'))));
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_guest_links(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_guest_links(uuid) TO authenticated;
-- Stored hashes cannot be used as guest links, even by someone reading an organization row.
UPDATE public.organizations SET guest_access_token = 'sha256:' || encode(sha256(convert_to(guest_access_token, 'UTF8')), 'hex')
WHERE guest_access_token IS NOT NULL AND guest_access_token NOT LIKE 'sha256:%';

CREATE OR REPLACE FUNCTION public.generate_guest_access_token(org_id uuid, expires_hours integer DEFAULT 168)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE link_token text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_manage_guest_links(org_id) THEN
    RAISE EXCEPTION 'Only this cabin administrator can create guest links';
  END IF;
  IF expires_hours IS NULL OR expires_hours < 1 OR expires_hours > 8760 THEN
    RAISE EXCEPTION 'Expiry must be between 1 and 8760 hours';
  END IF;
  link_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  UPDATE public.organizations SET
    guest_access_token = 'sha256:' || encode(sha256(convert_to(link_token, 'UTF8')), 'hex'),
    guest_token_expires_at = now() + make_interval(hours => expires_hours),
    access_type = 'public_readonly', updated_at = now() WHERE id = org_id;
  RETURN link_token;
END $$;

CREATE OR REPLACE FUNCTION public.revoke_guest_access(org_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_manage_guest_links(org_id) THEN
    RAISE EXCEPTION 'Only this cabin administrator can revoke guest links';
  END IF;
  UPDATE public.organizations SET guest_access_token = NULL, guest_token_expires_at = NULL,
    access_type = 'private', updated_at = now() WHERE id = org_id;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.validate_guest_access(org_id uuid, token text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = org_id
    AND o.access_type IN ('public_readonly', 'demo')
    AND token IS NOT NULL AND length(token) BETWEEN 1 AND 256
    AND o.guest_token_expires_at > now()
    AND o.guest_access_token = 'sha256:' || encode(sha256(convert_to(token, 'UTF8')), 'hex'));
$$;

CREATE OR REPLACE FUNCTION public.get_admin_guest_link_settings(org_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_manage_guest_links(org_id) THEN
    RAISE EXCEPTION 'Only this cabin administrator can view guest link settings';
  END IF;
  RETURN (SELECT jsonb_build_object('expires_at', guest_token_expires_at,
    'active', access_type IN ('public_readonly', 'demo') AND guest_access_token IS NOT NULL AND guest_token_expires_at > now())
    FROM public.organizations WHERE id = org_id);
END $$;

CREATE OR REPLACE FUNCTION public.get_guest_cabin_preview(org_id uuid, token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.validate_guest_access(org_id, token) THEN RETURN NULL; END IF;
  RETURN (SELECT jsonb_build_object('id', o.id, 'name', o.name,
    'features', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', f.id, 'title', f.title, 'description', f.description) ORDER BY f.sort_order)
      FROM public.features f WHERE f.organization_id = o.id AND f.is_active), '[]'::jsonb))
    FROM public.organizations o WHERE o.id = org_id);
END $$;

-- Remove tokenless guest reads; all guest data now comes from the token-checked preview.
DROP POLICY IF EXISTS "Guest users can view safe organization info" ON public.organizations;
DROP POLICY IF EXISTS "Guest users can view public features" ON public.features;
REVOKE EXECUTE ON FUNCTION public.get_safe_guest_organization_info(uuid), public.get_safe_guest_family_groups(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_guest_access_token(uuid, integer), public.revoke_guest_access(uuid), public.get_admin_guest_link_settings(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_guest_access_token(uuid, integer), public.revoke_guest_access(uuid), public.get_admin_guest_link_settings(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.validate_guest_access(uuid, text), public.get_guest_cabin_preview(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_guest_access(uuid, text), public.get_guest_cabin_preview(uuid, text) TO anon, authenticated;

UPDATE public.default_features SET is_active = true,
  description = 'Cabin administrators can share an expiring, read-only cabin overview with guests and revoke the link at any time. Guests cannot book stays or view member contacts or finances.',
  updated_at = now() WHERE feature_key = 'guest_access';
COMMIT;
