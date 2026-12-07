alter table orders drop constraint orders_status_check;
alter table orders add constraint orders_status_check check(status in('aguardando','novo','aceito','preparando','saiu','entregue','recusado','cancelado'));
alter table orders add pagamento text not null default 'dinheiro', add pago boolean not null default false;
create table pix(order_id bigint primary key references orders on delete cascade, id text unique not null, codigo text not null, img text not null);
alter table pix enable row level security; revoke all on pix from anon,authenticated;
create function pedido_pix(loja uuid, itens jsonb, p_nome text, p_tel text, p_end text) returns bigint language plpgsql security definer set search_path=public as $$
declare pid bigint;
begin
 pid:=criar_pedido(loja,itens,p_nome,p_tel,p_end,'');
 update orders set status='aguardando', pagamento='pix' where id=pid;
 return pid;
end $$;
revoke execute on function pedido_pix from public, anon; grant execute on function pedido_pix to authenticated;
