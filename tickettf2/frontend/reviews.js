// Function to fetch and display all reviews
async function fetchReviews() {
    try {
        const response = await fetch('http://localhost:3000/Reviews');
        const reviews = await response.json();

        const reviewsTable = document.getElementById('reviewsTable').getElementsByTagName('tbody')[0];
        reviewsTable.innerHTML = '';

        reviews.forEach(review => {
            const row = reviewsTable.insertRow();
            row.insertCell(0).innerText = review.review_id;
            row.insertCell(1).innerText = review.user_id;
            row.insertCell(2).innerText = review.movie_id;
            row.insertCell(3).innerText = review.rating;
            row.insertCell(4).innerText = review.review_text;
            row.insertCell(5).innerText = new Date(review.review_date).toLocaleString();
        });
    } catch (error) {
        console.error('Error fetching reviews:', error);
    }
}

// Handle form submission for adding a new review
document.getElementById('addReviewForm').addEventListener('submit', async function(event) {
    event.preventDefault();

    const user_id = document.getElementById('user_id').value;
    const movie_id = document.getElementById('movie_id').value;
    const rating = document.getElementById('rating').value;
    const review_text = document.getElementById('review_text').value;

    const newReview = {
        user_id,
        movie_id,
        rating,
        review_text
    };

    try {
        const response = await fetch('http://localhost:3000/Reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newReview)
        });

        if (response.ok) {
            alert('Review added successfully!');
            document.getElementById('addReviewForm').reset();
            document.getElementById("addReviewForm").style.display = "none";
            document.getElementById("toggleFormBtn").textContent = "Add New Review";
            fetchReviews();
        } else {
            alert('Failed to add review.');
        }
    } catch (error) {
        console.error('Error adding review:', error);
        alert('An error occurred while adding the review.');
    }
});

// Fetch reviews on load
window.onload = fetchReviews;
