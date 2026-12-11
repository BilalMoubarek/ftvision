"use client";

import React, { useEffect, useMemo, useState } from "react";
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
name: "VideoTube",
movieUrl: (id) => `https://videotube.example/embed/movie/${id}`,
tvUrl: (id, seas, ep) => `https://videotube.example/embed/tv/${id}/${seas}/${ep}`,
},
{
name: "OkStream",
movieUrl: (id) => `https://okstream.example/embed/movie/${id}`,
tvUrl: (id, seas, ep) => `https://okstream.example/embed/tv/${id}/${seas}/${ep}`,
},
{
name: "UpDown",
movieUrl: (id) => `https://updown.example/embed/movie/${id}`,
tvUrl: (id, seas, ep) => `https://updown.example/embed/tv/${id}/${seas}/${ep}`,
},
{
name: "Doodstream",
movieUrl: (id) => `https://doodstream.example/e/${id}`,
tvUrl: (id, seas, ep) => `https://doodstream.example/e/${id}-${seas}-${ep}`,
},
{
name: "Byse",
movieUrl: (id) => `https://byse.example/e/${id}`,
tvUrl: (id, seas, ep) => `https://byse.example/e/${id}-${seas}-${ep}`,
},
{
name: "Firestream",
movieUrl: (id) => `https://firestream.example/e/${id}`,
tvUrl: (id, seas, ep) => `https://firestream.example/e/${id}-${seas}-${ep}`,
},
{
name: "Streamtape",
movieUrl: (id) => `https://streamtape.com/e/${id}`,
tvUrl: (id, seas, ep) => `https://streamtape.com/e/${id}-${seas}-${ep}`,
},
{
name: "LuluStream",
movieUrl: (id) => `https://lulustream.com/e/${id}`,
tvUrl: (id, seas, ep) => `https://lulustream.com/e/${id}-${seas}-${ep}`,
},
];

const CUSTOM_MEDIA_SERVERS: Record<string, string[] | null> = {
// مثال 1: غير سيرفر 1 و 2
"1437511": ["VidLink Pro", "VidSrc ME"],
// مثال 2: غير سيرفر 2 و 4
"550": ["VidSrc ME", "AutoEmbed"],
// مثال 3: بلا سيرفرات نهائياً
"999999": [],
// مثال 4: رجّع جميع السيرفرات العادية
// "123456": null,
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export default function WatchSection({ id, type, seasons }: WatchSectionProps) {
  const isTv = type === "tv";
const initialSeason = useMemo(() => {
if (!seasons || seasons.length === 0) return 1;
const firstValid = seasons.find((s) => s.season_number > 0);
return firstValid ? firstValid.season_number : seasons[0].season_number;
}, [seasons]);

const [selectedServerName, setSelectedServerName] = useState<string>(
  SERVER_TEMPLATES[0]?.name || ""
);
const [season, setSeason] = useState<number>(initialSeason);
const [episode, setEpisode] = useState<number>(1);
const [healthData, setHealthData] = useState<ServerHealthState>({});
const [autoSwitchNotice, setAutoSwitchNotice] = useState<string>("");
  const [probingServerName, setProbingServerName] = useState<string>("");
  const [failedProbeNames, setFailedProbeNames] = useState<string[]>([]);
const [disabledServerNames, setDisabledServerNames] = useState<string[]>([]);
  const [dbCustomServers, setDbCustomServers] = useState<Array<{ name: string; url: string }>>([]);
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
async function fetchMediaServers() {
  if (!SUPABASE_URL || !SUPABASE_KEY || !id) {
    if (active) setDbCustomServers([]);
    return;
  }
  const mType = type === "tv" ? "tv" : "movie";
  const sVal = type === "tv" ? Number(season || 1) : 0;
  const eVal = type === "tv" ? Number(episode || 1) : 0;
  const url = `${SUPABASE_URL}/rest/v1/media_servers?media_id=eq.${encodeURIComponent(String(id))}&media_type=eq.${encodeURIComponent(mType)}&season=eq.${sVal}&episode=eq.${eVal}&is_active=eq.true&order=created_at.asc`;
  try {
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      if (active) setDbCustomServers([]);
      return;
    }
    const rows = await res.json();
    if (!active) return;
    const mapped = Array.isArray(rows)
      ? rows
          .filter((r) => r && r.server_name && r.embed_url)
          .map((r) => ({ name: String(r.server_name), url: String(r.embed_url) }))
      : [];
    setDbCustomServers(mapped);
  } catch {
    if (active) setDbCustomServers([]);
  }
}
fetchMediaServers();
return () => {
  active = false;
};
}, [id, type, season, episode]);

  const resolvedCustomMap = new Map<string, string>(dbCustomServers.map((item) => [item.name, item.url]));
useEffect(() => {
if (!Array.isArray(activePool) || activePool.length === 0) return;
const exists = activePool.some((srv) => srv.name === selectedServerName);
if (!exists) {
  setSelectedServerName(activePool[0].name);
  setAutoSwitchNotice("تم التحويل تلقائياً إلى سيرفر متاح");
}
}, [activePool, selectedServerName]);

  useEffect(() => {
    setFailedProbeNames([]);
    if (visibleServers.length > 0) {
      setSelectedServerName(visibleServers[0].name);
    }
  }, [id, type, season, episode]);

  useEffect(() => {
    try {
      const cacheKey = `ftvision_working_server:${String(type)}:${String(id)}:${String(season)}:${String(episode)}`;
      const saved = localStorage.getItem(cacheKey);
      if (saved && visibleServers.some((srv) => srv.name === saved)) {
        setSelectedServerName(saved);
      }
    } catch {}
  }, [id, type, season, episode, visibleServers]);

  useEffect(() => {
    try {
      if (!selectedServerName) return;
      const cacheKey = `ftvision_working_server:${String(type)}:${String(id)}:${String(season)}:${String(episode)}`;
      localStorage.setItem(cacheKey, selectedServerName);
    } catch {}
  }, [selectedServerName, id, type, season, episode]);

  useEffect(() => {
    if (!selectedServerName || activePool.length <= 1) return;
    const timer = setTimeout(() => {
      setFailedProbeNames((prev) => (prev.includes(selectedServerName) ? prev : [...prev, selectedServerName]));
      const nextSrv = activePool.find((srv) => srv.name !== selectedServerName);
      if (nextSrv) {
        setSelectedServerName(nextSrv.name);
        setAutoSwitchNotice(`تم التحويل تلقائياً إلى ${nextSrv.name}`);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [selectedServerName, activePool]);

  const [reportStatus, setReportStatus] = useState<
"idle" | "sending" | "sent" | "error"
>("idle");

useEffect(() => {
setSeason(initialSeason);
setEpisode(1);
setReportStatus("idle");
}, [id, type, initialSeason]);

useEffect(() => {
let active = true;

async function loadHealth() {
}

loadHealth();
return () => {
  active = false;
};
}, []);

  

  useEffect(() => {
    if (visibleServers.length === 0) return;
    const exists = visibleServers.some((s: any) => s.name === selectedServerName);
    if (!exists) {
      setSelectedServerName(visibleServers[0].name);
    }
  }, [visibleServers, selectedServerName]);

const currentIndex = activePool.findIndex(
(s) => s.name === selectedServerName
);
const activeTemplate =
currentIndex >= 0 ? activePool[currentIndex] : activePool[0];

const switchToNextServer = (reasonText?: string) => {
const nextIdx =
  ((currentIndex >= 0 ? currentIndex : 0) + 1) % SERVER_TEMPLATES.length;
const nextServer = SERVER_TEMPLATES[nextIdx];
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
          السيرفر النشط: {activeTemplate.name}
        </h2>
        <p className="text-xs text-gray-400">
          حالة الشبكة: {onlineCount}/{SERVER_TEMPLATES.length} سيرفرات شغالة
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

  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400 bg-gray-900/50 px-4 py-2 rounded-xl border border-gray-800/70">
    <span className="truncate">URL: {embedUrl}</span>
    <a
      href={embedUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="px-3 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-white font-medium shrink-0"
    >
      فتح في نافذة جديدة
    </a>
  </div>

  <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-gray-800 shadow-2xl bg-black">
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
