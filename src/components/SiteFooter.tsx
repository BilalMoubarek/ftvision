'use client';

import Link from 'next/link';
import { Shield, FileText, Cookie, Scale, Send, Camera } from 'lucide-react';
import AdminContactButton from '@/components/AdminContactButton';

export default function SiteFooter() {
return (
<footer className="mt-14 border-t border-slate-800/90 bg-[#070b14] text-slate-300" dir="rtl">
  <div className="max-w-[1520px] mx-auto px-4 py-8 space-y-6">
    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-800/70 pb-6">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-orange-600 to-amber-400 text-slate-950 font-black text-sm flex items-center justify-center">
            F
          </span>
          <span className="text-white font-black tracking-wide text-base">FTVISION</span>
        </div>
        <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
          منصة عرض وفهرسة معلومات الأفلام والمسلسلات والأنمي. لا تستضيف FTVision أي ملفات فيديو على خوادمها الخاصة، وتعتمد على واجهات ومصادر خارجية لعرض البيانات والروابط.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
        <a
          href="https://t.me/mr_spy_404"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 hover:bg-sky-500 hover:text-slate-950 transition"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Telegram</span>
        </a>
        <a
          href="https://www.instagram.com/mr.s.py_/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-500/10 border border-pink-500/30 text-pink-400 hover:bg-pink-500 hover:text-slate-950 transition"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Instagram</span>
        </a>
        <AdminContactButton />
      </div>
    </div>

    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-1">
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <Link href="/terms" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-orange-500/60 hover:text-orange-400 transition">
          <FileText className="w-3.5 h-3.5 text-orange-400" />
          <span>الشروط والأحكام</span>
        </Link>
        <Link href="/privacy" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-orange-500/60 hover:text-orange-400 transition">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span>سياسة الخصوصية</span>
        </Link>
        <Link href="/cookies" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-orange-500/60 hover:text-orange-400 transition">
          <Cookie className="w-3.5 h-3.5 text-amber-400" />
          <span>ملفات تعريف الارتباط</span>
        </Link>
        <Link href="/dmca" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-orange-500/60 hover:text-orange-400 transition">
          <Scale className="w-3.5 h-3.5 text-sky-400" />
          <span>إخلاء المسؤولية و DMCA</span>
        </Link>
      </div>

      <div className="text-xs text-slate-400 text-right md:text-left space-y-0.5">
        <p>
          © {new Date().getFullYear()} <span className="text-white font-bold">FTVision</span> — جميع الحقوق محفوظة للمنصة.
        </p>
        <p className="text-[11px] text-slate-500">
          باستخدامك للمنصة فإنك توافق على البنود القانونية وسياسة الاستخدام المعلنة.
        </p>
      </div>
    </div>
  </div>
</footer>
);
}
