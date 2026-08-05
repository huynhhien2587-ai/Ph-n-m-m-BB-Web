import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { renderSite, Site, Product } from "@/components/templates/SiteTemplates";

async function getSiteData(slug: string) {
  const supabase = await createClient(); // anon client — RLS cho phép đọc site đã published
  const { data: site } = await supabase
    .from("sites")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!site) return null;

  let products: Product[] = [];
  if (site.category_id === "ecommerce") {
    const { data } = await supabase.from("products").select("*").eq("site_id", site.id);
    products = data ?? [];
  }
  return { site: site as Site, products };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getSiteData(slug);
  if (!result) return {};
  return {
    title: result.site.brand_name,
    description: result.site.tagline ?? result.site.about_text ?? undefined,
  };
}

export default async function PublicSitePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getSiteData(slug);
  if (!result) notFound();

  return <div className="min-h-screen bg-white text-gray-900">{renderSite(result.site, result.products)}</div>;
}

// Ghi chú: route này khớp với truy cập qua path /site/[slug]. Khi chuyển sang
// subdomain thật (slug.mysite.vn) ở Phần 6, dùng middleware rewrite subdomain
// -> path này, không cần đổi lại logic fetch/render ở đây.
