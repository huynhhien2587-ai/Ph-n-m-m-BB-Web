"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";
import { revalidatePath } from "next/cache";

export type SiteInput = {
  categoryId: string;
  brandName: string;
  tagline?: string;
  aboutText?: string;
  primaryColor: string;
};

async function uniqueSlug(base: string) {
  const admin = createAdminClient(); // bypass RLS để check trùng slug across mọi user
  let slug = base;
  let n = 1;
  while (true) {
    const { data } = await admin.from("sites").select("id").eq("slug", slug).maybeSingle();
    if (!data) return slug;
    slug = `${base}-${n++}`;
  }
}

// Tạo site mới ở trạng thái draft — gọi khi user rời bước "Nội dung"
export async function createSite(input: SiteInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Chưa đăng nhập");

  const slug = await uniqueSlug(slugify(input.brandName));

  const { data, error } = await supabase
    .from("sites")
    .insert({
      user_id: user.id,
      category_id: input.categoryId,
      slug,
      brand_name: input.brandName,
      tagline: input.tagline || null,
      about_text: input.aboutText || null,
      primary_color: input.primaryColor,
      status: "draft",
    })
    .select()
    .single();

  if (error) throw error;
  revalidatePath("/create");
  return data;
}

// Cập nhật site đang chỉnh (màu, nội dung...) — RLS đảm bảo chỉ chủ site sửa được
export async function updateSite(siteId: string, patch: Partial<SiteInput>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .update({
      brand_name: patch.brandName,
      tagline: patch.tagline,
      about_text: patch.aboutText,
      primary_color: patch.primaryColor,
      updated_at: new Date().toISOString(),
    })
    .eq("id", siteId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Xuất bản site
export async function publishSite(siteId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sites")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", siteId)
    .select()
    .single();

  if (error) throw error;
  revalidatePath(`/site/${data.slug}`);
  return data; // data.slug dùng để build URL công khai
}

export async function getCategories() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("*");
  if (error) throw error;
  return data;
}
