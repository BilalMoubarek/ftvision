"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import { fetchDisabledServersForMedia, filterDisabledServers } from "@/lib/watchServerFilter";

export interface SeasonItem {
id: number;
name: string;
season_number: number;
episode_count: number;
poster_path?: string | null;
air_date?: string;
}

export interface WatchSectionProps {
id: string;
type: string;
seasons?: SeasonItem[];
}

interface ServerTemplate {
name: string;
movieUrl: (id: string) => string;
tvUrl: (id: string, season: number, episode: number) => string;
}

interface ServerHealthState {
[key: string]: {
is_online: boolean;
status_code: number | null;
};
}

const SERVER_TEMPLATES: ServerTemplate[] = [
  {
    name: "VidLink Pro",
    movieUrl: (id) => `https://vidlink.pro/movie/${id}`,
    tvUrl: (id, seas, ep) => `https://vidlink.pro/tv/${id}/${seas}/${ep}`,
  },
  {
    name: "VidSrc ME",
    movieUrl: (id) => `https://vidsrc.me/embed/movie?tmdb=${id}`,
    tvUrl: (id, seas, ep) => `https://vidsrc.me/embed/tv?tmdb=${id}&season=${seas}&episode=${ep}`,
  },
  {
    name: "VidSrc XYZ",
    movieUrl: (id) => `https://vidsrc.xyz/embed/movie/${id}`,
    tvUrl: (id, seas, ep) => `https://vidsrc.xyz/embed/tv/${id}/${seas}-${ep}`,
  },
  {
    name: "EmbedSu",
    movieUrl: (id) => `https://embed.su/embed/movie/${id}`,
    tvUrl: (id, seas, ep) => `https://embed.su/embed/tv/${id}/${seas}/${ep}`,
  },
];

const CUSTOM_MEDIA_SERVERS: Record<string, string[] | null> = {
// مثال: رقم العمل كيعطي غير السيرفرات المسموحة ليه ([] = بلا سيرفرات، null = الكل)
// "1437511": ["VidLink Pro", "VidSrc ME"],
// "550": ["VidSrc ME", "AutoEmbed"],
// "999999": [],
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export default function WatchSection({
  id, type, seasons }: WatchSectionProps) {
  const hasAutoSwitchedRef = useRef<boolean>(false);
const isTv = type === "tv";
const initialSeason = useMemo(() => {
if (!seasons || seasons.length === 0) return 1;
const firstValid = seasons.find((s) => s.season_number > 0);
return firstValid ? firstValid.season_number : seasons[0].season_number;
}, [seasons]);

const [selectedServerName, setSelectedServerName] = useState<string>(
SERVER_TEMPLATES[0].name
);
const [season, setSeason] = useState<number>(initialSeason);
const [episode, setEpisode] = useState<number>(1);
const [healthData, setHealthData] = useState<ServerHealthState>({});
const [autoSwitchNotice, setAutoSwitchNotice] = useState<string>("");
const [disabledServerNames, setDisabledServerNames] = useState<string[]>([]);
  const mediaKey = String(id ?? "").trim();
const allowedNames = Object.prototype.hasOwnProperty.call(CUSTOM_MEDIA_SERVERS, mediaKey)
? CUSTOM_MEDIA_SERVERS[mediaKey]
: null;
const baseServersForMedia = Array.isArray(allowedNames)
? SERVER_TEMPLATES.filter((srv) =>
    allowedNames.some((n) => n.trim().toLowerCase() === srv.name.trim().toLowerCase())
  )
: SERVER_TEMPLATES;
const visibleServers = filterDisabledServers(
baseServersForMedia,
Array.from(new Set(typeof disabledServerNames !== "undefined" ? disabledServerNames : []))
);
const activePool = visibleServers;

  
  useEffect(() => {
    let active = true;
    fetchDisabledServersForMedia(id)
      .then((names) => {
        if (!active) return;
        const clean = Array.isArray(names) ? names : [];
        setDisabledServerNames(clean);
        const disabledSet = new Set(clean.map((n) => String(n).trim().toLowerCase()));
        if (disabledSet.has(String(selectedServerName).trim().toLowerCase())) {
          const fallback = baseServersForMedia.find(
            (srv) => !disabledSet.has(String(srv.name).trim().toLowerCase())
          );
          if (fallback) {
            setSelectedServerName(fallback.name);
            setReportStatus("idle");
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);

  const [reportStatus, setReportStatus] = useState<
"idle" | "sending" | "sent" | "error"
>("idle");

const currentIndex = activePool.findIndex(
    (s) => s.name.trim().toLowerCase() === selectedServerName.trim().toLowerCase()
  );
  const activeTemplate =
    currentIndex >= 0 ? activePool[currentIndex] : (activePool[0] || baseServersForMedia[0]);

const switchToNextServer = (reasonText?: string) => {
  const pool = activePool.length > 0 ? activePool : SERVER_TEMPLATES;
  const idxInPool = pool.findIndex((s) => s.name === selectedServerName);
  const nextIdx = ((idxInPool >= 0 ? idxInPool : 0) + 1) % pool.length;
  const nextServer = pool[nextIdx];
  setSelectedServerName(nextServer.name);
  setReportStatus("idle");
  if (reasonText) {
    setAutoSwitchNotice(reasonText);
  }
};

const handleReportBroken = async () => {
if (reportStatus === "sending") return;
setReportStatus("sending");
try {
  const res = await fetch("/api/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      server_name: activeTemplate.name,
      media_type: type,
      media_id: id,
      season: isTv ? season : null,
      episode: isTv ? episode : null,
      reason: "User reported playback issue",
    }),
  });
  if (!res.ok) throw new Error("Request failed");
  setReportStatus("sent");
      
} catch {
  setReportStatus("error");
}
};

const onlineCount = SERVER_TEMPLATES.filter((s) => {
const info = healthData[s.name.toLowerCase()];
return info ? info.is_online : true;
}).length;

const embedUrl = isTv
? activeTemplate.tvUrl(id, season, episode)
: activeTemplate.movieUrl(id);

const currentSeasonObj = seasons?.find((s) => s.season_number === season);
const episodeCount = currentSeasonObj?.episode_count || 24;

return (
<div className="w-full max-w-6xl mx-auto p-4 space-y-5 text-white">
  {autoSwitchNotice && (
    <div className="flex items-center justify-between gap-3 bg-amber-500/15 border border-amber-500/40 text-amber-200 px-4 py-3 rounded-xl text-sm">
      <span>{autoSwitchNotice}</span>
      <button
        type="button"
        onClick={() => setAutoSwitchNotice("")}
        className="text-xs underline shrink-0"
      >
        إخفاء
      </button>
    </div>
  )}

  <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-900/80 p-4 rounded-xl border border-gray-800 backdrop-blur-md">
    <div className="flex items-center gap-3">
      <span className="relative flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
      </span>
      <div>
        <h2 className="text-lg font-bold tracking-wide">
          {activePool.length > 0 ? `السيرفر النشط: ${activeTemplate.name}` : "لا يوجد سيرفر نشط حالياً (غير نشط)"}
        </h2>
        <p className="text-xs text-gray-400">
          حالة الشبكة: {activePool.length}/{baseServersForMedia.length} سيرفرات شغالة
        </p>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {visibleServers.map((server) => {
        const info = healthData[server.name.toLowerCase()];
        const isOnline = info ? info.is_online : true;
        const isSelected = activeTemplate.name === server.name;
            const isOutOfService = disabledServerNames.includes(server.name);

        return (
          <button
            key={server.name}
            type="button"
            disabled={isOutOfService}
            onClick={() => {
              if (isOutOfService) return;
              setSelectedServerName(server.name);
              setReportStatus("idle");
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 border ${
              isSelected
                ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/30 scale-105"
                : "bg-gray-800/80 border-gray-700/60 text-gray-300 hover:bg-gray-700 hover:text-white"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                  : "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"
              }`}
            />
            {server.name}{isOutOfService ? " — خارج الخدمة" : ""}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() =>
          switchToNextServer(
            `تم الانتقال إلى السيرفر التالي تلقائيًا.`
          )
        }
        className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-amber-600/90 hover:bg-amber-500 text-white transition"
      >
        السيرفر التالي
      </button>

      <button
        type="button"
        onClick={handleReportBroken}
        disabled={reportStatus === "sending" || reportStatus === "sent"}
        className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-rose-600/80 hover:bg-rose-600 disabled:opacity-60 text-white transition"
      >
        {reportStatus === "sending"
          ? "جاري الإرسال..."
          : reportStatus === "sent"
          ? "تم البلاغ ✓"
          : reportStatus === "error"
          ? "إعادة البلاغ"
          : "إبلاغ عن مشكل"}
      </button>
    </div>
  </div>

  {isTv && (
    <div className="flex flex-wrap items-center gap-4 bg-gray-900/60 p-3.5 rounded-xl border border-gray-800/80">
      {seasons && seasons.length > 0 && (
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <span>الموسم:</span>
          <select
            value={season}
            onChange={(e) => {
              setSeason(Number(e.target.value));
              setEpisode(1);
            }}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-white"
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.season_number}>
                {s.name || `Season ${s.season_number}`}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="flex items-center gap-2 text-sm text-gray-300">
        <span>الحلقة:</span>
        <select
          value={episode}
          onChange={(e) => setEpisode(Number(e.target.value))}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-white"
        >
          {Array.from({ length: episodeCount }, (_, idx) => idx + 1).map(
            (ep) => (
              <option key={ep} value={ep}>
                Episode {ep}
              </option>
            )
          )}
        </select>
      </label>
    </div>
  )}

  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-300 bg-zinc-950/90 px-4 py-2.5 rounded-xl border border-white/10 backdrop-blur-sm">
    <span className="truncate">URL: {embedUrl}</span>
    <a
      href={embedUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="px-3.5 py-1.5 rounded-lg bg-orange-500/90 hover:bg-orange-500 text-white font-semibold shrink-0 transition"
    >
      فتح في نافذة جديدة
    </a>
  </div>

  <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-zinc-950">
    <iframe
      src={embedUrl}
      onError={() =>
        switchToNextServer(
          `وقع خطأ في تحميل ${activeTemplate.name}، تم التحويل للسيرفر الموالي.`
        )
      }
      className="w-full h-full border-0"
      allowFullScreen
      title={`FTVision Stream - ${activeTemplate.name}`}
    />
  </div>
</div>
);
}
