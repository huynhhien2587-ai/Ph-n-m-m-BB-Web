import { useState, useMemo } from "react";
import {
  Building2, Newspaper, Briefcase, ShoppingCart, ChevronRight, ChevronLeft,
  Check, ShoppingBag, Plus, Minus, X, Globe, Sparkles
} from "lucide-react";

// ---------------------------------------------------------------------------
// Design tokens (builder chrome — separate from the generated-site palette,
// which is fully driven by the customer's own color choice)
// ---------------------------------------------------------------------------
// bg:      #12141c   surface: #1c2029   border: #262b36
// text:    #EDEEF2   muted:   #8B92A5   builder-accent: #7C5CFC
// display font: Space Grotesk / body: Inter / labels: JetBrains Mono

const CATEGORIES = [
  {
    id: "business",
    label: "Giới thiệu doanh nghiệp",
    desc: "Trang giới thiệu công ty, dịch vụ, liên hệ",
    icon: Building2,
  },
  {
    id: "blog",
    label: "Blog cá nhân",
    desc: "Chia sẻ bài viết, câu chuyện, tin tức",
    icon: Newspaper,
  },
  {
    id: "portfolio",
    label: "Portfolio",
    desc: "Trưng bày dự án, tác phẩm cá nhân",
    icon: Briefcase,
  },
  {
    id: "ecommerce",
    label: "Thương mại điện tử",
    desc: "Bán sản phẩm, có giỏ hàng",
    icon: ShoppingCart,
  },
];

const COLOR_PRESETS = [
  { name: "Chàm", hex: "#4F46E5" },
  { name: "Ngọc bích", hex: "#0D9488" },
  { name: "Cam đất", hex: "#EA580C" },
  { name: "Hồng đào", hex: "#DB2777" },
  { name: "Vàng mật", hex: "#CA8A04" },
  { name: "Xanh rêu", hex: "#4D7C0F" },
];

const SAMPLE_PRODUCTS = [
  { id: 1, name: "Sản phẩm A", price: 250000 },
  { id: 2, name: "Sản phẩm B", price: 390000 },
  { id: 3, name: "Sản phẩm C", price: 180000 },
];

const STEPS = ["Thể loại", "Nội dung", "Màu sắc", "Xem trước"];

function slugify(str) {
  return (str || "trang-cua-ban")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "trang-cua-ban";
}

function isLight(hex) {
  const c = hex.replace("#", "");
  const r = parseInt(c.substr(0, 2), 16);
  const g = parseInt(c.substr(2, 2), 16);
  const b = parseInt(c.substr(4, 2), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 165;
}

export default function WebsiteBuilder() {
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState("business");
  const [brand, setBrand] = useState("");
  const [tagline, setTagline] = useState("");
  const [about, setAbout] = useState("");
  const [color, setColor] = useState("#4F46E5");
  const [cart, setCart] = useState({});

  const cat = CATEGORIES.find((c) => c.id === category);
  const textOnAccent = useMemo(() => (isLight(color) ? "#12141c" : "#FFFFFF"), [color]);
  const slug = slugify(brand);
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  function addToCart(id) {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  }
  function changeQty(id, delta) {
    setCart((c) => {
      const next = { ...c, [id]: Math.max(0, (c[id] || 0) + delta) };
      if (next[id] === 0) delete next[id];
      return next;
    });
  }

  const canNext = step === 0 ? !!category : step === 1 ? brand.trim().length > 0 : true;

  return (
    <div className="min-h-screen w-full bg-[#12141c] text-[#EDEEF2]" style={{ fontFamily: "Inter, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap');
        .display-font { font-family: 'Space Grotesk', sans-serif; }
        .mono-font { font-family: 'JetBrains Mono', monospace; }
      `}</style>

      {/* Header */}
      <header className="border-b border-[#262b36] px-6 py-4 flex items-center gap-3">
        <Sparkles size={20} color="#7C5CFC" />
        <span className="display-font text-lg font-bold">Trình tạo Website</span>
        <span className="mono-font text-xs text-[#8B92A5] ml-2">demo</span>
      </header>

      <div className="grid lg:grid-cols-[380px_1fr] gap-0 lg:gap-6 max-w-6xl mx-auto p-4 lg:p-6">
        {/* LEFT: Wizard */}
        <div className="bg-[#1c2029] border border-[#262b36] rounded-xl p-5 lg:sticky lg:top-6 h-fit">
          {/* Step indicator */}
          <div className="flex items-center gap-1 mb-6">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-1 flex-1">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs mono-font shrink-0 transition-colors ${
                    i < step ? "bg-[#7C5CFC] text-white" : i === step ? "border-2 border-[#7C5CFC] text-[#7C5CFC]" : "border border-[#262b36] text-[#8B92A5]"
                  }`}
                >
                  {i < step ? <Check size={12} /> : i + 1}
                </div>
                {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-[#7C5CFC]" : "bg-[#262b36]"}`} />}
              </div>
            ))}
          </div>
          <p className="mono-font text-xs text-[#8B92A5] mb-1">BƯỚC {step + 1}/4</p>
          <h2 className="display-font text-xl font-bold mb-4">{STEPS[step]}</h2>

          {/* Step 0: Category */}
          {step === 0 && (
            <div className="space-y-2">
              {CATEGORIES.map((c) => {
                const Icon = c.icon;
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setCategory(c.id)}
                    className={`w-full text-left p-3 rounded-lg border flex items-start gap-3 transition-colors ${
                      active ? "border-[#7C5CFC] bg-[#7C5CFC]/10" : "border-[#262b36] hover:border-[#3a4152]"
                    }`}
                  >
                    <Icon size={18} className="mt-0.5 shrink-0" color={active ? "#7C5CFC" : "#8B92A5"} />
                    <div>
                      <div className="text-sm font-semibold">{c.label}</div>
                      <div className="text-xs text-[#8B92A5]">{c.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 1: Content */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="text-xs mono-font text-[#8B92A5] block mb-1">TÊN THƯƠNG HIỆU</label>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="VD: Xưởng Cà Phê Sáng"
                  className="w-full bg-[#12141c] border border-[#262b36] rounded-lg px-3 py-2 text-sm outline-none focus:border-[#7C5CFC]"
                />
              </div>
              <div>
                <label className="text-xs mono-font text-[#8B92A5] block mb-1">TIÊU ĐỀ / SLOGAN</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="VD: Hương vị bắt đầu ngày mới"
                  className="w-full bg-[#12141c] border border-[#262b36] rounded-lg px-3 py-2 text-sm outline-none focus:border-[#7C5CFC]"
                />
              </div>
              <div>
                <label className="text-xs mono-font text-[#8B92A5] block mb-1">GIỚI THIỆU NGẮN</label>
                <textarea
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  rows={3}
                  placeholder="Vài dòng mô tả về bạn hoặc sản phẩm..."
                  className="w-full bg-[#12141c] border border-[#262b36] rounded-lg px-3 py-2 text-sm outline-none focus:border-[#7C5CFC] resize-none"
                />
              </div>
            </div>
          )}

          {/* Step 2: Color */}
          {step === 2 && (
            <div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    onClick={() => setColor(p.hex)}
                    className={`rounded-lg p-3 border flex flex-col items-center gap-2 transition-colors ${
                      color === p.hex ? "border-[#7C5CFC]" : "border-[#262b36]"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full" style={{ backgroundColor: p.hex }} />
                    <span className="text-xs text-[#8B92A5]">{p.name}</span>
                  </button>
                ))}
              </div>
              <label className="text-xs mono-font text-[#8B92A5] block mb-1">MÀU TÙY CHỈNH</label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#262b36] bg-transparent cursor-pointer"
              />
            </div>
          )}

          {/* Step 3: Preview/publish */}
          {step === 3 && (
            <div className="space-y-3">
              <p className="text-sm text-[#8B92A5]">Xem trước website ở khung bên phải. Sẵn sàng xuất bản khi bạn muốn.</p>
              <div className="bg-[#12141c] border border-[#262b36] rounded-lg p-3">
                <p className="text-xs mono-font text-[#8B92A5] mb-1">TÊN MIỀN</p>
                <p className="text-sm">{slug}.mysite.vn</p>
              </div>
              <button
                className="w-full py-2.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90"
                style={{ backgroundColor: color, color: textOnAccent }}
              >
                Xuất bản website
              </button>
            </div>
          )}

          {/* Nav buttons */}
          <div className="flex gap-2 mt-6">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-[#262b36] text-sm text-[#8B92A5] hover:text-[#EDEEF2]"
              >
                <ChevronLeft size={16} /> Quay lại
              </button>
            )}
            {step < 3 && (
              <button
                disabled={!canNext}
                onClick={() => setStep((s) => s + 1)}
                className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#7C5CFC] text-white text-sm font-semibold disabled:opacity-40"
              >
                Tiếp tục <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>

        {/* RIGHT: Live preview */}
        <div className="mt-6 lg:mt-0">
          <div className="rounded-xl border border-[#262b36] overflow-hidden bg-[#1c2029]">
            {/* browser chrome */}
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#262b36] bg-[#181b23]">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#3a3f4d]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#3a3f4d]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#3a3f4d]" />
              </div>
              <div className="flex-1 bg-[#12141c] rounded-md px-3 py-1 flex items-center gap-1.5 mono-font text-xs text-[#8B92A5]">
                <Globe size={12} /> {slug}.mysite.vn
              </div>
            </div>

            {/* rendered site */}
            <div className="bg-white text-slate-900" style={{ "--accent": color }}>
              <SitePreview category={category} brand={brand || "Thương hiệu của bạn"} tagline={tagline} about={about} color={color} textOnAccent={textOnAccent} cart={cart} addToCart={addToCart} changeQty={changeQty} cartCount={cartCount} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SitePreview({ category, brand, tagline, about, color, textOnAccent, cart, addToCart, changeQty, cartCount }) {
  const Icon = CATEGORIES.find((c) => c.id === category)?.icon || Building2;

  return (
    <div className="min-h-[520px]">
      {/* nav */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2 font-bold text-lg" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
          <Icon size={20} color={color} /> {brand}
        </div>
        {category === "ecommerce" && (
          <div className="relative">
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span
                className="absolute -top-2 -right-2 text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold"
                style={{ backgroundColor: color, color: textOnAccent }}
              >
                {cartCount}
              </span>
            )}
          </div>
        )}
      </nav>

      {/* hero */}
      <div className="px-6 py-10 text-center" style={{ backgroundColor: `${color}12` }}>
        <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
          {tagline || (category === "ecommerce" ? "Sản phẩm chất lượng, giao nhanh" : category === "blog" ? "Những câu chuyện đáng đọc" : category === "portfolio" ? "Xin chào, tôi là nhà thiết kế" : "Chào mừng đến với " + brand)}
        </h1>
        {about && <p className="text-sm text-slate-500 max-w-md mx-auto">{about}</p>}
        <button className="mt-4 px-5 py-2 rounded-lg text-sm font-semibold" style={{ backgroundColor: color, color: textOnAccent }}>
          {category === "ecommerce" ? "Mua ngay" : category === "blog" ? "Đọc bài viết" : category === "portfolio" ? "Xem dự án" : "Liên hệ ngay"}
        </button>
      </div>

      {/* body per category */}
      <div className="p-6">
        {category === "business" && (
          <div className="grid grid-cols-3 gap-3">
            {["Chất lượng", "Uy tín", "Hỗ trợ 24/7"].map((t) => (
              <div key={t} className="border border-slate-100 rounded-lg p-3 text-center">
                <div className="w-8 h-8 rounded-full mx-auto mb-2" style={{ backgroundColor: color }} />
                <p className="text-xs font-semibold">{t}</p>
              </div>
            ))}
          </div>
        )}

        {category === "blog" && (
          <div className="space-y-3">
            {["Bí quyết bắt đầu buổi sáng tốt hơn", "5 điều nên biết trước khi bắt đầu", "Câu chuyện của tuần này"].map((t) => (
              <div key={t} className="flex gap-3 items-center border-b border-slate-100 pb-3">
                <div className="w-14 h-14 rounded-lg shrink-0" style={{ backgroundColor: `${color}22` }} />
                <div>
                  <p className="text-sm font-semibold">{t}</p>
                  <p className="text-xs text-slate-400">3 phút đọc</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {category === "portfolio" && (
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="aspect-square rounded-lg flex items-center justify-center text-xs font-semibold" style={{ backgroundColor: `${color}18`, color }}>
                Dự án {n}
              </div>
            ))}
          </div>
        )}

        {category === "ecommerce" && (
          <div className="grid grid-cols-3 gap-3">
            {SAMPLE_PRODUCTS.map((p) => (
              <div key={p.id} className="border border-slate-100 rounded-lg p-3 text-center">
                <div className="aspect-square rounded-md mb-2" style={{ backgroundColor: `${color}18` }} />
                <p className="text-xs font-semibold">{p.name}</p>
                <p className="text-xs text-slate-400 mb-2">{p.price.toLocaleString("vi-VN")}đ</p>
                {!cart[p.id] ? (
                  <button
                    onClick={() => addToCart(p.id)}
                    className="w-full text-xs py-1.5 rounded-md font-semibold flex items-center justify-center gap-1"
                    style={{ backgroundColor: color, color: textOnAccent }}
                  >
                    <Plus size={12} /> Thêm
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-2 text-xs">
                    <button onClick={() => changeQty(p.id, -1)} className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center"><Minus size={10} /></button>
                    <span>{cart[p.id]}</span>
                    <button onClick={() => changeQty(p.id, 1)} className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center"><Plus size={10} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
