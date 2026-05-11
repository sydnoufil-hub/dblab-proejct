// Load reviews on page load
window.onload = function () {
  fetchMovieReviews();
  setupReviewForm();
};

// Fetch and display movie reviews
async function fetchMovieReviews() {
  try {
    const response = await fetch('http://localhost:3000/MovieReviews');
    const reviews = await response.json();

    const tbody = document.querySelector('#reviewsTable tbody');
    tbody.innerHTML = '';

    reviews.forEach(review => {
      const row = tbody.insertRow();
      row.insertCell(0).innerText = review.user_name;
      row.insertCell(1).innerText = review.title;
      row.insertCell(2).innerText = review.rating;
      row.insertCell(3).innerText = review.review_text;
      row.insertCell(4).innerText = new Date(review.review_date).toLocaleString();
    });
  } catch (err) {
    console.error('Failed to fetch movie reviews:', err);
  }
}

// Show form only for customer and auto-fill user ID
function setupReviewForm() {
  const role = (localStorage.getItem("loggedInUserRole") || "").toLowerCase();
  const userId = localStorage.getItem("loggedInUserId");

  if (role === "customer") {
    document.getElementById("reviewFormContainer").classList.remove("hidden");
    document.getElementById("user_id").value = userId;

    // Handle form submit
    document.getElementById("reviewForm").addEventListener("submit", async function (e) {
      e.preventDefault();

      const user_id = userId;
      const title = document.getElementById("movie_title").value.trim();
      const rating = parseInt(document.getElementById("rating").value);
      const review_text = document.getElementById("review_text").value.trim();
      const review_date = new Date().toISOString();

      const newReview = {
        user_id,
        title,
        rating,
        review_text,
        review_date
      };

      try {
        const res = await fetch('http://localhost:3000/MovieReviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newReview)
        });

        if (res.ok) {
          alert('Review submitted!');
          document.getElementById("reviewForm").reset();
          fetchMovieReviews();
        } else {
          alert('Failed to submit review.');
        }
      } catch (err) {
        console.error('Submission error:', err);
        alert('Something went wrong!');
      }
    });
  }
}
