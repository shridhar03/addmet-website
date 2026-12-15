-- =====================================================================
-- Storage buckets
--   public-assets         : product images, gallery, certificates, datasheets (public read)
--   enquiry-attachments   : customer uploads (private; admin read only)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-assets', 'public-assets', true, 10485760,
    array['image/jpeg','image/png','image/webp','image/avif','application/pdf']),
  ('enquiry-attachments', 'enquiry-attachments', false, 10485760,
    array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

create policy "public assets readable" on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-assets');

create policy "admin writes public assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-assets' and public.is_admin());
create policy "admin updates public assets" on storage.objects for update to authenticated
  using (bucket_id = 'public-assets' and public.is_admin());
create policy "admin deletes public assets" on storage.objects for delete to authenticated
  using (bucket_id = 'public-assets' and public.is_admin());

-- Attachments are uploaded by the server (service role) and only the admin can read them.
create policy "admin reads attachments" on storage.objects for select to authenticated
  using (bucket_id = 'enquiry-attachments' and public.is_admin());
create policy "admin deletes attachments" on storage.objects for delete to authenticated
  using (bucket_id = 'enquiry-attachments' and public.is_admin());
