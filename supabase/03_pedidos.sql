create table config(id int primary key default 1 check(id=1), taxa_centavos int not null check(taxa_centavos>=0));
insert into config values(1,400);
create table orders(id bigint generated always as identity primary key, cliente_id uuid not null references profiles, store_id uuid not null references stores,
 nome text not null, telefone text not null, endereco text not null, troco text, status text not null default 'novo'
 check(status in('novo','aceito','preparando','saiu','entregue','recusado','cancelado')),
 taxa_centavos int not null, total_centavos int not null default 0, criado_em timestamptz not null default now());
create table order_items(id bigint generated always as identity primary key, order_id bigint not null references orders on delete cascade,
 nome text not null, qtd int not null check(qtd between 1 and 50), preco_centavos int not null, obs text);
alter table config enable row level security; alter table orders enable row level security; alter table order_items enable row level security;
revoke all on config,orders,order_items from anon,authenticated;
grant select on config to anon,authenticated; grant select on orders,order_items to authenticated;
create policy cf on config for select using(true);
create policy o1 on orders for select using(cliente_id=auth.uid() or exists(select 1 from stores s where s.id=store_id and s.owner_id=auth.uid()));
create policy i1 on order_items for select using(exists(select 1 from orders o where o.id=order_id));

create function criar_pedido(loja uuid, itens jsonb, p_nome text, p_tel text, p_end text, p_troco text) returns bigint
language plpgsql security definer set search_path=public as $$
declare pid bigint; i jsonb; p products; taxa int; total int:=0; h jsonb;
 agora timestamp:=now() at time zone 'America/Sao_Paulo'; t time; d int;
begin
 if not ativo() then raise exception 'Entre na sua conta'; end if;
 if coalesce(length(trim(p_nome)),0)<3 or coalesce(length(trim(p_tel)),0)<10 or coalesce(length(trim(p_end)),0)<10 then raise exception 'Confira nome, telefone e endereço'; end if;
 select horarios into h from stores where id=loja and aprovado;
 t:=agora::time; d:=extract(dow from agora);
 if not coalesce(case when (h->d::text->>'abre')::time <= (h->d::text->>'fecha')::time
     then t>=(h->d::text->>'abre')::time and t<(h->d::text->>'fecha')::time
     else t>=(h->d::text->>'abre')::time end,false)
   and not coalesce((h->((d+6)%7)::text->>'fecha')::time < (h->((d+6)%7)::text->>'abre')::time and t<(h->((d+6)%7)::text->>'fecha')::time,false)
 then raise exception 'Loja fechada agora'; end if;
 if coalesce(jsonb_array_length(itens),0) not between 1 and 50 then raise exception 'Carrinho inválido'; end if;
 select taxa_centavos into taxa from config;
 insert into orders(cliente_id,store_id,nome,telefone,endereco,troco,taxa_centavos) values(auth.uid(),loja,p_nome,p_tel,p_end,p_troco,taxa) returning id into pid;
 for i in select * from jsonb_array_elements(itens) loop
  select * into p from products where id=(i->>'id')::uuid and store_id=loja and disponivel;
  if not found then raise exception 'Um produto ficou indisponível'; end if;
  insert into order_items(order_id,nome,qtd,preco_centavos,obs) values(pid,p.nome,(i->>'qtd')::int,coalesce(p.promo_centavos,p.preco_centavos),left(i->>'obs',200));
  total:=total+(i->>'qtd')::int*coalesce(p.promo_centavos,p.preco_centavos);
 end loop;
 update orders set total_centavos=total+taxa where id=pid;
 return pid;
end $$;

create function mudar_status(pedido bigint, novo text) returns void language plpgsql security definer set search_path=public as $$
begin
 update orders o set status=novo where o.id=pedido and ativo() and (
  (novo='cancelado' and o.status='novo' and o.cliente_id=auth.uid()) or
  (exists(select 1 from stores s where s.id=o.store_id and s.owner_id=auth.uid()) and
   (o.status,novo) in (('novo','aceito'),('novo','recusado'),('aceito','preparando'),('preparando','saiu'),('saiu','entregue'))));
 if not found then raise exception 'Mudança não permitida'; end if;
end $$;
revoke execute on function criar_pedido, mudar_status from public, anon;
grant execute on function criar_pedido, mudar_status to authenticated;
alter publication supabase_realtime add table orders;
