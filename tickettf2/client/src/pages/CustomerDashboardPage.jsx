import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";

export default function CustomerDashboardPage() {
  return (
    <AppLayout title="Customer Dashboard">
      <div className="dashboard-grid">
        <Link to="/movies" className="panel card-link">
          Book Movies
        </Link>
        <Link to="/reports/top10rated" className="panel card-link">
          Top 10 Rated
        </Link>
        <Link to="/reports/top5rated" className="panel card-link">
          Top 5 Rated
        </Link>
        <Link to="/reports/moviereviews" className="panel card-link">
          Movie Reviews
        </Link>
      </div>
    </AppLayout>
  );
}
