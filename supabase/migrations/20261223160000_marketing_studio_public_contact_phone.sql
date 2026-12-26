-- Sync Design studio public contact phone with brand default (fictitious until production line is set).

update public.platform_marketing_studio_settings
set
  document_contact = coalesce(document_contact, '{}'::jsonb) || jsonb_build_object('phone', '+92 300 812 4567')
where
  id = 1;