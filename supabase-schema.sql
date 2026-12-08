-- نفّذ هذا الملف في Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'customer' check (role in ('admin','customer')),
 created_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 icon text default '✦',
 active boolean not null default true,
 sort_order int not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 price numeric(12,2) not null check(price>=0),
 stock int not null default 0 check(stock>=0),
 description text default '',
 image text default '',
 category_id uuid references public.categories(id) on delete set null,
 category_name text default '',
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(),
 code text unique not null,
 name text not null,
 phone text not null,
 city text not null,
 address text not null,
 national_address text default '',
 notes text default '',
 items jsonb not null default '[]',
 total numeric(12,2) not null check(total>=0),
 status text not null default 'بانتظار التأكيد',
 payment_method text not null default 'الدفع عند الاستلام',
 created_at timestamptz not null default now()
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 phone text not null,
 message text not null,
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.messages enable row level security;
create or replace function public.is_rai_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
create policy "public read active categories" on public.categories for select using(active=true or public.is_rai_admin());
create policy "admin manage categories" on public.categories for all using(public.is_rai_admin()) with check(public.is_rai_admin());
create policy "public read active products" on public.products for select using(active=true or public.is_rai_admin());
create policy "admin manage products" on public.products for all using(public.is_rai_admin()) with check(public.is_rai_admin());
create policy "public create orders" on public.orders for insert with check(true);
create policy "admin read update orders" on public.orders for select using(public.is_rai_admin());
create policy "admin update orders" on public.orders for update using(public.is_rai_admin()) with check(public.is_rai_admin());
create policy "public create messages" on public.messages for insert with check(true);
create policy "admin read messages" on public.messages for select using(public.is_rai_admin());
create policy "profile self read" on public.profiles for select using(id=auth.uid() or public.is_rai_admin());
-- لا تسمح للمستخدم بتغيير دوره بنفسه. عيّن دور المدير يدوياً من SQL Editor بعد إنشاء حسابه:
-- insert into public.profiles(id,role) values ('AUTH_USER_UUID','admin')
-- on conflict(id) do update set role='admin';
insert into storage.buckets(id,name,public) values('product-images','product-images',true) on conflict(id) do nothing;
create policy "public view product images" on storage.objects for select using(bucket_id='product-images');
create policy "admins upload product images" on storage.objects for insert with check(bucket_id='product-images' and public.is_rai_admin());
create policy "admins update product images" on storage.objects for update using(bucket_id='product-images' and public.is_rai_admin()) with check(bucket_id='product-images' and public.is_rai_admin());
create policy "admins delete product images" on storage.objects for delete using(bucket_id='product-images' and public.is_rai_admin());

-- تحقق خادمي من المنتجات والأسعار والكميات قبل قبول أي طلب عام.
create or replace function public.rai_validate_order() returns trigger
language plpgsql security definer set search_path=public as $$
declare
 item jsonb;
 product_row public.products%rowtype;
 qty_value integer;
 safe_items jsonb := '[]'::jsonb;
 calculated_total numeric(12,2) := 0;
begin
 if jsonb_typeof(new.items) <> 'array' or jsonb_array_length(new.items)=0 then
   raise exception 'سلة الطلب فارغة';
 end if;
 for item in select value from jsonb_array_elements(new.items)
 loop
   if coalesce(item->>'id','') !~* '^[0-9a-f-]{36}$' then
     raise exception 'معرّف منتج غير صالح';
   end if;
   select * into product_row from public.products
     where id=(item->>'id')::uuid and active=true;
   if not found then raise exception 'أحد المنتجات لم يعد متاحاً'; end if;
   qty_value := greatest(1,least(99,coalesce((item->>'qty')::integer,1)));
   if product_row.stock < qty_value then raise exception 'الكمية المطلوبة غير متوفرة'; end if;
   calculated_total := calculated_total + product_row.price * qty_value;
   safe_items := safe_items || jsonb_build_array(jsonb_build_object(
     'id',product_row.id,'name',product_row.name,'price',product_row.price,
     'image',product_row.image,'qty',qty_value
   ));
 end loop;
 new.items := safe_items;
 new.total := calculated_total;
 new.payment_method := 'الدفع عند الاستلام';
 return new;
end $$;
drop trigger if exists rai_validate_order_before_insert on public.orders;
create trigger rai_validate_order_before_insert
before insert on public.orders for each row execute function public.rai_validate_order();
