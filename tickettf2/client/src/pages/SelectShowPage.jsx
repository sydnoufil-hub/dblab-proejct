import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { apiRequest } from "../services/api";

export default function SelectShowPage() {
  const navigate = useNavigate();
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const movieId = localStorage.getItem("selectedMovieId");

  useEffect(() => {
    const endpoint = movieId ? `/ShowsByMovie/${movieId}` : "/Shows";

    setLoading(true);
    setError("");
    apiRequest(endpoint)
      .then((data) => setShows(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [movieId, navigate]);

  function pickShow(show) {
    localStorage.setItem("selectedShowId", String(show.show_id));
    localStorage.setItem("selectedScreenId", String(show.screen_id));
    localStorage.setItem("selectedTheaterId", String(show.theater_id));
    navigate("/select_seat");
  }

  return (
    <AppLayout title="Select Show">
      {!movieId ? <p className="error">No movie selected yet. Showing all available shows.</p> : null}
      {error ? <p className="error">{error}</p> : null}
      <div className="panel table-wrap">
        {loading ? <p>Loading shows...</p> : null}
        {!loading && shows.length === 0 ? <p>No shows are available for this selection. Add shows from the admin dashboard first.</p> : null}
        {shows.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Show ID</th>
                <th>Date</th>
                <th>Time</th>
                <th>Screen</th>
                <th>Theater</th>
                <th>Price</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {shows.map((show) => {
                const showTime = new Date(show.show_time);
                return (
                  <tr key={show.show_id}>
                    <td>{show.show_id}</td>
                    <td>{showTime.toLocaleDateString()}</td>
                    <td>{showTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                    <td>{show.screen_number ?? show.screen_id}</td>
                    <td>{show.theater_name ?? show.theater_id}</td>
                    <td>{show.price}</td>
                    <td>
                      <button onClick={() => pickShow(show)}>Choose Seats</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : null}
      </div>
    </AppLayout>
  );
}
