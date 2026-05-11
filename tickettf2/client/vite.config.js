import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const backendUrl = "http://localhost:3000";

const apiPaths = [
  "/Users", "/Bookings", "/Booked_Seats", "/Shows", "/theaters", "/Seats",
  "/Screens", "/Reviews", "/Payments", "/Movies", "/Admins", "/Views",
  "/TopRatedMovies", "/Top5RatedMovies", "/Top10RatedMovies", "/SuccessfulPayments",
  "/ShortestMovies", "/MovieReviews", "/PendingPayments", "/MostRecentMovies",
  "/MostPopularMovies", "/MostActiveTheaters", "/LowTicketSalesShows", "/LowestRatedMovies",
  "/HighestGrossingMovies", "/FrequentBookers", "/FailedPayments", "/BookingsByGenre",
  "/ActiveScreens", "/ShowsByMovie", "/LatestBooking", "/ShowDetails", "/complete-booking",
  "/legacy",
  "/auth/login",
  "/login"
];

const proxyConfig = {};
apiPaths.forEach(path => {
  proxyConfig[path] = backendUrl;
});

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: proxyConfig
  }
});
