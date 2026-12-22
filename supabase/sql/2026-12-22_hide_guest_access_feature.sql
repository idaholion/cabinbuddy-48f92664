-- Hide the "Guest Access" card from the public feature list.
--
-- CabinBuddy has guest-link plumbing (a /guest page, secure access tokens, and
-- supervisor-only settings), but no cabin admin screen offers it today, so the
-- public capability list should not advertise it. The row stays in place; set
-- is_active back to true to show it again.

UPDATE public.default_features
SET is_active = false,
    updated_at = now()
WHERE feature_key = 'guest_access';

-- Check the result:
SELECT feature_key, title, category, is_active
FROM public.default_features
WHERE feature_key = 'guest_access';
