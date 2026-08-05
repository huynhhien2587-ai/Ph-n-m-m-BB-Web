-- ============================================================================
-- SCHEMA cho Supabase — dùng auth.users có sẵn, bật RLS cho mọi bảng public
-- Chạy trong Supabase Dashboard > SQL Editor
-- ============================================================================

create extension if not exists "pgcrypto";

create table categories (
  id          varchar(50) primary key,
  label       varchar(100) not null,
  description text
);

create table templates (
  id            uuid primary key default gen_random_uuid(),
  category_id   varchar(50) not null references categories(id),
  name          varchar(100) not null,
  thumbnail_url text,
  component_key varchar(100) not null,
  is_active     boolean not null default true
);

create table sites (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  category_id   varchar(50) not null references categories(id),
  template_id   uuid references templates(id),
  slug          varchar(150) unique not null,
  brand_name    varchar(255) not null,
  tagline       varchar(500),
  about_text    text,
  primary_color varchar(7) not null default '#4F46E5',
  content_json  jsonb not null default '{}',
  status        varchar(20) not null default 'draft',
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index idx_sites_user on sites(user_id);
create index idx_sites_slug on sites(slug);

create table products (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null references sites(id) on delete cascade,
  name        varchar(255) not null,
  description text,
  price       numeric(12,2) not null,
  image_url   text,
  stock       integer not null default 0,
  created_at  timestamptz not null default now()
);

create table orders (
  id             uuid primary key default gen_random_uuid(),
  site_id        uuid not null references sites(id) on delete cascade,
  customer_name  varchar(255),
  customer_email varchar(255),
  customer_phone varchar(50),
  total_amount   numeric(12,2) not null,
  status         varchar(20) not null default 'pending',
  created_at     timestamptz not null default now()
);

create table order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity   integer not null,
  unit_price numeric(12,2) not null
);

insert into categories (id, label, description) values
  ('business',  'Giới thiệu doanh nghiệp', 'Trang giới thiệu công ty, dịch vụ, liên hệ'),
  ('blog',      'Blog cá nhân',            'Chia sẻ bài viết, câu chuyện, tin tức'),
  ('portfolio', 'Portfolio',               'Trưng bày dự án, tác phẩm cá nhân'),
  ('ecommerce', 'Thương mại điện tử',      'Bán sản phẩm, có giỏ hàng');

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY — bắt buộc vì Supabase gọi DB trực tiếp từ client (anon key)
-- ----------------------------------------------------------------------------
alter table sites enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- Chủ sở hữu toàn quyền trên site của chính mình
create policy "owner full access on sites"
  on sites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Ai cũng đọc được site đã published (để render trang công khai qua anon key)
create policy "public can read published sites"
  on sites for select
  using (status = 'published');

-- Sản phẩm: chủ sở hữu toàn quyền, public chỉ đọc nếu site đã published
create policy "owner full access on products"
  on products for all
  using (auth.uid() = (select user_id from sites where sites.id = site_id))
  with check (auth.uid() = (select user_id from sites where sites.id = site_id));

create policy "public can read products of published sites"
  on products for select
  using ((select status from sites where sites.id = site_id) = 'published');

-- categories/templates: đọc công khai, không cần policy ghi (quản lý qua service_role)
alter table categories enable row level security;
create policy "anyone can read categories" on categories for select using (true);
alter table templates enable row level security;
create policy "anyone can read templates" on templates for select using (true);
