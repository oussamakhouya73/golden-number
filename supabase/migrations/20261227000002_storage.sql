-- Public bucket for post images. Only the administrator can add or remove files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy post_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and (select private.is_admin()));
create policy post_images_update on storage.objects for update to authenticated
  using (bucket_id = 'post-images' and (select private.is_admin()));
create policy post_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and (select private.is_admin()));
create policy post_images_select on storage.objects for select to authenticated
  using (bucket_id = 'post-images' and (select private.is_admin()));
