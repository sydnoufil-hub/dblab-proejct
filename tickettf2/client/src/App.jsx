import { Navigate, Route, Routes } from "react-router-dom";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import CrudModulePage from "./pages/CrudModulePage";
import CustomerDashboardPage from "./pages/CustomerDashboardPage";
import InvoicePage from "./pages/InvoicePage";
import LoginPage from "./pages/LoginPage";
import MoviesPage from "./pages/MoviesPage";
import PaymentPage from "./pages/PaymentPage";
import RecommendShowsPage from "./pages/RecommendShowsPage";
import ReportPage from "./pages/ReportPage";
import SelectSeatPage from "./pages/SelectSeatPage";
import SelectShowPage from "./pages/SelectShowPage";
import SignupPage from "./pages/SignupPage";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";

const adminModules = [
  "users",
  "theaters",
  "screens",
  "seats",
  "shows",
  "bookings",
  "payments",
  "admins",
  "reviews"
];

function adminOnly(children) {
  return <ProtectedRoute allowRoles={["admin"]}>{children}</ProtectedRoute>;
}

function customerOnly(children) {
  return <ProtectedRoute allowRoles={["customer"]}>{children}</ProtectedRoute>;
}

function signedIn(children) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicRoute>
            <SignupPage />
          </PublicRoute>
        }
      />

      <Route path="/admin_dashboard" element={adminOnly(<AdminDashboardPage />)} />
      <Route path="/dashboard_customer" element={customerOnly(<CustomerDashboardPage />)} />

      {adminModules.map((moduleName) => (
        <Route key={moduleName} path={`/${moduleName}`} element={adminOnly(<CrudModulePage module={moduleName} />)} />
      ))}
      <Route path="/admin_movies" element={adminOnly(<CrudModulePage module="movies" />)} />
      <Route path="/reports/:reportKey" element={signedIn(<ReportPage />)} />

      <Route path="/movies" element={signedIn(<MoviesPage />)} />
      <Route path="/select_show" element={signedIn(<SelectShowPage />)} />
      <Route path="/select_seat" element={signedIn(<SelectSeatPage />)} />
      <Route path="/payment" element={signedIn(<PaymentPage />)} />
      <Route path="/recommend/:movieId" element={signedIn(<RecommendShowsPage />)} />
      <Route path="/invoice" element={signedIn(<InvoicePage />)} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
