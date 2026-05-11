import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import { apiRequest } from "../services/api";

export default function MoviesPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trailerError, setTrailerError] = useState("");

  useEffect(() => {
    setLoading(true);
    console.log("Fetching movies from /Movies...");
    apiRequest("/Movies")
      .then((data) => {
        console.log("Movies loaded:", data);
        setRows(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        console.error("Error loading movies:", err);
        setError(err.message || "Failed to load movies");
        setRows([]);
      })
      .finally(() => setLoading(false));
  }, []);

  function selectMovie(movieId) {
    localStorage.setItem("selectedMovieId", String(movieId));
    navigate("/select_show");
  }

  function openTrailer(trailerUrl) {
    if (!trailerUrl) {
      return;
    }

    try {
      const parsedUrl = new URL(trailerUrl);
      if (parsedUrl.hostname === "example.com") {
        setTrailerError("That trailer URL is still a placeholder in the data.");
        return;
      }
    } catch {
      setTrailerError("That trailer URL is not valid.");
      return;
    }

    window.open(trailerUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <AppLayout title="Now Showing at TicketWala">
      <section className="movies-page">
        {loading ? <p className="center-text">Loading movies...</p> : null}
        {error ? <p className="error center-text">Error: {error}</p> : null}
        {trailerError ? <p className="error center-text">Trailer: {trailerError}</p> : null}
        {!loading && !error && rows.length === 0 ? <p className="center-text">No movies available right now.</p> : null}
        {rows.length > 0 ? (
          <div className="movie-grid">
            {rows.map((movie) => (
              <article className="movie-card" key={movie.movie_id}>
                {movie.poster_url ? (
                  <img src={movie.poster_url} alt={`${movie.title} poster`} />
                ) : (
                  <div className="movie-poster-placeholder">No Image</div>
                )}
                <div className="movie-overlay">
                  <button type="button" onClick={() => selectMovie(movie.movie_id)}>
                    Book Now
                  </button>
                  <button type="button" onClick={() => navigate(`/recommend/${movie.movie_id}`)}>
                    Recommended Shows
                  </button>
                  {movie.trailer_url ? (
                    <button type="button" onClick={() => openTrailer(movie.trailer_url)}>
                      Trailer
                    </button>
                  ) : null}
                </div>
                <div className="movie-title">{movie.title}</div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </AppLayout>
  );
}
