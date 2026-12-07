create table profiles(id uuid primary key references auth.users on delete cascade, nome text not null default '', telefone text,
 papel text not null default 'cliente' check(papel in('cliente','loja','entregador','admin')), bloqueado boolean not null default false);
create table categories(id serial primary key, nome text unique not null, icone text not null);
insert into categories(nome,icone) values('Lanches','🍔'),('Pizzarias','🍕'),('Restaurantes','🍱'),('Mercados','🛒'),('Farmácias','💊'),('Bebidas','🥤'),('Doces','🧁'),('Flores','💐'),('Pet Shop','🐾');
create table stores(id uuid primary key default gen_random_uuid(), owner_id uuid not null references profiles, category_id int not null references categories,
 nome text not null check(length(trim(nome))>1), descricao text, cidade text not null default 'Pedro Canário', aprovado boolean not null default false);
create table products(id uuid primary key default gen_random_uuid(), store_id uuid not null references stores on delete cascade,
 nome text not null, preco_centavos int not null check(preco_centavos>0), disponivel boolean not null default true);

create function novo_perfil() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,nome) values(new.id,coalesce(new.raw_user_meta_data->>'nome','')); return new; end $$;
create trigger ao_criar_usuario after insert on auth.users for each row execute function novo_perfil();
create function ativo() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and not bloqueado) $$;

alter table profiles enable row level security; alter table categories enable row level security;
alter table stores enable row level security; alter table products enable row level security;
revoke all on profiles,categories,stores,products from anon,authenticated;
grant select on categories,stores,products to anon,authenticated;
grant select, update(nome,telefone) on profiles to authenticated;
grant insert(owner_id,category_id,nome,descricao,cidade), update(category_id,nome,descricao,cidade) on stores to authenticated;
grant insert, update, delete on products to authenticated;

create policy p1 on profiles for select using(id=auth.uid());
create policy p2 on profiles for update using(id=auth.uid() and ativo());
create policy c1 on categories for select using(true);
create policy s1 on stores for select using(aprovado or owner_id=auth.uid());
create policy s2 on stores for insert with check(owner_id=auth.uid() and ativo());
create policy s3 on stores for update using(owner_id=auth.uid() and ativo());
create policy r1 on products for select using(exists(select 1 from stores s where s.id=store_id));
create policy r2 on products for all using(ativo() and exists(select 1 from stores s where s.id=store_id and s.owner_id=auth.uid()))
 with check(ativo() and exists(select 1 from stores s where s.id=store_id and s.owner_id=auth.uid()));
