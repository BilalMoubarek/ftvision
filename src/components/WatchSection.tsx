"use client";

import React, { useEffect, useMemo, useState } from "react";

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
    tvUrl: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc CC",
    movieUrl: (id) => `https://vidsrc.cc/v2/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "AutoEmbed",
    movieUrl: (id) => `https://player.autoembed.cc/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}`,
  },
  {
    name: "VidSrc ME",
    movieUrl: (id) => `https://vidsrc.me/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://vidsrc.me/embed/tv/${id}/${s}-${e}`,
  },
];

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
    SERVER_TEMPLATES[0].name
  );
  const [season, setSeason] = useState<number>(initialSeason);
  const [episode, setEpisode] = useState<number>(1);
  const [healthData, setHealthData] = useState<ServerHealthState>({});

  useEffect(() => {
    setSeason(initialSeason);
    setEpisode(1);
  }, [id, type, initialSeason]);

  useEffect(() => {
    let active = true;

    async function loadHealth() {
      if (!SUPABASE_URL || !SUPABASE_KEY) return;
      try {
        const res = await fetch(
          `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/server_health?select=server_name,is_online,status_code`,
          {
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
            cache: "no-store",
          }
        );

        if (!res.ok || !active) return;

        const data = await res.json();
        const map: ServerHealthState = {};
        if (Array.isArray(data)) {
          data.forEach(
            (row: {
              server_name?: string;
              is_online?: boolean;
              status_code?: number | null;
            }) => {
              if (row.server_name) {
                map[row.server_name.toLowerCase()] = {
                  is_online: Boolean(row.is_online),
                  status_code: row.status_code ?? null,
                };
              }
            }
          );
        }
        setHealthData(map);

        const defaultHealth = map[SERVER_TEMPLATES[0].name.toLowerCase()];
        if (defaultHealth && !defaultHealth.is_online) {
          const firstOnline = SERVER_TEMPLATES.find((s) => {
            const h = map[s.name.toLowerCase()];
            return h && h.is_online;
          });
          if (firstOnline) {
            setSelectedServerName(firstOnline.name);
          }
        }
      } catch (err) {
        console.error("Failed to load server health from Supabase:", err);
      }
    }

    loadHealth();
    return () => {
      active = false;
    };
  }, []);

  const activeTemplate =
    SERVER_TEMPLATES.find((s) => s.name === selectedServerName) ||
    SERVER_TEMPLATES[0];

  const embedUrl = isTv
    ? activeTemplate.tvUrl(id, season, episode)
    : activeTemplate.movieUrl(id);

  const currentSeasonObj = seasons?.find((s) => s.season_number === season);
  const episodeCount = currentSeasonObj?.episode_count || 24;

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-900/80 p-4 rounded-xl border border-gray-800 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </span>
          <h2 className="text-lg font-bold tracking-wide">
            السيرفر النشط: {activeTemplate.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SERVER_TEMPLATES.map((server) => {
            const info = healthData[server.name.toLowerCase()];
            const isOnline = info ? info.is_online : true;
            const isSelected = activeTemplate.name === server.name;

            return (
              <button
                key={server.name}
                type="button"
                onClick={() => setSelectedServerName(server.name)}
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
                {server.name}
              </button>
            );
          })}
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
          className="w-full h-full border-0"
          allowFullScreen
          title={`FTVision Stream - ${activeTemplate.name}`}
        />
      </div>
    </div>
  );
}
