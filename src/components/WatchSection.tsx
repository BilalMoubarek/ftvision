'use client';

import React from "react";
import { fetchServerHealth } from "@/lib/supabaseHealth";
import { useEffect, useRef, useState } from 'react';
import { Server, Tv, Play, FastForward, AlertTriangle, CheckCircle2, RefreshCw, Link2 } from 'lucide-react';
import { saveWatchHistory } from '@/components/ContinueWatching';

interface WatchSectionProps {
id: string;
type: "movie" | "tv" | string;
seasons?: any[];
}

const SERVERS = [
{ id: 1, name: 'سيرفر 1 (VidSrc XYZ)' },
{ id: 2, name: 'سيرفر 2 (VidSrc TO)' },
{ id: 3, name: 'سيرفر 3 (VidSrc XYZ)' },
{ id: 4, name: 'سيرفر 4 (VidSrc ME)' },
];
const SERVER_IDS = SERVERS.map((s) => s.id);
const FALLBACK_TIMEOUT_MS = 9000;


function decodeServerUrl(encoded: string): string {
try {
if (!encoded) return "";
if (/^https?:\/\//i.test(encoded)) return encoded;
return atob(encoded);
} catch {
return encoded;
}
}

export default function WatchSection({

id, type, seasons }: WatchSectionProps) {
  const [reloadNonce, setReloadNonce] = React.useState(0);
  
React.useEffect(() => {
let active = true;
fetchServerHealth().then((rows) => {
  if (!active || !Array.isArray(rows)) return;
  const downNames = rows.filter((r) => r && r.is_online === false).map((r) => r.server_name);
  try {
    localStorage.setItem("ftvision_remote_dead_servers", JSON.stringify(downNames));
  } catch {}
});
return () => { active = false; };
}, []);
const isServerMarkedDead = (idx: number) => {
    try {
      const deadList = JSON.parse(localStorage.getItem("ftvision_dead_servers") || "[]");
  const remoteDead = JSON.parse(localStorage.getItem("ftvision_remote_dead_servers") || "[]");
  const buttons = Array.from(document.querySelectorAll("[data-server-index]"));
  const btn = buttons[idx];
  const serverLabel = (btn?.textContent || btn?.getAttribute("data-server-name") || "").trim();
  if (serverLabel && Array.isArray(remoteDead) && remoteDead.includes(serverLabel)) return true;
      return Array.isArray(deadList) && deadList.includes(idx);
    } catch {
      return false;
    }
  };
  const findNextHealthyServerIndex = (fromIdx: number, total: number) => {
    if (total <= 1) return 0;
    for (let offset = 1; offset <= total; offset++) {
      const candidate = (fromIdx + offset) % total;
      if (!isServerMarkedDead(candidate)) return candidate;
    }
    try { localStorage.removeItem("ftvision_dead_servers"); } catch {}
    return (fromIdx + 1) % total;
  };
  const clearServerRetryOnLoad = () => {
    try { window.dispatchEvent(new Event("ftvision_fallback_cleared")); } catch {}
    try {
      const currentIdx = Number(localStorage.getItem("ftvision_last_server_idx") || "0");
      const retries = JSON.parse(localStorage.getItem("ftvision_server_retries") || "{}");
      delete retries[currentIdx];
      localStorage.setItem("ftvision_server_retries", JSON.stringify(retries));
    } catch {}
  };
  const handleIframeErrorFallback = () => {
    try {
      const currentIdx = Number(localStorage.getItem("ftvision_last_server_idx") || "0");
      const deadList = JSON.parse(localStorage.getItem("ftvision_dead_servers") || "[]");
      const nextDead = Array.from(new Set([...(Array.isArray(deadList) ? deadList : []), currentIdx]));
      localStorage.setItem("ftvision_dead_servers", JSON.stringify(nextDead));
      const buttons = Array.from(document.querySelectorAll("[data-server-index]"));
      if (buttons.length > 1) {
        const nextIdx = findNextHealthyServerIndex(currentIdx, buttons.length);
        localStorage.setItem("ftvision_last_server_idx", String(nextIdx));
        (buttons[nextIdx] as HTMLElement | undefined)?.click?.();
      }
    } catch {}
  };
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const currentIdx = Number(localStorage.getItem("ftvision_last_server_idx") || "0");
        const buttons = Array.from(document.querySelectorAll("[data-server-index]"));
        if (buttons.length > 1) {
          const nextIdx = findNextHealthyServerIndex(currentIdx, buttons.length);
          localStorage.setItem("ftvision_last_server_idx", String(nextIdx));
          (buttons[nextIdx] as HTMLElement | undefined)?.click?.();
        }
      } catch {}
    }, 6000);
    const onCleared = () => window.clearTimeout(timer);
    window.addEventListener("ftvision_fallback_cleared", onCleared);
    return () => { window.clearTimeout(timer); window.removeEventListener("ftvision_fallback_cleared", onCleared); };
  }, [reloadNonce]);

useEffect(() => {
try {
  const savedIdx = localStorage.getItem("ftvision_fastest_server_idx");
  if (savedIdx === null) return;
  const targetBtn = document.querySelector(`[data-server-index="${savedIdx}"]`) as HTMLElement | null;
  if (targetBtn && !localStorage.getItem("ftvision_last_server_idx")) {
    localStorage.setItem("ftvision_last_server_idx", savedIdx);
    targetBtn.click?.();
  }
} catch {}
}, []);


const triggerFastServerFallback = () => {
try {
  const serverButtons = Array.from(document.querySelectorAll("[data-server-index]"));
  if (serverButtons.length > 1) {
    const currentIdx = Number(localStorage.getItem("ftvision_last_server_idx") || "0");
    const nextIdx = (currentIdx + 1) % serverButtons.length;
    localStorage.setItem("ftvision_last_server_idx", String(nextIdx));
    (serverButtons[nextIdx] as HTMLElement)?.click?.();
  }
} catch {}
};

  const handleServerFallback = () => {
try {
  const serverButtons = Array.from(document.querySelectorAll("[data-server-index]"));
  if (serverButtons.length > 1) {
    const currentIdx = Number(localStorage.getItem("ftvision_last_server_idx") || "0");
    const nextIdx = (currentIdx + 1) % serverButtons.length;
    localStorage.setItem("ftvision_last_server_idx", String(nextIdx));
    (serverButtons[nextIdx] as HTMLElement)?.click?.();
  }
} catch {}
};
const [reportedServer, setReportedServer] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
const [server, setServer] = useState(1);
const [season, setSeason] = useState(1);
const [episode, setEpisode] = useState(1);
const [autoFallback, setAutoFallback] = useState(true);
const [triedServers, setTriedServers] = useState<number[]>([1]);
const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
const [iframeLoaded, setIframeLoaded] = useState(false);

const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
const normalizedType: "movie" | "tv" = type === "tv" ? "tv" : "movie";


  const handleCopyWatchLink = async () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (normalizedType === "tv") {
      url.searchParams.set("season", String(season));
      url.searchParams.set("episode", String(episode));
    } else {
      url.searchParams.delete("season");
      url.searchParams.delete("episode");
    }
    const shareUrl = url.toString();
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = shareUrl;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

    useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (normalizedType === "tv") {
      url.searchParams.set("season", String(season));
      url.searchParams.set("episode", String(episode));
    } else {
      url.searchParams.delete("season");
      url.searchParams.delete("episode");
    }
    window.history.replaceState(window.history.state, "", url.toString());
  }, [id, normalizedType, season, episode]);

const clearFallbackTimer = () => {
if (timerRef.current) {
  clearTimeout(timerRef.current);
  timerRef.current = null;
}
};

useEffect(() => {
const docTitle = typeof document !== "undefined" ? document.title.replace(" - FTVision", "").trim() : "";
saveWatchHistory({
  id: String(id),
  type: normalizedType,
  title: docTitle || (normalizedType === "tv" ? `مسلسل #${id}` : `فيلم #${id}`),
  season,
  episode,
});
}, [id, normalizedType, season, episode]);

useEffect(() => {
const savedServer = localStorage.getItem('ftvision_default_server');
if (savedServer) {
  const parsed = Number(savedServer);
  if (SERVER_IDS.includes(parsed)) {
    setServer(parsed);
    setTriedServers([parsed]);
  }
}
}, []);

useEffect(() => {
setSeason(1);
setEpisode(1);
setTriedServers([server]);
setFallbackNotice(null);
}, [id]);

useEffect(() => {
setTriedServers((prev) => (prev.includes(server) ? prev : [...prev, server]));
setIframeLoaded(false);
clearFallbackTimer();

if (!autoFallback) return;

timerRef.current = setTimeout(() => {
  triggerNextServer(`تأخر السيرفر ${server} في الاستجابة، تم التحويل تلقائياً...`);
}, FALLBACK_TIMEOUT_MS);

return () => clearFallbackTimer();
}, [server, season, episode, id, autoFallback]);

const triggerNextServer = (reason: string) => {
clearFallbackTimer();
const nextCandidate = SERVER_IDS.find((s) => s !== server && !triedServers.includes(s));
if (nextCandidate) {
  setFallbackNotice(`${reason} (السيرفر ${nextCandidate})`);
  setServer(nextCandidate);
} else {
  setFallbackNotice('تمت تجربة جميع السيرفرات المتاحة؛ يمكنك التبديل يدوياً أو الإبلاغ.');
}
};

const handleManualServerSelect = (selectedId: number) => {
clearFallbackTimer();
setFallbackNotice(null);
setTriedServers([selectedId]);
setServer(selectedId);
};

const validSeasons = seasons?.filter((s) => s.season_number > 0 && s.episode_count > 0) || [];
const currentSeasonData = validSeasons.find((s) => s.season_number === Number(season)) || validSeasons[0];
const episodeCount = currentSeasonData?.episode_count || 1;

useEffect(() => {
const savedHistory = JSON.parse(localStorage.getItem('ftvision_history') || '[]');
const existingIndex = savedHistory.findIndex((i: any) => i.id === id);
const newEntry = { id, type, season, episode, timestamp: Date.now() };

if (existingIndex > -1) {
  savedHistory[existingIndex] = { ...savedHistory[existingIndex], ...newEntry };
} else {
  savedHistory.unshift(newEntry);
}
localStorage.setItem('ftvision_history', JSON.stringify(savedHistory.slice(0, 10)));
}, [id, season, episode, type]);

const getEmbedUrl = () => {
if (type === 'movie') {
  if (server === 1) return `https://vidsrc.xyz/embed/movie/${id}`;
  if (server === 2) return `https://vidsrc.to/embed/movie/${id}`;
  if (server === 3) return `https://vidsrc.xyz/embed/movie/${id}`;
  return `https://vidsrc.me/embed/movie?tmdb=${id}`;
} else {
  if (server === 1) return `https://vidsrc.xyz/embed/tv/${id}/${season}/${episode}`;
  if (server === 2) return `https://vidsrc.to/embed/tv/${id}/${season}/${episode}`;
  if (server === 3) return `https://vidsrc.xyz/embed/tv/${id}/${season}/${episode}`;
  return `https://vidsrc.me/embed/tv?tmdb=${id}&season=${season}&episode=${episode}`;
}
};

const handleReportServer = () => {
try {
  const storageKey = "ftvision_admin_messages_v1";
  const raw = window.localStorage.getItem(storageKey);
  const current = raw ? JSON.parse(raw) : [];
  const epInfo = type === "tv" ? ` (S${season}E${episode})` : "";
  const newReport = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "زائر المشغل",
    contact: `Server ${server}`,
    subject: "إبلاغ عن سيرفر متعطل",
    message: `السيرفر رقم ${server} فيه مشكل فـ العمل (${type.toUpperCase()} - ID: ${id})${epInfo}`,
    page: typeof window !== "undefined" ? window.location.pathname : "/",
    createdAt: new Date().toLocaleString("ar-MA"),
    read: false,
  };
  const updated = Array.isArray(current) ? [newReport, ...current] : [newReport];
  window.localStorage.setItem(storageKey, JSON.stringify(updated));
  window.dispatchEvent(new Event("FTVision-messages-updated"));
  setReportedServer(true);
  setTimeout(() => setReportedServer(false), 3000);
} catch {
  // تجاهل أخطاء التخزين
}
};

const handleNextEpisode = () => {
if (episode < episodeCount) {
  setEpisode((prev) => prev + 1);
} else {
  const currentIndex = validSeasons.findIndex((s) => s.season_number === Number(season));
  if (currentIndex !== -1 && currentIndex < validSeasons.length - 1) {
    const nextSeasonNum = validSeasons[currentIndex + 1].season_number;
    setSeason(nextSeasonNum);
    setEpisode(1);
  }
}
};

return (
<div className="space-y-6">
  {/* Player Frame */}
  <div className="relative aspect-video w-full bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl">
    <iframe
      key={`${id}-${server}-${season}-${episode}`}
      src={getEmbedUrl()}
      className="w-full h-full border-0"
      allowFullScreen
      scrolling="no"
      onLoad={() => {
        setIframeLoaded(true);
        clearFallbackTimer();
      }
    }
      onError={() => {
        if (autoFallback) {
          triggerNextServer(`تعذر تحميل السيرفر ${server}، تم التحويل تلقائياً...`);
        }
      }}
    />
  </div>

  {fallbackNotice && (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-300">
      <span>{fallbackNotice}</span>
      <button
        type="button"
        onClick={() => {
          setTriedServers([server]);
          setFallbackNotice(null);
          setIframeLoaded(false);
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-slate-200 hover:text-white cursor-pointer"
      >
        <RefreshCw className="w-3 h-3" />
        <span>إعادة المحاولة</span>
      </button>
    </div>
  )}

  {/* Control Bar */}
  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
    <div className="flex items-center gap-2 text-sm font-bold text-slate-300">
      <Server className="w-4 h-4 text-red-500" />
      <span>سيرفرات المشاهدة:</span>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {SERVERS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => handleManualServerSelect(s.id)}
          className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
            server === s.id
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/30'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          {s.name}
        </button>
      ))}

      <button
        type="button"
        onClick={() => setAutoFallback((prev) => !prev)}
        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
          autoFallback
            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
            : 'bg-slate-800 text-slate-400 border-slate-700'
        }`}
      >
        التبديل التلقائي: {autoFallback ? 'مفعل' : 'متوقف'}
      </button>

      {type === 'tv' && (
        <button
          type="button"
          onClick={handleNextEpisode}
          className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 mr-2 cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>الحلقة التالية</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleCopyWatchLink}
        className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
      >
        {copiedLink ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-400">تم نسخ الرابط</span>
          </>
        ) : (
          <>
            <Link2 className="w-3.5 h-3.5 text-rose-400" />
            <span>نسخ الرابط</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleReportServer}
        disabled={reportedServer}
        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
      >
        {reportedServer ? (
          <>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-400">تم التبليغ</span>
          </>
        ) : (
          <>
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>إبلاغ عن السيرفر</span>
          </>
        )}
      </button>
    </div>
  </div>

  {/* Episodes Selector */}
  {type === 'tv' && (
    <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <h3 className="font-bold text-white flex items-center gap-2">
          <Tv className="w-4 h-4 text-red-500" /> قائمة الحلقات والمواسم
        </h3>

        {validSeasons.length > 0 && (
          <select
            value={season}
            onChange={(e) => {
              setSeason(Number(e.target.value));
              setEpisode(1);
            }}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-red-500 cursor-pointer"
          >
            {validSeasons.map((s) => (
              <option key={s.id || s.season_number} value={s.season_number}>
                {s.name || `الموسم ${s.season_number}`}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-2 max-h-60 overflow-y-auto p-1 custom-scrollbar">
        {Array.from({ length: episodeCount }, (_, i) => i + 1).map((ep) => (
          <button
            key={ep}
            type="button"
            onClick={() => setEpisode(ep)}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
              episode === ep
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{ep}</span>
          </button>
        ))}
      </div>
    </div>
  )}
</div>
);
}
