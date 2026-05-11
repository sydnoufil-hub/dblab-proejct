import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { apiRequest } from "../services/api";

export default function RecommendShowsPage() {
  const { movieId } = useParams();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!movieId) {
      setError("Movie not selected.");
      setLoading(false);
      return;
    }

    setLoading(true);
    apiRequest(`/Shows/Recommend/${movieId}`)
      .then((data) => {
        setRecommendations(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        console.error("Recommendation load failed:", err);
        setError(err.message || "Failed to load recommendations.");
        setRecommendations([]);
      })
      .finally(() => setLoading(false));
  }, [movieId]);

  return (
    <AppLayout title="Recommended Shows">
      <div className="panel">
        <h3>Recommended showtimes</h3>
        {loading ? <p>Loading recommendations...</p> : null}
        {error ? <p className="error">{error}</p> : null}
        {!loading && !error && recommendations.length === 0 ? (
          <p>No recommended shows found for this movie.</p>
        ) : null}

        {recommendations.length > 0 ? (
          <div className="recommendation-list">
            {recommendations.map((show) => (
              <div key={show.show_id} className="recommendation-card">
                <h4>{show.title}</h4>
                <p>Theater: {show.theater_name}</p>
                <p>Location: {show.location}</p>
                <p>Show Time: {new Date(show.show_time).toLocaleString()}</p>
                <p>Price: Rs. {show.price}</p>
                <p>Available Seats: {show.available_seats}</p>
                <p>Rating: {show.rating}</p>
                <button type="button" onClick={() => {
                  localStorage.setItem("selectedMovieId", String(movieId));
                  localStorage.setItem("selectedShowId", String(show.show_id));
                  localStorage.setItem("selectedScreenId", String(show.screen_id || "1"));
                  navigate("/select_seat");
                }}>
                  Book this show
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}
