'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, Home, Sparkles, Film, Tv, LayoutGrid, Compass, Heart, X } from 'lucide-react';
import AdminDashboard from '@/components/AdminModalHost';

function NavbarContent() {
const pathname = usePathname();
const searchParams = useSearchParams();
const router = useRouter();

const urlQuery = pathname === '/search' ? (searchParams.get('q') ?? '') : '';
const [query, setQuery] = useState(urlQuery);
const [adminOpen, setAdminOpen] = useState(false);

useEffect(() => {
setQuery(pathname === '/search' ? (searchParams.get('q') ?? '') : '');
}, [pathname, searchParams]);

useEffect(() => {
const onKeyDown = (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'x') {
    e.preventDefault();
    setAdminOpen((prev) => !prev);
  } else if (e.key === 'Escape') {
    setAdminOpen(false);
  }
};
window.addEventListener('keydown', onKeyDown);
return () => window.removeEventListener('keydown', onKeyDown);
}, []);

useEffect(() => {
if (pathname !== '/search') return;
const trimmed = query.trim();
const currentQ = (searchParams.get('q') ?? '').trim();
if (trimmed === currentQ) return;

const timer = setTimeout(() => {
  if (!trimmed) {
    router.replace('/search');
  } else {
    router.replace(`/search?q=${encodeURIComponent(trimmed)}`);
  }
}, 300);

return () => clearTimeout(timer);
}, [query, pathname, searchParams, router]);

const handleChange = (value: string) => {
setQuery(value);
const trimmed = value.trim();
if (trimmed && pathname !== '/search') {
  router.push(`/search?q=${encodeURIComponent(trimmed)}`);
}
};

const handleSubmit = (e: React.FormEvent) => {
e.preventDefault();
const trimmed = query.trim();
if (!trimmed) {
  router.push(pathname === '/search' ? '/search' : '/');
  return;
}
router.push(`/search?q=${encodeURIComponent(trimmed)}`);
};

const handleClear = () => {
setQuery('');
if (pathname === '/search') {
  router.replace('/search');
}
};

return (
<>
  <header className="w-full bg-[#090d16]/90 backdrop-blur-xl border-b border-slate-800/80 sticky top-0 z-40" dir="rtl">
    <div className="max-w-[1520px] mx-auto px-4 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-5 min-w-0">
        <Link href="/" onClick={() => setQuery('')} className="flex items-center gap-2.5 shrink-0 group">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-400 text-slate-950 font-black text-xl flex items-center justify-center shadow-lg shadow-orange-500/25 group-hover:scale-105 transition">
            F
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-white font-black text-base tracking-wide">FTVISION</span>
            <span className="text-[10px] font-bold text-orange-400 tracking-widest mt-0.5">STREAM HUB</span>
          </span>
        </Link>

        <nav className="hidden xl:flex items-center gap-4 text-xs font-bold text-slate-300">
          <Link
            href="/"
            onClick={() => setQuery('')}
            className={`flex items-center gap-1.5 transition ${
              pathname === '/' ? 'text-orange-400' : 'hover:text-orange-400'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>الرئيسية</span>
          </Link>
          <Link href="/anime" className="flex items-center gap-1.5 hover:text-orange-400 transition">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>الأنمي</span>
          </Link>
          <Link href="/movies" className="flex items-center gap-1.5 hover:text-orange-400 transition">
            <Film className="w-3.5 h-3.5 text-sky-400" />
            <span>الأفلام</span>
          </Link>
          <Link href="/browse?type=tv" className="flex items-center gap-1.5 hover:text-orange-400 transition">
            <Tv className="w-3.5 h-3.5 text-violet-400" />
            <span>المسلسلات</span>
          </Link>
          <Link href="/browse" className="flex items-center gap-1.5 hover:text-orange-400 transition">
            <LayoutGrid className="w-3.5 h-3.5 text-emerald-400" />
            <span>التصنيفات</span>
          </Link>
          <Link href="/search" className="flex items-center gap-1.5 hover:text-orange-400 transition">
            <Compass className="w-3.5 h-3.5 text-orange-400" />
            <span>استكشاف</span>
          </Link>
          <Link href="/favorites" className="flex items-center gap-1.5 hover:text-rose-400 transition">
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            <span>المفضلة</span>
          </Link>
        </nav>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 max-w-lg">
        <div className="relative flex items-center rounded-2xl bg-[#0f1624]/95 border border-slate-800/90 focus-within:border-orange-500/80 focus-within:ring-2 focus-within:ring-orange-500/20 focus-within:shadow-lg focus-within:shadow-orange-500/10 transition-all duration-200 px-3.5 py-2">
          <Search className="w-4 h-4 text-orange-400/90 shrink-0 ml-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="ابحث عن أنمي أو فيلم..."
            className="w-full bg-transparent text-white placeholder:text-slate-400 text-xs sm:text-sm font-medium outline-none px-1.5"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="مسح البحث"
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/70 transition mr-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            className="mr-2 px-3 py-1 rounded-xl bg-orange-500/15 hover:bg-orange-500 text-orange-300 hover:text-slate-950 text-[11px] font-black transition shrink-0"
          >
            بحث
          </button>
        </div>
      </form>
    </div>
  </header>

  {adminOpen && (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-4 sm:p-8">
      <div className="max-w-6xl mx-auto relative bg-[#090d16] border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => setAdminOpen(false)}
          aria-label="إغلاق لوحة التحكم"
          className="absolute top-4 left-4 z-10 p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
        <AdminDashboard />
      </div>
    </div>
  )}
</>
);
}

export default function Navbar() {
return (
<Suspense fallback={null}>
  <NavbarContent />
</Suspense>
);
}
