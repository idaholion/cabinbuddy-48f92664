-- Adds an optional text-message phone number to each supervisor record.
-- Access-code request alerts are texted to every active supervisor with a phone.
ALTER TABLE public.supervisors ADD COLUMN IF NOT EXISTS phone text;
