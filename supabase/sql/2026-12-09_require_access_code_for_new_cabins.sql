-- Require an access code (or supervisor status) to create a cabin organization.
-- Does not change any existing organization, member, reservation or access code.

-- 1. Signed-in users may no longer insert organizations directly.
--    Supervisors keep full access through "Authenticated supervisors can manage all organizations".
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON public.organizations;

-- 2. Replace the creation function with one that checks and consumes the access code.
DROP FUNCTION IF EXISTS public.create_organization_with_user_link(text, text, text, text, text, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.create_organization_with_user_link(
  p_name text, p_code text,
  p_admin_name text DEFAULT NULL, p_admin_email text DEFAULT NULL, p_admin_phone text DEFAULT NULL,
  p_treasurer_name text DEFAULT NULL, p_treasurer_email text DEFAULT NULL, p_treasurer_phone text DEFAULT NULL,
  p_calendar_keeper_name text DEFAULT NULL, p_calendar_keeper_email text DEFAULT NULL, p_calendar_keeper_phone text DEFAULT NULL,
  p_access_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
  new_org public.organizations%ROWTYPE;
  code_rows integer;
BEGIN
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'User not authenticated');
  END IF;
  IF p_name IS NULL OR btrim(p_name) = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Organization name is required');
  END IF;
  IF p_code IS NULL OR btrim(p_code) = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Organization code is required');
  END IF;
  IF EXISTS (SELECT 1 FROM organizations WHERE code = p_code) THEN
    RETURN jsonb_build_object('success', false, 'error', 'An organization with this code already exists. Please choose a different code.');
  END IF;

  IF NOT public.is_supervisor() THEN
    IF p_access_code IS NULL OR btrim(p_access_code) = '' THEN
      RETURN jsonb_build_object('success', false, 'error', 'An access code is required to start a new cabin.', 'error_code', 'ACCESS_CODE_REQUIRED');
    END IF;
    UPDATE trial_access_codes
       SET used_at = now(), used_by_user_id = current_user_id, updated_at = now()
     WHERE code = upper(btrim(p_access_code))
       AND is_active = true AND used_at IS NULL
       AND (expires_at IS NULL OR expires_at > now());
    GET DIAGNOSTICS code_rows = ROW_COUNT;
    IF code_rows = 0 THEN
      RETURN jsonb_build_object('success', false, 'error', 'That access code is invalid, expired or already used.', 'error_code', 'ACCESS_CODE_INVALID');
    END IF;
  END IF;

  INSERT INTO organizations (name, code, admin_name, admin_email, admin_phone, treasurer_name, treasurer_email, treasurer_phone, calendar_keeper_name, calendar_keeper_email, calendar_keeper_phone)
  VALUES (p_name, p_code, p_admin_name, p_admin_email, p_admin_phone, p_treasurer_name, p_treasurer_email, p_treasurer_phone, p_calendar_keeper_name, p_calendar_keeper_email, p_calendar_keeper_phone)
  RETURNING * INTO new_org;

  INSERT INTO user_organizations (user_id, organization_id, role, is_primary)
  VALUES (current_user_id, new_org.id, 'admin', true);

  PERFORM public.seed_organization_content_from_template(new_org.id);

  RETURN jsonb_build_object(
    'success', true,
    'organization_id', new_org.id,
    'organization_name', new_org.name,
    'organization_code', new_org.code,
    'organization', to_jsonb(new_org),
    'message', 'Organization created successfully'
  );
END;
$function$;
-- (No EXCEPTION block: any failure rolls back the whole thing, including the access-code use.)

REVOKE EXECUTE ON FUNCTION public.create_organization_with_user_link(text, text, text, text, text, text, text, text, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_organization_with_user_link(text, text, text, text, text, text, text, text, text, text, text, text) TO authenticated;
