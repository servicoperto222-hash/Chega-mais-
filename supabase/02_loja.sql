alter table stores add logo_url text check(logo_url like 'https://%'), add capa_url text check(capa_url like 'https://%'), add horarios jsonb not null default '{}';
create unique index uma_loja_por_dono on stores(owner_id);
alter table products add descricao text, add foto_url text check(foto_url like 'https://%'),
 add promo_centavos int, add constraint promo_valida check(promo_centavos>0 and promo_centavos<preco_centavos);
grant insert(logo_url,capa_url,horarios), update(logo_url,capa_url,horarios) on stores to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('fotos','fotos',true,2097152,array['image/jpeg','image/png','image/webp']);
create policy fotos_envio on storage.objects for insert to authenticated
 with check(bucket_id='fotos' and (storage.foldername(name))[1]=auth.uid()::text and public.ativo());
