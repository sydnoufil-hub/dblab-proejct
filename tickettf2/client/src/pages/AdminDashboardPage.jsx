import { Link } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { REPORTS } from "../config/reports";

const cards = [
  ["users", "Manage Users"],
  ["theaters", "Manage Theaters"],
  ["screens", "Manage Screens"],
  ["seats", "Manage Seats"],
  ["shows", "Manage Shows"],
  ["admin_movies", "Manage Movies"],
  // bookings removed per admin preference
  ["payments", "Manage Payments"],
  ["admins", "Manage Admins"]
];
const reportCardKeys = [
  "views",
  "adminmoviereviews",
  "mostactivetheaters",
  "lowticketsalesshows",
  "highestgrossingmovies",
  "frequentbookers",
  "activescreens"
];
const reportCards = reportCardKeys.map((key) => [key, REPORTS[key].title]);

export default function AdminDashboardPage() {
  return (
    <AppLayout title="Admin Dashboard">
      <div className="dashboard-grid">
        {cards.map(([to, label]) => (
          <Link key={to} to={`/${to}`} className="panel card-link">
            {label}
          </Link>
        ))}
        {reportCards.map(([to, label]) => (
          <Link key={to} to={`/reports/${to}`} className="panel card-link">
            {label}
          </Link>
        ))}
      </div>
    </AppLayout>
  );
}
