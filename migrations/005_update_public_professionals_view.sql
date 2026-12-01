-- Atualizar view public_professionals para incluir campos de multi-profissional
DROP VIEW IF EXISTS public_professionals;

CREATE VIEW public_professionals AS
SELECT 
  id,
  user_id,
  name,
  slug,
  bio,
  avatar_url,
  phone,
  address,
  created_at,
  updated_at,
  role,
  owner_user_id,
  display_name,
  is_active
FROM professionals
WHERE is_active = true;

-- Garantir acesso público à view
GRANT SELECT ON public_professionals TO anon, authenticated;
