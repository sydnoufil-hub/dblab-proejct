import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { REPORTS } from "../config/reports";
import { apiRequest } from "../services/api";
import MovieReviewsPage from "./MovieReviewsPage";

export default function ReportPage() {
  const { reportKey } = useParams();

  if (reportKey === "moviereviews") {
    return <MovieReviewsPage />;
  }

  return <GenericReportPage reportKey={reportKey} />;
}

function GenericReportPage({ reportKey }) {
  const report = REPORTS[reportKey];
  const { data, error, isLoading } = useQuery({
    queryKey: ["report", reportKey],
    queryFn: () => apiRequest(report.endpoint),
    enabled: Boolean(report)
  });
  const rows = Array.isArray(data) ? data : [];

  const columns = useMemo(() => (rows.length ? Object.keys(rows[0]) : []), [rows]);

  if (!report) {
    return <AppLayout title="Report">Unknown report.</AppLayout>;
  }

  return (
    <AppLayout title={report.title}>
      {error ? <p className="error">{error.message}</p> : null}
      <div className="panel table-wrap">
        {isLoading ? <p>Loading report...</p> : null}
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={idx}>
                {columns.map((col) => (
                  <td key={`${idx}-${col}`}>{String(row[col] ?? "")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppLayout>
  );
}
