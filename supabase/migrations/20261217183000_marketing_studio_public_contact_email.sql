-- Canonical public contact email for Design studio document footers (singleton row).

update public.platform_marketing_studio_settings
set
  document_contact = coalesce(document_contact, '{}'::jsonb) || jsonb_build_object('email', 'ilmofahm@gmail.com')
where
  id = 1;