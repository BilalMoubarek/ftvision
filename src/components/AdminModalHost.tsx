'use client';

function getDeadServersList(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem("ftvision_dead_servers") || "[]");
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

function saveFastestServerIndex(results: Array<{ index?: number; latencyMs?: number; ok?: boolean }>) {
  if (typeof window === "undefined" || !Array.isArray(results)) return;
  const connected = results.filter((r) => r && r.ok !== false && typeof r.latencyMs === "number" && r.latencyMs > 0);
  if (connected.length === 0) return;
  connected.sort((a, b) => Number(a.latencyMs) - Number(b.latencyMs));
  const bestIdx = typeof connected[0].index === "number" ? connected[0].index : 0;
  try {
    localStorage.setItem("ftvision_fastest_server_idx", String(bestIdx));
  } catch {}
}

import { useState, useEffect, useCallback } from 'react';
import {
  Lock, Save, ShieldCheck, Megaphone, Tv, DollarSign,
  Server, LayoutDashboard, Search, RefreshCw, CheckCircle2,
  AlertCircle, Sliders, Eye, Palette, Globe, Code, MessageSquare, Trash2, Check, LogOut, ToggleLeft, Download, RotateCcw, AlertTriangle
} from 'lucide-react';
import {
  CONTACT_STORAGE_KEY,
  MESSAGES_STORAGE_KEY,
  ContactSettings,
  VisitorMessage,
  DEFAULT_CONTACT_SETTINGS,
  getStoredContactSettings,
  getStoredVisitorMessages,
} from '@/components/AdminContactButton';
import { runServerStatusUpdate } from "@/lib/handleServerStatus";

interface TmdbSearchItem {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  media_type?: string;
}

interface SupabaseServerReport {
  title?: string;
  message?: string;
  movie_id?: string;
  user_email?: string;
  id: number;
  media_type: string | null;
  media_id: string | null;
  season: number | null;
  episode: number | null;
  reason: string | null;
  created_at: string;
}

const ADMIN_PASS = 'bilal123';

const QUICK_CHECK_SERVERS = [
  { id: "1", name: "VidLink Pro", url: "https://vidlink.pro" },
  { id: "2", name: "VidSrc ME", url: "https://vidsrc.me" },
  { id: "3", name: "VidSrc XYZ", url: "https://vidsrc.xyz" },
  { id: "4", name: "EmbedSu", url: "https://embed.su" },
];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export default function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);

  const [tmdbQuery, setTmdbQuery] = useState("");
  const [tmdbType, setTmdbType] = useState<"movie" | "tv">("movie");
  const [tmdbResults, setTmdbResults] = useState<Array<{ id: number; title?: string; name?: string; poster_path?: string; release_date?: string; first_air_date?: string }>>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);

  const [serverPingMap, setServerPingMap] = useState<Record<string, { ok: boolean; ms: number } | "checking">>({});
  const [supabaseReports, setSupabaseReports] = useState<SupabaseServerReport[]>([]);
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);
  const [loadingSupabase, setLoadingSupabase] = useState(false);
const loadSupabaseData = useCallback(async () => {
    setLoadingSupabase(true);
    try {
      const res = await fetch("/api/admin-data", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.reports)) setSupabaseReports(data.reports);
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
    } finally {
      setLoadingSupabase(false);
    }
  }, []);

  const updateServerStatus = async (
    reportId: string | number | null | undefined,
    movieId: string | number | null | undefined,
    serverName: string | null | undefined,
    nextStatus: "disabled" | "resolved"
  ) => {
    const res = await fetch("/api/admin/reports/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: reportId ?? null,
        movie_id: movieId ? String(movieId) : null,
        server_name: serverName ? String(serverName) : null,
        status: nextStatus,
      }),
    });
    if (res.ok) {
      setSupabaseReports((prev: any[]) =>
        prev.map((item: any) =>
          (reportId && String(item?.id) === String(reportId)) ||
          (movieId &&
            String(item?.movie_id ?? item?.media_id ?? "") === String(movieId) &&
            String(item?.server_name ?? item?.title ?? "") === String(serverName))
            ? { ...item, status: nextStatus }
            : item
        )
      );
    }
  };

  const handleCheckServers = async () => {
    const nextChecking: Record<string, { ok: boolean; ms: number } | "checking"> = {};
    QUICK_CHECK_SERVERS.forEach((srv) => {
      nextChecking[srv.id] = "checking";
    });
    setServerPingMap(nextChecking);

    await Promise.all(
      QUICK_CHECK_SERVERS.map(async (srv) => {
        const start = performance.now();
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 4500);
        try {
          await fetch(srv.url, { mode: "no-cors", cache: "no-store", signal: ctrl.signal });
          clearTimeout(tid);
          setServerPingMap((prev) => ({
            ...prev,
            [srv.id]: { ok: true, ms: Math.round(performance.now() - start) },
          }));
        } catch {
          clearTimeout(tid);
          setServerPingMap((prev) => ({
            ...prev,
            [srv.id]: { ok: false, ms: Math.round(performance.now() - start) },
          }));
        }
      })
    );
    loadSupabaseData();
  };

  const [passcode, setPasscode] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<'stats' | 'messages' | 'servers' | 'sections' | 'content' | 'branding' | 'ads' | 'tmdb'>('stats');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [contactSavedSuccess, setContactSavedSuccess] = useState(false);

  const [siteName, setSiteName] = useState('FTVISION');
  const [siteDesc, setSiteDesc] = useState('منصة FTVision لمشاهدة أحدث الأنميات والأفلام بجودة عالية وسيرفرات سريعة.');
  const [siteFavicon, setSiteFavicon] = useState('');
  const [noticeText, setNoticeText] = useState('');
  const [noticeColor, setNoticeColor] = useState('red');
  const [heroId, setHeroId] = useState('');
  const [heroType, setHeroType] = useState('movie');

  const [popunderAds, setPopunderAds] = useState(false);
  const [bannerAds, setBannerAds] = useState(false);
  const [monetagTag, setMonetagTag] = useState('');

  const [defaultServer, setDefaultServer] = useState('1');
  const [fallbackTimeout, setFallbackTimeout] = useState('9');

  const [showMoviesSection, setShowMoviesSection] = useState(true);
  const [showSeriesSection, setShowSeriesSection] = useState(true);
  const [showAnimeSection, setShowAnimeSection] = useState(true);

  const [contactSettings, setContactSettings] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
  const [visitorMessages, setVisitorMessages] = useState<VisitorMessage[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<TmdbSearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [apiStatus, setApiStatus] = useState<'testing' | 'online' | 'offline'>('testing');
  const [savedItemsCount, setSavedItemsCount] = useState(0);

  const loadMessages = () => {
    setVisitorMessages(getStoredVisitorMessages());
  };

  useEffect(() => {
    setSiteName(localStorage.getItem('ftvision_site_name') || 'FTVISION');
    setSiteDesc(localStorage.getItem('ftvision_site_desc') || 'منصة FTVision لمشاهدة أحدث الأنميات والأفلام بجودة عالية وسيرفرات سريعة.');
    setSiteFavicon(localStorage.getItem('ftvision_site_favicon') || '');
    setNoticeText(localStorage.getItem('ftvision_notice') || 'مرحباً بكم في FTVision! أحدث الأنميات والأفلام مترجمة بجودة عالية.');
    setNoticeColor(localStorage.getItem('ftvision_notice_color') || 'red');
    setHeroId(localStorage.getItem('ftvision_hero_id') || '37854');
    setHeroType(localStorage.getItem('ftvision_hero_type') || 'tv');

    setPopunderAds(localStorage.getItem('ftvision_ads_popunder') === 'true');
    setBannerAds(localStorage.getItem('ftvision_ads_banner') === 'true');
    setMonetagTag(localStorage.getItem('ftvision_monetag_tag') || '');

    setDefaultServer(localStorage.getItem('ftvision_default_server') || '1');
    setFallbackTimeout(localStorage.getItem('ftvision_fallback_timeout') || '9');

    setShowMoviesSection(localStorage.getItem('ftvision_show_movies') !== 'false');
    setShowSeriesSection(localStorage.getItem('ftvision_show_series') !== 'false');
    setShowAnimeSection(localStorage.getItem('ftvision_show_anime') !== 'false');

    setContactSettings(getStoredContactSettings());
    loadMessages();
    loadSupabaseData();

    try {
      const watchlist = JSON.parse(localStorage.getItem('ftvision_watchlist') || '[]');
      setSavedItemsCount(Array.isArray(watchlist) ? watchlist.length : 0);
    } catch {
      setSavedItemsCount(0);
    }

    checkApiConnection();

    const handleMsgEvent = () => loadMessages();
    window.addEventListener('storage', handleMsgEvent);
    window.addEventListener('FTVision-messages-updated', handleMsgEvent);
    return () => {
      window.removeEventListener('storage', handleMsgEvent);
      window.removeEventListener('FTVision-messages-updated', handleMsgEvent);
    };
  }, [loadSupabaseData]);

  const checkApiConnection = async () => {
    setApiStatus('testing');
    try {
      const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
      if (!apiKey) {
        setApiStatus('offline');
        return;
      }
      const res = await fetch(`https://api.themoviedb.org/3/configuration?api_key=${apiKey}`);
      if (res.ok) setApiStatus('online');
      else setApiStatus('offline');
    } catch {
      setApiStatus('offline');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === ADMIN_PASS) {
      setAuthenticated(true);
      setLoginError('');
      setPasscode('');
    } else {
      setLoginError('رمز المرور غير صحيح، حاول مرة أخرى.');
    }
  };

  const handleSaveAll = () => {
    localStorage.setItem('ftvision_site_name', siteName);
    localStorage.setItem('ftvision_site_desc', siteDesc);
    localStorage.setItem('ftvision_site_favicon', siteFavicon);
    localStorage.setItem('ftvision_notice', noticeText);
    localStorage.setItem('ftvision_notice_color', noticeColor);
    localStorage.setItem('ftvision_hero_id', heroId);
    localStorage.setItem('ftvision_hero_type', heroType);
    localStorage.setItem('ftvision_ads_popunder', popunderAds.toString());
    localStorage.setItem('ftvision_ads_banner', bannerAds.toString());
    localStorage.setItem('ftvision_monetag_tag', monetagTag);
    localStorage.setItem('ftvision_default_server', defaultServer);
    localStorage.setItem('ftvision_fallback_timeout', fallbackTimeout);

    localStorage.setItem('ftvision_show_movies', showMoviesSection.toString());
    localStorage.setItem('ftvision_show_series', showSeriesSection.toString());
    localStorage.setItem('ftvision_show_anime', showAnimeSection.toString());

    localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(contactSettings));
    window.dispatchEvent(new Event('FTVision-contact-updated'));
    window.dispatchEvent(new Event('storage'));

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
    }, 2500);
  };

  const exportBackup = () => {
    const data: Record<string, string | null> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ftvision_')) {
        data[key] = localStorage.getItem(key);
      }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FTVision-settings-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAllSettings = () => {
    if (confirm('هل أنت تأكد من إعادة ضبط جميع الإعدادات للوضع الافتراضي؟')) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('ftvision_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      window.location.reload();
    }
  };

  const saveContactSettings = (e: React.FormEvent) => {
    e.preventDefault();
    window.localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(contactSettings));
    window.dispatchEvent(new Event('FTVision-contact-updated'));
    setContactSavedSuccess(true);
    setTimeout(() => setContactSavedSuccess(false), 2000);
  };

  const toggleReadMessage = (id: string) => {
    const updated = visitorMessages.map((m) =>
      m.id === id ? { ...m, read: !m.read } : m
    );
    setVisitorMessages(updated);
    window.localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(updated));
  };

  const deleteMessage = (id: string) => {
    const updated = visitorMessages.filter((m) => m.id !== id);
    setVisitorMessages(updated);
    window.localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(updated));
  };

  const handleTmdbSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
      if (!apiKey) return;
      const res = await fetch(
        `https://api.themoviedb.org/3/search/multi?api_key=${apiKey}&query=${encodeURIComponent(searchQuery)}&language=en-US`
      );
      const data = await res.json();
      setSearchResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const unreadCount = visitorMessages.filter((m) => !m.read).length;

  if (!authenticated) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-4" dir="rtl">
        <form onSubmit={handleLogin} className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl max-w-sm w-full space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-red-600/15 text-red-500 rounded-2xl flex items-center justify-center mx-auto border border-red-600/30">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-white">لوحة تحكم FTVision</h1>
            <p className="text-xs text-zinc-400">أدخل رمز المرور للوصول إلى إعدادات المنصة</p>
          </div>

          <div className="space-y-2">
            <input
              type="password"
              placeholder="رمز المرور..."
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (loginError) setLoginError('');
              }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition"
            />
            {loginError && (
              <p className="text-xs text-red-400 font-semibold">{loginError}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-3 rounded-xl transition text-xs shadow-lg shadow-red-600/25 cursor-pointer"
          >
            دخول لوحة التحكم
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 text-white" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-600/15 border border-red-600/30 rounded-2xl text-red-500">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">مركز التحكم (FTVision Admin)</h1>
            <p className="text-xs text-zinc-400">إدارة الأقسام، المشغل، السيرفرات الحية، والرسائل والبلاغات</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={loadSupabaseData}
            disabled={loadingSupabase}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs px-3 py-2.5 rounded-xl transition flex items-center gap-1 cursor-pointer border border-zinc-700"
            title="تحديث بيانات Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSupabase ? 'animate-spin' : ''}`} />
            <span>Supabase</span>
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-red-600/25 cursor-pointer"
          >
            <Save className="w-4 h-4" /> حفظ التغييرات
          </button>
          <button
            type="button"
            onClick={exportBackup}
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs px-3 py-2.5 rounded-xl transition flex items-center gap-1 cursor-pointer border border-zinc-700"
            title="تصدير النسخة الاحتياطية"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير</span>
          </button>
          <button
            type="button"
            onClick={resetAllSettings}
            className="bg-zinc-900 hover:bg-red-950/40 text-zinc-400 hover:text-red-400 text-xs px-3 py-2.5 rounded-xl transition flex items-center gap-1 cursor-pointer border border-zinc-800"
            title="إعادة ضبط الإعدادات"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAuthenticated(false)}
            className="text-xs text-zinc-300 hover:text-white bg-zinc-900 border border-zinc-800 px-3 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs p-4 rounded-xl text-center font-bold flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> تم حفظ كافة التغييرات وتطبيقها مباشرة!
        </div>
      )}

      <div className="flex border-b border-zinc-800 overflow-x-auto gap-2">
        {[
          { id: 'stats', label: 'حالة النظام', icon: LayoutDashboard },
          { id: 'messages', label: 'الرسائل والبلاغات', icon: MessageSquare, badge: unreadCount + supabaseReports.length },
          { id: 'servers', label: 'حالة السيرفرات الحية', icon: Server },
          { id: 'sections', label: 'تحكم الأقسام', icon: ToggleLeft },
          { id: 'content', label: 'التنبيهات والهيرو', icon: Megaphone },
          { id: 'branding', label: 'الهوية والفافيكون', icon: Palette },
          { id: 'ads', label: 'الإعلانات', icon: DollarSign },
          { id: 'tmdb', label: 'بحث TMDB', icon: Search },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as typeof activeTab);
                if (tab.id === 'messages' || tab.id === 'servers') {
                  loadMessages();
                  loadSupabaseData();
                }
              }}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                active ? 'border-red-500 text-red-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-black">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-400">اتصال TMDB API</span>
              {apiStatus === 'online' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-400 animate-pulse" />
              )}
            </div>
            <div className="text-xl font-black text-white">
              {apiStatus === 'online' ? 'متصل وجاهز' : apiStatus === 'testing' ? 'جاري الفحص...' : 'تحقق من المفتاح أو الشبكة'}
            </div>
            <button
              type="button"
              onClick={checkApiConnection}
              className="text-[11px] text-red-400 font-bold flex items-center gap-1 hover:underline pt-2 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> إعادة الفحص
            </button>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-2">
            <span className="text-xs font-bold text-zinc-400">الرسائل والبلاغات</span>
            <div className="text-3xl font-black text-white">
              {unreadCount} <span className="text-sm font-normal text-zinc-400">رسائل</span> | {supabaseReports.length} <span className="text-sm font-normal text-zinc-400">بلاغات</span>
            </div>
            <p className="text-[11px] text-zinc-500">
              إجمالي الرسائل: {visitorMessages.length} | المفضلة: {savedItemsCount}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-2">
            <span className="text-xs font-bold text-zinc-400">السيرفرات الحية (Supabase)</span>
            <div className="text-xl font-black text-emerald-400">
            </div>
            <p className="text-[11px] text-zinc-500">مراقب مستمر من Nodaroo worker</p>
          </div>
        </div>
      )}

      {activeTab === 'servers' && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
              </h3>
              <button
                type="button"
                onClick={loadSupabaseData}
                className="text-xs text-zinc-300 hover:text-white flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSupabase ? 'animate-spin' : ''}`} /> تحديث البيانات
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
              <table className="w-full text-xs text-right">
                <thead className="bg-zinc-900 text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="p-3">اسم السيرفر</th>
                    <th className="p-3">الحالة</th>
                    <th className="p-3">كود HTTP</th>
                    <th className="p-3">آخر فحص</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                    </tbody>
              </table>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-red-500" /> اختيار السيرفر الافتراضي للبث
            </h3>

            <div className="space-y-3">
              {[
                { id: '1', name: 'VidLink Pro' },
                { id: '2', name: 'VidSrc ME' },
                { id: '3', name: 'VidSrc XYZ' },
                { id: '4', name: 'EmbedSu' },
              ].map((srv) => (
                <label key={srv.id} className="flex items-center gap-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800/80 cursor-pointer hover:border-zinc-700">
                  <input
                    type="radio"
                    name="defaultServer"
                    value={srv.id}
                    checked={defaultServer === srv.id}
                    onChange={(e) => setDefaultServer(e.target.value)}
                    className="accent-red-600 w-4 h-4"
                  />
                  <span className="text-xs font-bold text-zinc-200">{srv.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-red-500" /> مهلة التحويل التلقائي للسيرفر (Auto-Fallback Timeout)
            </h3>
            <p className="text-xs text-zinc-400">حدد الوقت بالثواني قبل التحويل للسيرفر الموالي في حالة التأخر:</p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="3"
                max="30"
                value={fallbackTimeout}
                onChange={(e) => setFallbackTimeout(e.target.value)}
                className="w-28 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-red-500"
              />
              <span className="text-xs text-zinc-400 font-bold">ثواني (الافتراضي: 9 ثواني)</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> بلاغات السيرفرات المتوقفة (public.reports)
              </h3>
              <button
                type="button"
                onClick={loadSupabaseData}
                className="text-xs text-zinc-300 hover:text-white flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSupabase ? 'animate-spin' : ''}`} /> تحديث
              </button>
            </div>

            {supabaseReports.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center bg-zinc-950 rounded-xl border border-zinc-800">
                لا توجد بلاغات مسجلة فـ Supabase حالياً.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {supabaseReports.map((rep) => (
                  <div key={rep.id} className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-red-400">{(rep as any).server_name || rep.title}</span>
                      <span className={`ml-2 px-2 py-0.5 rounded text-[10px] font-bold ${(rep as any).status === "disabled" ? "bg-red-500/20 text-red-300" : (rep as any).status === "resolved" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                        {(rep as any).status === "disabled" ? "خارج الخدمة" : (rep as any).status === "resolved" ? "تم الإرجاع" : "بلاغ جديد"}
                      </span>
                      <span className="text-zinc-400 mx-2">•</span>
                      <span className="text-zinc-200">
                        {rep.media_type || '-'} / {rep.media_id || '-'}
                        {rep.media_type === 'tv' ? ` (S${rep.season || 1}E${rep.episode || 1})` : ''}
                      </span>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{rep.reason || 'User reported issue'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          void runServerStatusUpdate({ report: { ...(rep as any), movie_id: (rep as any).movie_id || rep.media_id, server_name: (rep as any).server_name || rep.title }, nextStatus: "disabled", setSupabaseReports: setSupabaseReports as any, setUpdatingReportId });
                        }}
                        className="relative z-10 pointer-events-auto px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 text-[11px] font-semibold cursor-pointer"
                      >
                        خارج الخدمة
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          void runServerStatusUpdate({ report: { ...(rep as any), movie_id: (rep as any).movie_id || rep.media_id, server_name: (rep as any).server_name || rep.title }, nextStatus: "resolved", setSupabaseReports: setSupabaseReports as any, setUpdatingReportId });
                        }}
                        className="relative z-10 pointer-events-auto px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold cursor-pointer"
                      >
                        إرجاع للخدمة
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          void (async () => {
  try {
    const sbUrl = typeof SUPABASE_URL === "string" && SUPABASE_URL ? SUPABASE_URL : (process.env.NEXT_PUBLIC_SUPABASE_URL || "");
    const sbKey = typeof SUPABASE_KEY === "string" && SUPABASE_KEY ? SUPABASE_KEY : (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "");
    if (sbUrl && sbKey) {
      const res = await fetch(`${sbUrl.replace(/\/+$/, "")}/rest/v1/reports?id=eq.${encodeURIComponent(String(rep.id))}`, {
        method: "DELETE",
        headers: {
          apikey: sbKey,
          Authorization: `Bearer ${sbKey}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
      });
      if (!res.ok) {
        console.error("Failed to delete report:", res.status);
        return;
      }
    }
    setSupabaseReports((prev: any[]) => prev.filter((item) => String(item.id) !== String(rep.id)));
  } catch (err) {
    console.error("Delete report error:", err);
  }
})();
                        }}
                        className="relative z-10 pointer-events-auto px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-red-950/60 text-zinc-300 hover:text-red-300 border border-zinc-700 hover:border-red-500/30 text-[11px] font-semibold cursor-pointer"
                      >
                        حذف
                      </button>
                      <span className="text-[10px] text-zinc-500">{rep.created_at}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-red-500" /> الرسائل والإبلاغات الواردة من الموقع
              </h3>
              <button
                type="button"
                onClick={loadMessages}
                className="text-xs text-zinc-300 hover:text-white flex items-center gap-1 bg-zinc-800 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> تحديث
              </button>
            </div>

            {visitorMessages.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center">
                لا توجد رسائل واردة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {visitorMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      msg.read
                        ? 'bg-zinc-950/60 border-zinc-800/70 opacity-75'
                        : 'bg-zinc-950 border-red-500/30'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-red-400">{msg.topic}</span>
                        {!msg.read && (
                          <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded-full font-black">
                            جديد
                          </span>
                        )}
                        <span className="text-[11px] text-zinc-500">{msg.createdAt}</span>
                        <span className="text-[11px] text-zinc-500">• {msg.page}</span>
                      </div>
                      <p className="text-xs text-zinc-100 whitespace-pre-wrap">{msg.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleReadMessage(msg.id)}
                        className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {msg.read ? 'غير مقروء' : 'تمت القراءة'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMessage(msg.id)}
                        className="text-xs bg-red-950/70 hover:bg-red-900 text-red-300 px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={saveContactSettings}
            className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">
                إعدادات زر التواصل السريع
              </span>
              <input
                type="checkbox"
                checked={contactSettings.showContactButton}
                onChange={(e) =>
                  setContactSettings({
                    ...contactSettings,
                    showContactButton: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-red-600 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">نص الزر</label>
                <input
                  type="text"
                  value={contactSettings.contactLabel}
                  onChange={(e) =>
                    setContactSettings({
                      ...contactSettings,
                      contactLabel: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">رابط مباشر اختياري (Contact URL)</label>
                <input
                  type="text"
                  value={contactSettings.contactUrl}
                  onChange={(e) =>
                    setContactSettings({
                      ...contactSettings,
                      contactUrl: e.target.value,
                    })
                  }
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-black text-white hover:bg-red-500 cursor-pointer"
              >
                حفظ إعدادات الزر
              </button>
              {contactSavedSuccess && (
                <span className="text-xs text-emerald-400 font-bold">تم الحفظ!</span>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === 'sections' && (
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-6">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ToggleLeft className="w-4 h-4 text-red-500" /> إظهار / إخفاء الأقسام الرئيسية فـ الصفحة الأولى
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-zinc-950 rounded-xl border border-zinc-800">
              <span className="text-xs font-bold text-zinc-200">قسم الأفلام (Movies Section)</span>
              <input
                type="checkbox"
                checked={showMoviesSection}
                onChange={(e) => setShowMoviesSection(e.target.checked)}
                className="w-5 h-5 accent-red-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 bg-zinc-950 rounded-xl border border-zinc-800">
              <span className="text-xs font-bold text-zinc-200">قسم المسلسلات (Series Section)</span>
              <input
                type="checkbox"
                checked={showSeriesSection}
                onChange={(e) => setShowSeriesSection(e.target.checked)}
                className="w-5 h-5 accent-red-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 bg-zinc-950 rounded-xl border border-zinc-800">
              <span className="text-xs font-bold text-zinc-200">قسم الأنمي (Anime Section)</span>
              <input
                type="checkbox"
                checked={showAnimeSection}
                onChange={(e) => setShowAnimeSection(e.target.checked)}
                className="w-5 h-5 accent-red-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'branding' && (
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-red-500" /> اسم المنصة والشعار
          </h3>

          <div className="space-y-2">
            <label className="text-xs text-zinc-400 font-semibold">اسم المنصة:</label>
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-zinc-400 font-semibold">رابط الفافيكون (Favicon URL):</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={siteFavicon}
                onChange={(e) => setSiteFavicon(e.target.value)}
                placeholder="https://..."
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
              />
              {siteFavicon && (
                <img src={siteFavicon} alt="Favicon Preview" className="w-10 h-10 object-contain rounded-lg border border-zinc-800 bg-black p-1" />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-zinc-400 font-semibold">وصف الموقع (Meta Description):</label>
            <textarea
              rows={3}
              value={siteDesc}
              onChange={(e) => setSiteDesc(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>
        </div>
      )}

      {activeTab === 'content' && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-red-500" /> شريط التنبيه العلوي
            </h3>

            <div className="space-y-2">
              <label className="text-xs text-zinc-400 font-semibold">نص الإعلان العلوي:</label>
              <input
                type="text"
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-400 font-semibold">لون الشريط:</label>
              <select
                value={noticeColor}
                onChange={(e) => setNoticeColor(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
              >
                <option value="red">أحمر (FTVision)</option>
                <option value="amber">ذهبي</option>
                <option value="slate">داكن</option>
              </select>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Tv className="w-4 h-4 text-red-500" /> TMDB ID للعمل المميز في الهيرو
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 font-semibold">TMDB ID:</label>
                <input
                  type="text"
                  value={heroId}
                  onChange={(e) => setHeroId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-zinc-400 font-semibold">نوع العمل:</label>
                <select
                  value={heroType}
                  onChange={(e) => setHeroType(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="tv">أنمي / مسلسل (TV)</option>
                  <option value="movie">فيلم (Movie)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ads' && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" /> إعلانات Pop-under
              </h3>
              <p className="text-xs text-zinc-400">تفعيل أو تعطيل نافذة Pop-under.</p>
            </div>
            <input
              type="checkbox"
              checked={popunderAds}
              onChange={(e) => setPopunderAds(e.target.checked)}
              className="w-5 h-5 accent-red-600 rounded cursor-pointer"
            />
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-400" /> إعلانات Banner
              </h3>
              <p className="text-xs text-zinc-400">تفعيل أو تعطيل البانرات الإعلانية.</p>
            </div>
            <input
              type="checkbox"
              checked={bannerAds}
              onChange={(e) => setBannerAds(e.target.checked)}
              className="w-5 h-5 accent-red-600 rounded cursor-pointer"
            />
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Code className="w-4 h-4 text-amber-400" /> Monetag Script Tag
            </h3>
            <textarea
              rows={4}
              value={monetagTag}
              onChange={(e) => setMonetagTag(e.target.value)}
              placeholder="ضع كود Monetag Script هنا..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-zinc-300 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>
      )}

      {activeTab === 'tmdb' && (
        <div className="space-y-6">
          <form onSubmit={handleTmdbSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movie or TV show (EN) to get TMDB ID..."
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-red-500"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-6 py-3 rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>بحث</span>
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto p-1">
              {searchResults.map((item) => (
                <div key={`${item.media_type || 'item'}-${item.id}`} className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.poster_path ? `https://image.tmdb.org/t/p/w92${item.poster_path}` : 'https://via.placeholder.com/92x138'}
                      alt={item.title || item.name || 'Poster'}
                      className="w-10 h-14 object-cover rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">{item.title || item.name}</h4>
                      <p className="text-[10px] text-zinc-400">
                        ID: <span className="text-red-400 font-mono font-bold">{item.id}</span> | النوع: {item.media_type || 'movie'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setHeroId(item.id.toString());
                      setHeroType(item.media_type === 'tv' ? 'tv' : 'movie');
                      setActiveTab('content');
                    }}
                    className="text-[10px] bg-zinc-800 hover:bg-red-600 hover:text-white text-zinc-200 font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" /> اختيار كـ Hero
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
