create table couriers(id uuid primary key references profiles, nome text not null check(length(nome)>2), telefone text not null, cpf text not null check(cpf ~ '^\d{11}$'),
 veiculo text not null, doc_path text not null, aprovado boolean not null default false, online boolean not null default false);
alter table orders add entregador_id uuid references couriers;
alter table stores add endereco text;
grant insert(endereco), update(endereco) on stores to authenticated;
alter table couriers enable row level security; revoke all on couriers from anon,authenticated;
grant select, insert(id,nome,telefone,cpf,veiculo,doc_path), update(online) on couriers to authenticated;
create policy e1 on couriers for select using(id=auth.uid());
create policy e2 on couriers for insert with check(id=auth.uid() and ativo());
create policy e3 on couriers for update using(id=auth.uid() and ativo());
create policy o2 on orders for select using(entregador_id=auth.uid() and ativo());
create function admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and papel='admin' and not bloqueado) $$;
create function liberado() returns boolean language sql stable security definer set search_path=public as
$$ select ativo() and exists(select 1 from couriers where id=auth.uid() and aprovado) $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('documentos','documentos',false,5242880,array['image/jpeg','image/png','application/pdf']);
create policy doc_envio on storage.objects for insert to authenticated with check(bucket_id='documentos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy doc_ver on storage.objects for select to authenticated using(bucket_id='documentos' and public.admin());

create function entregas_disponiveis() returns table(id bigint, loja text, retirada text, taxa int) language sql security definer set search_path=public as
$$ select o.id,s.nome,coalesce(s.endereco,s.cidade),o.taxa_centavos from orders o join stores s on s.id=o.store_id
 where o.entregador_id is null and o.status in('aceito','preparando') and liberado() and exists(select 1 from couriers c where c.id=auth.uid() and c.online) $$;
create function aceitar_entrega(pedido bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 update orders set entregador_id=auth.uid() where id=pedido and entregador_id is null and status in('aceito','preparando') and liberado();
 if not found then raise exception 'Entrega não está mais disponível'; end if;
end $$;
create or replace function mudar_status(pedido bigint, novo text) returns void language plpgsql security definer set search_path=public as $$
begin
 update orders o set status=novo where o.id=pedido and ativo() and (
  (novo='cancelado' and o.status='novo' and o.cliente_id=auth.uid()) or
  (o.entregador_id=auth.uid() and liberado() and (o.status,novo) in (('preparando','saiu'),('saiu','entregue'))) or
  (exists(select 1 from stores s where s.id=o.store_id and s.owner_id=auth.uid()) and
   ((o.status,novo) in (('novo','aceito'),('novo','recusado'),('aceito','preparando'))
    or (o.entregador_id is null and (o.status,novo) in (('preparando','saiu'),('saiu','entregue'))))));
 if not found then raise exception 'Mudança não permitida'; end if;
end $$;

create function admin_painel() returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if not admin() then raise exception 'Acesso negado'; end if;
 return jsonb_build_object(
 'numeros',jsonb_build_object('Usuários',(select count(*) from profiles),'Lojas',(select count(*) from stores),'Entregadores',(select count(*) from couriers),
  'Pedidos',(select count(*) from orders),'Em andamento',(select count(*) from orders where status in('novo','aceito','preparando','saiu')),
  'Faturamento entregue (R$)',(select coalesce(sum(total_centavos),0)/100.0 from orders where status='entregue')),
 'loja',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'nome',nome,'ok',aprovado)),'[]') from stores),
 'entregador',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'nome',nome||' · CPF '||cpf||' · '||veiculo,'ok',aprovado,'doc',doc_path)),'[]') from couriers),
 'usuario',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'nome',u.email,'ok',not p.bloqueado)),'[]') from profiles p join auth.users u on u.id=p.id where p.papel<>'admin'));
end $$;
create function admin_definir(tipo text, alvo uuid, valor boolean) returns void language plpgsql security definer set search_path=public as $$
begin
 if not admin() then raise exception 'Acesso negado'; end if;
 if tipo='loja' then update stores set aprovado=valor where id=alvo;
 elsif tipo='entregador' then update couriers set aprovado=valor where id=alvo;
 elsif tipo='usuario' then update profiles set bloqueado=not valor where id=alvo and papel<>'admin';
  if not valor then update stores set aprovado=false where owner_id=alvo; end if;
 end if;
end $$;
revoke execute on function entregas_disponiveis, aceitar_entrega, admin_painel, admin_definir from public, anon;
grant execute on function entregas_disponiveis, aceitar_entrega, admin_painel, admin_definir to authenticated;
