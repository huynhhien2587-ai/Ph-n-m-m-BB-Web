"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, Newspaper, Briefcase, ShoppingCart, ChevronRight, ChevronLeft, Check } from "lucide-react";
import { createSite, publishSite } from "@/app/actions/sites";
import { slugify } from "@/lib/slug";

type Category = { id: string; label: string; description: string };

const ICONS: Record<string, any> = {
  business: Building2,
  blog: Newspaper,
  portfolio: Briefcase,
  ecommerce: ShoppingCart,
};

// Màu nền + màu icon riêng cho từng thể loại, để icon nổi bật và dễ phân biệt hơn.
const ICON_STYLES: Record<string, { bg: string; fg: string }> = {
  business: { bg: "#DBEAFE", fg: "#2563EB" },
  blog: { bg: "#FCE7F3", fg: "#DB2777" },
  portfolio: { bg: "#FFEDD5", fg: "#EA580C" },
  ecommerce: { bg: "#D1FAE5", fg: "#059669" },
};
const DEFAULT_ICON_STYLE = { bg: "#EEF2FF", fg: "#4F46E5" };

const COLOR_PRESETS = ["#4F46E5", "#0D9488", "#EA580C", "#DB2777", "#CA8A04", "#4D7C0F"];
const STEPS = ["Thể loại", "Nội dung", "Màu sắc", "Xem trước"];

// Domain gốc để build URL subdomain — khớp với NEXT_PUBLIC_ROOT_DOMAIN dùng trong middleware.ts.
const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "mysite.vn";

export default function WizardClient({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "business");
  const [brandName, setBrandName] = useState("");
  const [tagline, setTagline] = useState("");
  const [aboutText, setAboutText] = useState("");
  const [desiredDomain, setDesiredDomain] = useState("");
  const [demoImage, setDemoImage] = useState<File | null>(null);
  const [demoImagePreview, setDemoImagePreview] = useState<string | null>(null);
  const [primaryColor, setPrimaryColor] = useState("#4F46E5");
  const [siteId, setSiteId] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);

  const canNext = step === 0 ? !!categoryId : step === 1 ? brandName.trim().length > 0 : true;

  // Tạo draft ngay khi rời bước "Nội dung" — để có siteId dùng cho các bước sau
  async function handleNext() {
    setError(null);
    if (step === 1 && !siteId) {
      startTransition(async () => {
        try {
          const site = await createSite({ categoryId, brandName, tagline, aboutText, primaryColor });
          setSiteId(site.id);
          setStep((s) => s + 1);
        } catch (e: any) {
          setError(e.message ?? "Không tạo được website, thử lại.");
        }
      });
      return;
    }
    setStep((s) => s + 1);
  }

  function handleDemoImageChange(file: File | null) {
    setDemoImage(file);
    if (demoImagePreview) URL.revokeObjectURL(demoImagePreview);
    setDemoImagePreview(file ? URL.createObjectURL(file) : null);
  }

  async function handlePublish() {
    if (!siteId) return;
    setError(null);
    startTransition(async () => {
      try {
        const site = await publishSite(siteId);
        setPublishedUrl(`https://${site.slug}.${ROOT_DOMAIN}`);
      } catch (e: any) {
        setError(e.message ?? "Không xuất bản được, thử lại.");
      }
    });
  }

  return (
    <div className="max-w-lg mx-auto p-6">
      {/* step indicator */}
      <div className="flex items-center gap-1 mb-6">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-1 flex-1">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 ${
              i < step ? "bg-indigo-600 text-white" : i === step ? "border-2 border-indigo-600 text-indigo-600" : "border border-gray-300 text-gray-400"
            }`}>
              {i < step ? <Check size={12} /> : i + 1}
            </div>
            {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-indigo-600" : "bg-gray-200"}`} />}
          </div>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-4">{STEPS[step]}</h2>
      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

      {step === 0 && (
        <div className="space-y-2">
          {categories.map((c) => {
            const Icon = ICONS[c.id] ?? Building2;
            const style = ICON_STYLES[c.id] ?? DEFAULT_ICON_STYLE;
            const active = categoryId === c.id;
            return (
              <button key={c.id} onClick={() => setCategoryId(c.id)}
                className={`w-full text-left p-3 rounded-lg border flex items-center gap-3 ${active ? "border-indigo-600 bg-indigo-50" : "border-gray-200"}`}>
                <div className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: style.bg }}>
                  <Icon size={26} style={{ color: style.fg }} />
                </div>
                <div>
                  <div className="text-sm font-semibold">{c.label}</div>
                  <div className="text-xs text-gray-500">{c.description}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <input value={brandName} onChange={(e) => setBrandName(e.target.value)}
            placeholder="Tên thương hiệu" className="w-full border rounded-lg px-3 py-2 text-sm" />
          <input value={tagline} onChange={(e) => setTagline(e.target.value)}
            placeholder="Nghành: Dịch vụ, du lịch, hàng hoá..." className="w-full border rounded-lg px-3 py-2 text-sm" />
          <textarea value={aboutText} onChange={(e) => setAboutText(e.target.value)} rows={3}
            placeholder="Giới thiệu ngắn" className="w-full border rounded-lg px-3 py-2 text-sm resize-none" />

          <div>
            <input value={desiredDomain} onChange={(e) => setDesiredDomain(e.target.value)}
              placeholder="Nhập địa chỉ web" className="w-full border rounded-lg px-3 py-2 text-sm" />
            <p className="text-xs text-gray-400 mt-1">
              Ghi chú: Nhập địa chỉ trang web mong muốn, dulichheu.com, phohanoi.vn...
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Upload ảnh tạo demo web</label>
            <label className="flex items-center justify-center gap-2 w-full border border-dashed rounded-lg px-3 py-4 text-sm text-gray-500 cursor-pointer hover:bg-gray-50">
              <input type="file" accept="image/*" className="hidden"
                onChange={(e) => handleDemoImageChange(e.target.files?.[0] ?? null)} />
              {demoImage ? demoImage.name : "Chọn ảnh từ thiết bị"}
            </label>
            {demoImagePreview && (
              <img src={demoImagePreview} alt="Xem trước ảnh demo"
                className="mt-2 w-full max-h-48 object-cover rounded-lg border" />
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="grid grid-cols-6 gap-2 mb-3">
            {COLOR_PRESETS.map((hex) => (
              <button key={hex} onClick={() => setPrimaryColor(hex)}
                className={`w-9 h-9 rounded-full border-2 ${primaryColor === hex ? "border-black" : "border-transparent"}`}
                style={{ backgroundColor: hex }} />
            ))}
          </div>
          <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-full h-10 rounded-lg border" />
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          {publishedUrl ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold mb-1">Đã xuất bản!</p>
              <a href={publishedUrl} target="_blank" className="text-sm text-indigo-600 underline">{publishedUrl}</a>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500">
                Tên miền dự kiến: <strong>{slugify(brandName)}.{ROOT_DOMAIN}</strong>
              </p>
              <button onClick={handlePublish} disabled={isPending}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-white"
                style={{ backgroundColor: primaryColor }}>
                {isPending ? "Đang xuất bản..." : "Xuất bản website"}
              </button>
            </>
          )}
        </div>
      )}

      <div className="flex gap-2 mt-6">
        {step > 0 && !publishedUrl && (
          <button onClick={() => setStep((s) => s - 1)} className="flex items-center gap-1 px-3 py-2 rounded-lg border text-sm text-gray-500">
            <ChevronLeft size={16} /> Quay lại
          </button>
        )}
        {step < 3 && (
          <button onClick={handleNext} disabled={!canNext || isPending}
            className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold disabled:opacity-40">
            {isPending ? "Đang lưu..." : "Tiếp tục"} <ChevronRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
