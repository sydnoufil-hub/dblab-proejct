import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const adminLinks = [
  ["admin_dashboard", "Dashboard"],
  ["users", "Users"],
  ["theaters", "Theaters"],
  ["screens", "Screens"],
  ["seats", "Seats"],
  ["shows", "Shows"],
  ["admin_movies", "Movies"],
  ["bookings", "Bookings"],
  ["payments", "Payments"],
  ["admins", "Admins"],
  ["reviews", "Reviews"]
];

export default function AppLayout({ title, children }) {
  const { user, logout } = useAuth();
  const shellClass = user?.role === "admin" ? "app-shell admin-shell" : "app-shell customer-shell";

  return (
    <div className={shellClass}>
      {user?.role === "admin" ? (
        <>
          <Header title={title} user={user} logout={logout} dashboardPath="/admin_dashboard" />
          <nav className="admin-nav">
            {adminLinks.map(([path, label]) => (
              <Link key={path} to={`/${path}`}>
                {label}
              </Link>
            ))}
          </nav>
        </>
      ) : (
        <>
          <nav className="customer-nav">
            <Link to="/dashboard_customer">Dashboard</Link>
            <Link to="/movies">Movies</Link>
            <Link to="/reports/top10rated">Top 10</Link>
            <Link to="/reports/top5rated">Top 5</Link>
            <button type="button" onClick={logout}>Logout</button>
          </nav>
          <Header title={title} user={user} logout={logout} dashboardPath="/dashboard_customer" />
        </>
      )}
      <main className="content">{children}</main>
    </div>
  );
}

function Header({ title, user, logout, dashboardPath }) {
  return (
    <header className="topbar">
      <div>
        <h2>{title}</h2>
        {user ? <small>Signed in as {user.name || user.role}</small> : null}
      </div>
      <div className="topbar-actions">
        <Link to={dashboardPath}>Dashboard</Link>
        <button type="button" onClick={logout}>Logout</button>
      </div>
    </header>
  );
}
