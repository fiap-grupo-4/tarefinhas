-- Evidence photos: private bucket, folders named by family id. Uploads use signed URLs from the API.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy evidence_family_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = public.current_family_id()::text
    and (
      public.is_guardian()
      or (storage.foldername(name))[2] = public.current_child_id()::text
    )
  );
