import { Building2 } from "lucide-react";
import AddToCartButton from "./AddToCartButton";
import { CartProvider } from "./CartContext";
import CartDrawer from "./CartDrawer";
import type { Site, Product } from "./SiteTemplates";

export function EcommerceTemplate({ site, products }: { site: Site; products: Product[] }) {
  return (
    <CartProvider products={products}>
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2 font-bold text-lg">
          <Building2 size={20} color={site.primary_color} /> {site.brand_name}
        </div>
        <CartDrawer siteId={site.id} color={site.primary_color} />
      </nav>

      <div className="px-6 py-10 text-center" style={{ backgroundColor: `${site.primary_color}12` }}>
        <h1 className="text-2xl font-bold mb-2">{site.tagline || site.brand_name}</h1>
        {site.about_text && <p className="text-sm text-gray-500 max-w-md mx-auto">{site.about_text}</p>}
      </div>

      <div className="grid grid-cols-3 gap-3 p-6">
        {products.map((p) => (
          <div key={p.id} className="border border-gray-100 rounded-lg p-3 text-center">
            <div className="aspect-square rounded-md mb-2" style={{ backgroundColor: `${site.primary_color}18` }} />
            <p className="text-xs font-semibold">{p.name}</p>
            <p className="text-xs text-gray-400 mb-2">{p.price.toLocaleString("vi-VN")}đ</p>
            <AddToCartButton productId={p.id} color={site.primary_color} />
          </div>
        ))}
      </div>
    </CartProvider>
  );
}
