import type { Dispatch, SetStateAction } from "react";
import { postServerStatusUpdate } from "./serverStatusClient";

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
  nextStatus: "out_of_service" | "active" | "disabled" | "resolved";
  setSupabaseReports: Dispatch<SetStateAction<ReportRow[]>>;
  setUpdatingReportId: Dispatch<SetStateAction<string | null>>;
}) {
  const { report, nextStatus, setSupabaseReports, setUpdatingReportId } = params;
  const movieId = report.movie_id ?? report.media_id ?? "";
  const serverName = report.server_name ?? report.title ?? "";
  const rowKey = String(report.id ?? `${movieId}-${serverName}`);

  setUpdatingReportId(rowKey);
  try {
    await postServerStatusUpdate({
      id: report.id,
      movieId,
      serverName,
      status: nextStatus as any,
    });

    setSupabaseReports((prev) =>
      prev.map((item) => {
        const sameId = report.id != null && item.id === report.id;
        const samePair =
          String(item.movie_id ?? item.media_id ?? "") === String(movieId) &&
          (item.server_name ?? item.title ?? "") === serverName;
        return sameId || samePair ? { ...item, status: nextStatus } : item;
      })
    );
  } catch (err) {
    console.error("Failed to update status:", err);
  } finally {
    setUpdatingReportId(null);
  }
}
