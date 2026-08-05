-- Chạy sau schema chính (01-schema-supabase.sql)

create table payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references orders(id) on delete cascade,
  provider         varchar(20) not null,        -- 'vnpay' | 'momo' | 'zalopay' | 'bank_transfer'
  provider_txn_id  varchar(255),                 -- mã giao dịch phía cổng thanh toán
  amount           numeric(12,2) not null,
  status           varchar(20) not null default 'initiated', -- initiated | success | failed
  raw_response     jsonb,
  created_at       timestamptz not null default now()
);

create index idx_payments_order on payments(order_id);

alter table payments enable row level security;
-- Chỉ server (admin client / route handler) mới đọc/ghi bảng này — không cần
-- policy cho client vì trang khách hàng không truy vấn payments trực tiếp.

-- Orders cần thêm trạng thái 'paid' trong luồng status hiện có
-- (đã là varchar tự do nên không cần migration, chỉ cần cập nhật giá trị hợp lệ trong code)
