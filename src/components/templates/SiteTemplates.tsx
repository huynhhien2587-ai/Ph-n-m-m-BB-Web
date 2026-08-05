import { Building2, Newspaper, Briefcase, ShoppingCart } from "lucide-react";
import { EcommerceTemplate } from "./EcommerceTemplate";

export type Site = {
  id: string;
  slug: string;
  category_id: string;
  brand_name: string;
  tagline: string | null;
  about_text: string | null;
  primary_color: string;
};

export type Product = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
};

const ICONS: Record<string, any> = {
  business: Building2,
  blog: Newspaper,
  portfolio: Briefcase,
  ecommerce: ShoppingCart,
};

function isLight(hex: string) {
  const c = hex.replace("#", "");
  const r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

function Nav({ site }: { site: Site }) {
  const Icon = ICONS[site.category_id] ?? Building2;
  return (
    <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
      <div className="flex items-center gap-2 font-bold text-lg">
        <Icon size={20} color={site.primary_color} /> {site.brand_name}
      </div>
    </nav>
  );
}

function Hero({ site, ctaLabel }: { site: Site; ctaLabel: string }) {
  const textOnAccent = isLight(site.primary_color) ? "#12141c" : "#FFFFFF";
  return (
    <div className="px-6 py-10 text-center" style={{ backgroundColor: `${site.primary_color}12` }}>
      <h1 className="text-2xl font-bold mb-2">{site.tagline || site.brand_name}</h1>
      {site.about_text && <p className="text-sm text-gray-500 max-w-md mx-auto">{site.about_text}</p>}
      <button className="mt-4 px-5 py-2 rounded-lg text-sm font-semibold"
        style={{ backgroundColor: site.primary_color, color: textOnAccent }}>
        {ctaLabel}
      </button>
    </div>
  );
}

export function BusinessTemplate({ site }: { site: Site }) {
  return (
    <>
      <Nav site={site} />
      <Hero site={site} ctaLabel="Liên hệ ngay" />
      <div className="grid grid-cols-3 gap-3 p-6">
        {["Chất lượng", "Uy tín", "Hỗ trợ 24/7"].map((t) => (
          <div key={t} className="border border-gray-100 rounded-lg p-3 text-center">
            <div className="w-8 h-8 rounded-full mx-auto mb-2" style={{ backgroundColor: site.primary_color }} />
            <p className="text-xs font-semibold">{t}</p>
          </div>
        ))}
      </div>
    </>
  );
}

export function BlogTemplate({ site }: { site: Site }) {
  return (
    <>
      <Nav site={site} />
      <Hero site={site} ctaLabel="Đọc bài viết" />
      <div className="p-6 space-y-3">
        {["Bí quyết bắt đầu buổi sáng tốt hơn", "5 điều nên biết trước khi bắt đầu", "Câu chuyện của tuần này"].map((t) => (
          <div key={t} className="flex gap-3 items-center border-b border-gray-100 pb-3">
            <div className="w-14 h-14 rounded-lg shrink-0" style={{ backgroundColor: `${site.primary_color}22` }} />
            <div>
              <p className="text-sm font-semibold">{t}</p>
              <p className="text-xs text-gray-400">3 phút đọc</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function PortfolioTemplate({ site }: { site: Site }) {
  return (
    <>
      <Nav site={site} />
      <Hero site={site} ctaLabel="Xem dự án" />
      <div className="grid grid-cols-3 gap-3 p-6">
        {[1, 2, 3].map((n) => (
          <div key={n} className="aspect-square rounded-lg flex items-center justify-center text-xs font-semibold"
            style={{ backgroundColor: `${site.primary_color}18`, color: site.primary_color }}>
            Dự án {n}
          </div>
        ))}
      </div>
    </>
  );
}

export function renderSite(site: Site, products: Product[]) {
  switch (site.category_id) {
    case "blog": return <BlogTemplate site={site} />;
    case "portfolio": return <PortfolioTemplate site={site} />;
    case "ecommerce": return <EcommerceTemplate site={site} products={products} />;
    default: return <BusinessTemplate site={site} />;
  }
}
