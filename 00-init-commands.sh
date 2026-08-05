#!/bin/bash
# ============================================================================
# PHẦN 1 — Khởi tạo dự án Next.js + Supabase, deploy Vercel
# ============================================================================

# 1. Tạo project Next.js (App Router, TS, Tailwind)
npx create-next-app@latest website-builder --typescript --tailwind --app --eslint --src-dir --import-alias "@/*"
cd website-builder

# 2. Cài Supabase client + SSR helper
npm install @supabase/supabase-js @supabase/ssr

# 3. Cài lucide-react (icon, dùng lại được UI demo)
npm install lucide-react

# 4. Supabase project
#    - Tạo project tại https://supabase.com/dashboard
#    - Vào Project Settings > API, copy: Project URL + anon key + service_role key
#    - Vào SQL Editor, chạy file 01-schema-supabase.sql (bước tiếp theo)

# 5. Tạo .env.local từ file mẫu .env.local.example (điền giá trị thật)
cp .env.local.example .env.local

# 6. Chạy dev
npm run dev

# 7. Deploy lên Vercel
npx vercel
# hoặc: import repo trực tiếp trên vercel.com, nhớ set 3 biến môi trường
# (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)
# trong Project Settings > Environment Variables
