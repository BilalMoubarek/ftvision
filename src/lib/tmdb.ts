const API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY || '300114b116c2f9173cc2a6436f334808';
const BASE_URL = 'https://api.themoviedb.org/3';

export interface TmdbMedia {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  tagline?: string;
  status?: string;
  vote_average?: number;
  vote_count?: number;
  release_date?: string;
  first_air_date?: string;
  media_type?: 'movie' | 'tv' | string;
  number_of_seasons?: number;
  number_of_episodes?: number;
  runtime?: number | null;
  episode_run_time?: number[];
  genres?: { id: number; name: string }[];
  seasons?: { id: number; name: string; season_number: number; episode_count: number; poster_path?: string | null; air_date?: string }[];
  videos?: { results?: { id?: string; key: string; name?: string; site?: string; type?: string }[] };
  [key: string]: unknown;
}

async function fetchJson<T>(path: string, revalidate = 1800, lang = 'en-US'): Promise<T[]> {
try {
const sep = path.includes('?') ? '&' : '?';
const res = await fetch(`${BASE_URL}${path}${sep}api_key=${API_KEY}&language=${lang}`, {
  next: { revalidate },
});
if (!res.ok) return [];
const data = await res.json();
return Array.isArray(data.results) ? (data.results as T[]) : [];
} catch {
return [];
}
}

async function fetchItem<T>(path: string, revalidate = 1800, lang = 'en-US'): Promise<T | null> {
try {
const sep = path.includes('?') ? '&' : '?';
const res = await fetch(`${BASE_URL}${path}${sep}api_key=${API_KEY}&language=${lang}`, {
  next: { revalidate },
});
if (!res.ok) return null;
return (await res.json()) as T;
} catch {
return null;
}
}

export const tmdb = {
trending: (mediaType: 'all' | 'movie' | 'tv' = 'all', timeWindow: 'day' | 'week' = 'day') =>
fetchJson<TmdbMedia>(`/trending/${mediaType}/${timeWindow}`),

getTrending: (mediaType: 'all' | 'movie' | 'tv' = 'all', timeWindow: 'day' | 'week' = 'day') =>
fetchJson<TmdbMedia>(`/trending/${mediaType}/${timeWindow}`),

getMovies: (page = 1) =>
fetchJson<TmdbMedia>(`/discover/movie?sort_by=popularity.desc&page=${page}`),

popularMovies: (page = 1) =>
fetchJson<TmdbMedia>(`/movie/popular?page=${page}`),

popularTv: (page = 1) =>
fetchJson<TmdbMedia>(`/tv/popular?page=${page}`),

topRatedMovies: (page = 1) =>
fetchJson<TmdbMedia>(`/movie/top_rated?page=${page}`),

topRatedTv: (page = 1) =>
fetchJson<TmdbMedia>(`/tv/top_rated?page=${page}`),

anime: (page = 1) =>
fetchJson<TmdbMedia>(`/discover/tv?with_genres=16&sort_by=popularity.desc&page=${page}`),

getAnime: (page = 1) =>
fetchJson<TmdbMedia>(`/discover/tv?with_genres=16&sort_by=popularity.desc&page=${page}`),

getDetails: (mediaType: 'movie' | 'tv', id: string | number) =>
fetchItem<TmdbMedia>(`/${mediaType}/${id}`),

byGenre: (genreId: string | number, mediaType: 'movie' | 'tv' = 'movie', page = 1) =>
fetchJson<TmdbMedia>(`/discover/${mediaType}?with_genres=${genreId}&sort_by=popularity.desc&page=${page}`),

search: (query: string, mediaType: 'all' | 'movie' | 'tv' = 'all') => {
const q = encodeURIComponent(query.trim());
if (!q) return Promise.resolve([] as TmdbMedia[]);
const endpoint =
  mediaType === 'movie'
    ? `/search/movie?query=${q}`
    : mediaType === 'tv'
      ? `/search/tv?query=${q}`
      : `/search/multi?query=${q}`;
return fetchJson<TmdbMedia>(endpoint, 600);
},

similar: (id: string | number, mediaType: 'movie' | 'tv' = 'movie') =>
fetchJson<TmdbMedia>(`/${mediaType}/${id}/similar`),
};
