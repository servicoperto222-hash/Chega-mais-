alter table config add comissao_pct numeric(4,1) not null default 10 check(comissao_pct between 0 and 50);
alter table orders add comissao_centavos int not null default 0, add repasse_loja boolean not null default false, add repasse_entregador boolean not null default false;
create function calcular_comissao() returns trigger language plpgsql security definer set search_path=public as $$
begin new.comissao_centavos:=round((new.total_centavos-new.taxa_centavos)*(select comissao_pct from config)/100); return new; end $$;
create trigger comissao before update of total_centavos on orders for each row execute function calcular_comissao();

-- valor positivo: plataforma paga; negativo: a loja deve à plataforma
create function repasses() returns table(tipo text, alvo uuid, nome text, valor bigint, pedidos bigint[]) language plpgsql security definer set search_path=public as $$
begin
 if not admin() then raise exception 'Acesso negado'; end if;
 return query
 select 'loja'::text, s.id, s.nome, sum(case when o.pagamento='pix'
   then o.total_centavos-o.comissao_centavos-(case when o.entregador_id is null then 0 else o.taxa_centavos end)
   else -o.comissao_centavos end)::bigint, array_agg(o.id)
 from orders o join stores s on s.id=o.store_id where o.status='entregue' and not o.repasse_loja group by s.id
 union all
 select 'entregador', c.id, c.nome, sum(o.taxa_centavos)::bigint, array_agg(o.id)
 from orders o join couriers c on c.id=o.entregador_id where o.status='entregue' and o.pagamento='pix' and not o.repasse_entregador group by c.id;
end $$;
create function quitar(p_tipo text, ids bigint[]) returns void language plpgsql security definer set search_path=public as $$
begin
 if not admin() then raise exception 'Acesso negado'; end if;
 if p_tipo='loja' then update orders set repasse_loja=true where id=any(ids) and status='entregue';
 else update orders set repasse_entregador=true where id=any(ids) and status='entregue'; end if;
end $$;
revoke execute on function repasses, quitar from public, anon; grant execute on function repasses, quitar to authenticated;
