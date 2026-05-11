let movies = [];

// Fetch movies
async function fetchMovies() {
  try {
    const response = await fetch("http://localhost:3000/Movies");
    const data = await response.json();
    movies = data;

    const userRole = (localStorage.getItem("loggedInUserRole") || "").toLowerCase();
    const tbody = document.getElementById("moviesTable").getElementsByTagName("tbody")[0];
    tbody.innerHTML = "";

    movies.forEach(movie => {
      const row = tbody.insertRow();
      row.insertCell(0).innerText = movie.movie_id;
      row.insertCell(1).innerText = movie.title;
      row.insertCell(2).innerText = movie.genre;
      row.insertCell(3).innerText = movie.duration;
      row.insertCell(4).innerText = movie.language;
      row.insertCell(5).innerText = new Date(movie.release_date).toLocaleDateString();
      row.insertCell(6).innerText = movie.rating;
      row.insertCell(7).innerText = movie.description;
      
      // Display poster as image using the URL from database
      const posterCell = row.insertCell(8);
      if (movie.poster_url) {
        const posterImg = document.createElement('img');
        posterImg.src = movie.poster_url;
        posterImg.alt = movie.title;
        posterImg.style.height = '60px';
        posterImg.style.width = 'auto';
        posterImg.style.borderRadius = '4px';
        posterCell.appendChild(posterImg);
      } else {
        posterCell.innerText = 'No Image';
      }
      
      row.insertCell(9).innerText = movie.trailer_url;

      const actionsCell = row.insertCell(10);

      // Admin-only: Edit/Delete buttons
      if (userRole === "admin") {
        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.classList.add("action-btn", "edit-btn");
        editBtn.onclick = () => editMovie(movie);
        actionsCell.appendChild(editBtn);

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.classList.add("action-btn", "delete-btn");
        deleteBtn.onclick = () => deleteMovie(movie.movie_id);
        actionsCell.appendChild(deleteBtn);
      }

      // Book Now: Both Admin and Customer can book
      const bookBtn = document.createElement("button");
      bookBtn.textContent = "Book Now";
      bookBtn.classList.add("action-btn", "book-btn");
      bookBtn.onclick = () => {
        localStorage.setItem("selectedMovieId", movie.movie_id);
        window.location.href = "select_show.html";
      };
      actionsCell.appendChild(bookBtn);
    });

    // Hide the Add Movie button and form if not admin
    if (userRole !== "admin") {
      const toggleFormBtn = document.getElementById("toggleFormBtn");
      const addForm = document.getElementById("addMovieForm");
      if (toggleFormBtn) toggleFormBtn.style.display = "none";
      if (addForm) addForm.style.display = "none";
    }

  } catch (error) {
    console.error("Error fetching movies:", error);
  }
}

// Edit movie
function editMovie(movie) {
  document.getElementById('movie_id').value = movie.movie_id;
  document.getElementById('title').value = movie.title;
  document.getElementById('genre').value = movie.genre;
  document.getElementById('duration').value = movie.duration;
  document.getElementById('language').value = movie.language;
  document.getElementById('release_date').value = movie.release_date.split('T')[0];
  document.getElementById('rating').value = movie.rating;
  document.getElementById('description').value = movie.description;
  document.getElementById('poster_url').value = movie.poster_url;
  document.getElementById('trailer_url').value = movie.trailer_url;

  document.querySelector('#addMovieForm button[type="submit"]').textContent = 'Update Movie';
  document.getElementById("addMovieForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
}

// Delete movie
async function deleteMovie(movieId) {
  if (confirm("Are you sure you want to delete this movie?")) {
    try {
      await fetch(`http://localhost:3000/Movies/${movieId}`, {
        method: 'DELETE'
      });
      fetchMovies();
    } catch (error) {
      console.error('Error deleting movie:', error);
    }
  }
}

// Handle Add/Update Movie (Admin-only)
document.getElementById('addMovieForm').addEventListener('submit', async function (event) {
  event.preventDefault();

  const userRole = (localStorage.getItem("loggedInUserRole") || "").toLowerCase();
  if (userRole !== "admin") {
    alert("Only admins can add or edit movies.");
    return;
  }

  const movie_id = document.getElementById('movie_id').value;
  const movie = {
    title: document.getElementById('title').value,
    genre: document.getElementById('genre').value,
    duration: document.getElementById('duration').value,
    language: document.getElementById('language').value,
    release_date: document.getElementById('release_date').value,
    rating: document.getElementById('rating').value,
    description: document.getElementById('description').value,
    poster_url: document.getElementById('poster_url').value,
    trailer_url: document.getElementById('trailer_url').value,
  };

  try {
    let response;
    if (movie_id) {
      response = await fetch(`http://localhost:3000/Movies/${movie_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movie)
      });
    } else {
      response = await fetch('http://localhost:3000/Movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movie)
      });
    }

    if (response.ok) {
      alert(`Movie ${movie_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addMovieForm').reset();
      document.getElementById('movie_id').value = '';
      document.querySelector('#addMovieForm button[type="submit"]').textContent = 'Add Movie';
      fetchMovies();
    } else {
      alert('Failed to save movie.');
    }
  } catch (error) {
    console.error('Error saving movie:', error);
  }
});

// Load movies on page load
window.onload = fetchMovies;
