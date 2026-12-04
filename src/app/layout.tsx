import './globals.css';
import Navbar from '@/components/Navbar';
import NoticeBar from '@/components/NoticeBar';
import FaviconController from '@/components/FaviconController';
import AdminContactButton from '@/components/AdminContactButton';
import SiteFooter from '@/components/SiteFooter';
import AdsController from '@/components/AdsController';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata, Viewport } from 'next';

export const viewport: Viewport = {
  themeColor: '#dc2626',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export const metadata = {
  title: "FTVision — أفلام، مسلسلات وأنمي",
  description: "منصة عرض وفهرسة معلومات الأفلام والمسلسلات والأنمي عبر واجهات ومصادر خارجية.",
  verification: {
    google: "LnYmxJBL5DqLXN_ogRXetBbbTn0YCVcmGVi1SDXh_MQ",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <body className="bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans antialiased" suppressHydrationWarning>
        <FaviconController />
        <AdsController />
        <NoticeBar />
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
<Analytics />
        <SpeedInsights />
            <SiteFooter />
      </body>
    </html>
  );
}
