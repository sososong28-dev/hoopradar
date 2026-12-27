import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Activity, BarChart3, Database, Gamepad2, Home, Radar, Target } from "lucide-react";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./styles.css";

export const metadata: Metadata = {
  title: "HoopRadar 篮球雷达",
  description: "个人篮球训练记录、投篮热区分析与 NBA 信息收集网站",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "HoopRadar", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/game", label: "游戏", icon: Gamepad2 },
  { href: "/sessions", label: "训练", icon: Target },
  { href: "/analysis", label: "分析", icon: BarChart3 },
  { href: "/nba", label: "NBA", icon: Radar },
  { href: "/learn", label: "学习", icon: Activity },
  { href: "/admin", label: "后台", icon: Database },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ServiceWorkerRegister />
        <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-orange-500 text-slate-950">
                <Radar size={20} strokeWidth={3} />
              </span>
              <span>
                <strong className="block text-base font-black tracking-normal text-white">HoopRadar</strong>
                <span className="block text-xs text-slate-400">篮球雷达</span>
              </span>
            </Link>
            <nav className="hidden items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className="nav-link">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-5 md:pt-8">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t border-white/10 bg-slate-950/95 px-1 py-2 backdrop-blur-xl md:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="mobile-nav-link">
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </body>
    </html>
  );
}
