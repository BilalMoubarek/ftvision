import type { Dispatch, SetStateAction } from "react";
import { postServerStatusUpdate, type ServerStatusValue } from "./serverStatusClient";

export type ReportRow = {
  id?: string | number;
  movie_id?: string | number;
  media_id?: string | number;
  server_name?: string;
  title?: string;
  status?: string;
  [key: string]: any;
};

export async function runServerStatusUpdate(params: {
  report: ReportRow;
  nextStatus: ServerStatusValue;
  setSupabaseReports: Dispatch<SetStateAction<ReportRow[]>>;
  setUpdatingReportId: Dispatch<SetStateAction<string | null>>;
}) {
  const { report, nextStatus, setSupabaseReports, setUpdatingReportId } = params;
  const movieId = String(report.movie_id ?? report.media_id ?? "").trim();
  const serverName = String(report.server_name ?? report.title ?? "").trim();
  const rowKey = String(report.id ?? `${movieId}-${serverName}`);

  setUpdatingReportId(rowKey);
  try {
    await postServerStatusUpdate({
      id: report.id,
      movieId,
      serverName,
      status: nextStatus,
    });

    setSupabaseReports((prev) =>
      prev.map((item) => {
        const sameId = report.id != null && String(item.id) === String(report.id);
        const itemMovieId = String(item.movie_id ?? item.media_id ?? "").trim();
        const itemServer = String(item.server_name ?? item.title ?? "").trim();
        const samePair =
          movieId !== "" &&
          itemMovieId === movieId &&
          itemServer.toLowerCase() === serverName.toLowerCase();
        return sameId || samePair ? { ...item, status: nextStatus } : item;
      })
    );
  } catch (err) {
    console.error("Failed to update status:", err);
  } finally {
    setUpdatingReportId(null);
  }
}
