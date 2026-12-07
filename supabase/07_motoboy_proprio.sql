alter table stores add entrega_propria boolean not null default false;
grant insert(entrega_propria), update(entrega_propria) on stores to authenticated;
create or replace function entregas_disponiveis() returns table(id bigint, loja text, retirada text, taxa int) language sql security definer set search_path=public as
$$ select o.id,s.nome,coalesce(s.endereco,s.cidade),o.taxa_centavos from orders o join stores s on s.id=o.store_id
 where not s.entrega_propria and o.entregador_id is null and o.status in('aceito','preparando') and liberado()
 and exists(select 1 from couriers c where c.id=auth.uid() and c.online) $$;
create or replace function aceitar_entrega(pedido bigint) returns void language plpgsql security definer set search_path=public as $$
begin
 update orders o set entregador_id=auth.uid() where o.id=pedido and o.entregador_id is null and o.status in('aceito','preparando') and liberado()
  and exists(select 1 from stores s where s.id=o.store_id and not s.entrega_propria);
 if not found then raise exception 'Entrega não está mais disponível'; end if;
end $$;
