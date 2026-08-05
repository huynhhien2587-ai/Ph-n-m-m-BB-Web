import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-3xl font-bold">Website Builder</h1>
      <p className="text-gray-500 max-w-md">
        Tạo website riêng cho cửa hàng của bạn chỉ trong vài bước — có tên miền phụ riêng, giỏ hàng và thanh toán.
      </p>
      <Link
        href="/create"
        className="px-6 py-3 rounded-lg bg-indigo-600 text-white font-semibold"
      >
        Tạo website ngay
      </Link>
    </main>
  );
}
