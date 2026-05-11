import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AppLayout from "../layouts/AppLayout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

export default function MovieReviewsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ movie_id: "", rating: "5", review_text: "" });
  const [localError, setLocalError] = useState("");

  const moviesQuery = useQuery({
    queryKey: ["customer-movies"],
    queryFn: () => apiRequest("/Movies")
  });

  const reviewsQuery = useQuery({
    queryKey: ["movie-reviews"],
    queryFn: () => apiRequest("/MovieReviews")
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => apiRequest("/Reviews", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: async () => {
      setForm({ movie_id: "", rating: "5", review_text: "" });
      setLocalError("");
      await queryClient.invalidateQueries({ queryKey: ["movie-reviews"] });
    }
  });

  const reviews = Array.isArray(reviewsQuery.data) ? reviewsQuery.data : [];
  const movies = Array.isArray(moviesQuery.data) ? moviesQuery.data : [];

  const groupedReviews = useMemo(() => {
    return reviews.reduce((acc, review) => {
      const movieTitle = review.title || "Unknown Movie";
      if (!acc[movieTitle]) {
        acc[movieTitle] = [];
      }
      acc[movieTitle].push(review);
      return acc;
    }, {});
  }, [reviews]);

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError("");

    if (!user?.userId) {
      setLocalError("Please sign in again before submitting a review.");
      return;
    }

    if (!form.movie_id) {
      setLocalError("Choose a movie first.");
      return;
    }

    const rating = Number(form.rating);
    const reviewText = String(form.review_text || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setLocalError("Rating must be between 1 and 5.");
      return;
    }

    if (!reviewText) {
      setLocalError("Write a review comment.");
      return;
    }

    try {
      await submitMutation.mutateAsync({
        user_id: Number(user.userId),
        movie_id: Number(form.movie_id),
        rating,
        review_text: reviewText
      });
    } catch (error) {
      setLocalError(error.message || "Failed to submit review.");
    }
  }

  return (
    <AppLayout title="Movie Reviews">
      <section className="reviews-page">
        <div className="panel review-form-panel">
          <h3>Write a Review</h3>
          <p className="review-helper">
            Pick any movie added by admin, rate it from 1 to 5 stars, and share your thoughts.
          </p>

          {moviesQuery.isLoading ? <p>Loading movies...</p> : null}
          {moviesQuery.error ? <p className="error">{moviesQuery.error.message}</p> : null}

          <form className="review-form" onSubmit={handleSubmit}>
            <label>
              <span>Movie</span>
              <select
                required
                value={form.movie_id}
                onChange={(event) => setForm((prev) => ({ ...prev, movie_id: event.target.value }))}
              >
                <option value="">Select a movie</option>
                {movies.map((movie) => (
                  <option key={movie.movie_id} value={movie.movie_id}>
                    {movie.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Rating</span>
              <select
                required
                value={form.rating}
                onChange={(event) => setForm((prev) => ({ ...prev, rating: event.target.value }))}
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} Star{value > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Your Review</span>
              <textarea
                rows="5"
                required
                value={form.review_text}
                onChange={(event) => setForm((prev) => ({ ...prev, review_text: event.target.value }))}
                placeholder="Tell others what you thought about the movie..."
              />
            </label>

            <div className="actions">
              <button type="submit" disabled={submitMutation.isPending}>
                {submitMutation.isPending ? "Submitting..." : "Submit Review"}
              </button>
            </div>

            {localError ? <p className="error">{localError}</p> : null}
            {submitMutation.error ? <p className="error">{submitMutation.error.message}</p> : null}
          </form>
        </div>

        <div className="panel review-feed-panel">
          <h3>Customer Reviews</h3>
          {reviewsQuery.isLoading ? <p>Loading reviews...</p> : null}
          {reviewsQuery.error ? <p className="error">{reviewsQuery.error.message}</p> : null}
          {!reviewsQuery.isLoading && reviews.length === 0 ? <p>No reviews yet. Be the first to write one.</p> : null}

          <div className="review-feed">
            {Object.entries(groupedReviews).map(([movieTitle, movieReviews]) => (
              <section key={movieTitle} className="review-group">
                <h4>{movieTitle}</h4>
                <div className="review-list">
                  {movieReviews.map((review) => (
                    <article key={review.review_id ?? `${review.user_name}-${review.review_date}`} className="review-card">
                      <div className="review-card-header">
                        <strong>{review.user_name || "Customer"}</strong>
                        <span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                          {renderStars(review.rating)}
                        </span>
                      </div>
                      <p>{review.review_text}</p>
                      <small>{formatReviewDate(review.review_date)}</small>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </AppLayout>
  );
}

function renderStars(rating) {
  const normalized = Math.max(0, Math.min(5, Number(rating) || 0));
  return "★★★★★".slice(0, normalized) + "☆☆☆☆☆".slice(0, 5 - normalized);
}

function formatReviewDate(reviewDate) {
  if (!reviewDate) {
    return "";
  }

  const parsedDate = new Date(reviewDate);
  return Number.isNaN(parsedDate.getTime()) ? String(reviewDate) : parsedDate.toLocaleString();
}