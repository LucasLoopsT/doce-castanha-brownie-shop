create type public.app_role as enum ('admin');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- First account becomes admin (sign-ups are disabled; accounts are added by the owner).
create or replace function public.grant_first_admin()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin after insert on auth.users for each row execute function public.grant_first_admin();

create table public.products (
  id text primary key,
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 600),
  price numeric(10,2) not null check (price > 0),
  category text not null check (category in ('classicos','recheados','especiais','kits')),
  image text not null default '',
  gallery text[] not null default '{}',
  available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read products" on public.products for select to anon, authenticated using (true);
create policy "admin insert products" on public.products for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "admin update products" on public.products for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admin delete products" on public.products for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  is_open boolean not null default false,
  theme text not null default 'padrao',
  updated_at timestamptz not null default now()
);
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
grant all on public.store_settings to service_role;
alter table public.store_settings enable row level security;
create policy "public read settings" on public.store_settings for select to anon, authenticated using (true);
create policy "admin update settings" on public.store_settings for update to authenticated using (public.has_role(auth.uid(), 'admin'));
insert into public.store_settings (id) values (1);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'recebido' check (status in ('recebido','em_preparo','pronto','concluido','cancelado')),
  first_name text not null, last_name text not null, phone text not null,
  method text not null check (method in ('entrega','retirada')),
  address jsonb,
  payment text not null check (payment in ('pix','dinheiro','cartao')),
  change_for numeric(10,2),
  notes text not null default '',
  items jsonb not null,
  item_count int not null,
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2),
  total numeric(10,2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "admin read orders" on public.orders for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admin update orders" on public.orders for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create index orders_created_idx on public.orders (created_at desc);

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end $$;
create trigger t_products before update on public.products for each row execute function public.touch_updated_at();
create trigger t_orders before update on public.orders for each row execute function public.touch_updated_at();
create trigger t_settings before update on public.store_settings for each row execute function public.touch_updated_at();

-- Public order creation: checks store open, recomputes prices and delivery fee server-side.
create or replace function public.create_order(customer jsonb, cart jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_open boolean; v_items jsonb := '[]'::jsonb; v_sub numeric := 0; v_count int := 0;
  v_fee numeric; v_method text := customer->>'method'; v_city text := customer->>'city';
  v_code text; r record; v_qty int; v_change numeric; v_row public.orders;
begin
  select is_open into v_open from public.store_settings where id = 1;
  if not coalesce(v_open, false) then raise exception 'STORE_CLOSED'; end if;
  if jsonb_typeof(cart) <> 'array' or jsonb_array_length(cart) = 0 or jsonb_array_length(cart) > 50 then raise exception 'EMPTY_CART'; end if;
  if char_length(coalesce(customer->>'firstName','')) not between 2 and 60
     or char_length(coalesce(customer->>'lastName','')) not between 2 and 80
     or char_length(regexp_replace(coalesce(customer->>'phone',''), '\D', '', 'g')) not between 10 and 11
     or v_method not in ('entrega','retirada')
     or coalesce(customer->>'payment','') not in ('pix','dinheiro','cartao')
     or char_length(coalesce(customer->>'notes','')) > 400 then
    raise exception 'INVALID_CUSTOMER';
  end if;
  for r in select * from jsonb_to_recordset(cart) as x(product_id text, quantity int) loop
    v_qty := r.quantity;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'INVALID_QTY'; end if;
    select id, name, price, available into strict r from public.products where id = r.product_id;
    if not r.available then raise exception 'UNAVAILABLE:%', r.name; end if;
    v_items := v_items || jsonb_build_object('productId', r.id, 'name', r.name, 'unitPrice', r.price, 'quantity', v_qty, 'total', r.price * v_qty);
    v_sub := v_sub + r.price * v_qty; v_count := v_count + v_qty;
  end loop;
  if v_method = 'retirada' then v_fee := 0;
  else
    v_fee := case v_city when 'santos' then 8 when 'sao-vicente' then 10 when 'cubatao' then 14 when 'praia-grande' then 15 when 'outra' then null else -1 end;
    if v_fee = -1 then raise exception 'INVALID_CITY'; end if;
    if char_length(coalesce(customer->>'street','')) < 3 or coalesce(customer->>'number','') = '' or char_length(coalesce(customer->>'district','')) < 2 then raise exception 'INVALID_ADDRESS'; end if;
  end if;
  if customer->>'payment' = 'dinheiro' and coalesce((customer->>'needsChange')::boolean, false) then
    v_change := nullif(replace(customer->>'changeFor', ',', '.'), '')::numeric;
  end if;
  v_code := 'DC' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.orders (code, first_name, last_name, phone, method, address, payment, change_for, notes, items, item_count, subtotal, delivery_fee, total)
  values (v_code, trim(customer->>'firstName'), trim(customer->>'lastName'), trim(customer->>'phone'), v_method,
    case when v_method = 'entrega' then jsonb_build_object(
      'cep', left(customer->>'cep', 9), 'street', left(customer->>'street', 120), 'number', left(customer->>'number', 10),
      'complement', left(coalesce(customer->>'complement',''), 80), 'district', left(customer->>'district', 80),
      'city', v_city, 'otherCity', left(coalesce(customer->>'otherCity',''), 80), 'reference', left(coalesce(customer->>'reference',''), 160)) end,
    customer->>'payment', v_change, coalesce(customer->>'notes',''), v_items, v_count, v_sub, v_fee, v_sub + coalesce(v_fee, 0))
  returning * into v_row;
  return to_jsonb(v_row);
end $$;
revoke execute on function public.create_order(jsonb, jsonb) from public;
grant execute on function public.create_order(jsonb, jsonb) to anon, authenticated;

alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.store_settings;

insert into public.products (id, name, description, price, category, image, gallery, available) values
('tradicional','Brownie Tradicional','O clássico da casa: chocolate meio amargo, casquinha crocante e miolo molhadinho.',12,'classicos','https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=1000&q=80}',true),
('meio-amargo','Brownie Meio Amargo','Intenso e equilibrado, para quem gosta de chocolate de verdade.',14,'classicos','https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=80}',true),
('doce-de-leite','Recheado Doce de Leite','Camada cremosa de doce de leite entre duas fatias de brownie.',16,'recheados','https://images.unsplash.com/photo-1515037893149-de7f840978e2?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1612203985729-70726954388c?auto=format&fit=crop&w=1000&q=80}',true),
('ninho-avela','Recheado Ninho & Avelã','Creme de leite em pó com creme de avelã.',17,'recheados','https://images.unsplash.com/photo-1612203985729-70726954388c?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1515037893149-de7f840978e2?auto=format&fit=crop&w=1000&q=80}',false),
('caramelo-salgado','Caramelo Salgado','Edição especial com caramelo salgado e flor de sal.',18,'especiais','https://images.unsplash.com/photo-1611329857570-f02f340e7378?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=1000&q=80}',true),
('blondie','Blondie Chocolate Branco','Chocolate branco, baunilha e um toque de limão.',15,'especiais','https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1611329857570-f02f340e7378?auto=format&fit=crop&w=1000&q=80}',true),
('kit-6','Kit com 6','Seis brownies sortidos embalados individualmente.',75,'kits','https://images.unsplash.com/photo-1583743089695-4b816a340f82?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1000&q=80}',true),
('kit-mini','Kit 12 Mini Brownies','Doze mini brownies dos sabores clássicos.',68,'kits','https://images.unsplash.com/photo-1583743089695-4b816a340f82?auto=format&fit=crop&w=1000&q=80','{https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=1000&q=80}',true);