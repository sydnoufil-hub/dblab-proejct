let movies = [];

// Validate if a string is a complete URL
function isValidUrl(str) {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function showStatus(message, isError = false) {
  const statusEl = document.getElementById('movieStatus');
  if (!statusEl) {
    return;
  }

  statusEl.style.display = 'block';
  statusEl.style.backgroundColor = isError ? '#f8d7da' : '#d1e7dd';
  statusEl.style.color = isError ? '#842029' : '#0f5132';
  statusEl.style.border = isError ? '1px solid #f5c2c7' : '1px solid #badbcc';
  statusEl.textContent = message;
}

async function fetchMovies() {
  try {
    const response = await fetch("http://localhost:3000/Movies");
    const data = await response.json();
    movies = data;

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

      const posterCell = row.insertCell(8);
      posterCell.innerHTML = `<a href="${movie.poster_url}" target="_blank">${movie.poster_url}</a>`;

      const trailerCell = row.insertCell(9);
      trailerCell.innerHTML = `<a href="${movie.trailer_url}" target="_blank">${movie.trailer_url}</a>`;

      const actionsCell = row.insertCell(10);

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

      const bookBtn = document.createElement("button");
      bookBtn.textContent = "Book Now";
      bookBtn.classList.add("action-btn", "book-btn");
      bookBtn.onclick = () => {
        localStorage.setItem("selectedMovieId", movie.movie_id);
        window.location.href = "select_show.html";
      };
      actionsCell.appendChild(bookBtn);
    });

  } catch (error) {
    console.error("Error fetching movies:", error);
  }
}

document.getElementById("toggleFormBtn").addEventListener("click", () => {
  const form = document.getElementById("addMovieForm");
  const btn = document.getElementById("toggleFormBtn");

  if (form.style.display === "none") {
    form.style.display = "block";
    btn.textContent = "Hide Form";
  } else {
    form.style.display = "none";
    btn.textContent = "Add New Movie";
    form.reset();
    document.getElementById("movie_id").value = '';
    document.querySelector('#addMovieForm button[type="submit"]').textContent = 'Save Movie';
  }
});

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

  document.getElementById("addMovieForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
  document.querySelector('#addMovieForm button[type="submit"]').textContent = 'Update Movie';
}

async function deleteMovie(movieId) {
  if (confirm("Are you sure you want to delete this movie?")) {
    try {
      const response = await fetch(`http://localhost:3000/Movies/${movieId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to delete movie.');
      }

      showStatus('Movie deleted successfully!');
      fetchMovies();
    } catch (error) {
      console.error('Error deleting movie:', error);
      showStatus(error.message || 'Failed to delete movie.', true);
      alert(error.message || 'Failed to delete movie.');
    }
  }
}

document.getElementById('addMovieForm').addEventListener('submit', async function (event) {
  event.preventDefault();

  const movie_id = document.getElementById('movie_id').value;
  const posterUrl = document.getElementById('poster_url').value.trim();
  const trailerUrl = document.getElementById('trailer_url').value.trim();

  // Validate URLs
  if (posterUrl && !isValidUrl(posterUrl)) {
    showStatus('Poster URL must be a complete URL starting with http:// or https://', true);
    alert('Poster URL must be a complete URL starting with http:// or https://');
    return;
  }
  if (trailerUrl && !isValidUrl(trailerUrl)) {
    showStatus('Trailer URL must be a complete URL starting with http:// or https://', true);
    alert('Trailer URL must be a complete URL starting with http:// or https://');
    return;
  }

  const movie = {
    title: document.getElementById('title').value,
    genre: document.getElementById('genre').value,
    duration: document.getElementById('duration').value,
    language: document.getElementById('language').value,
    release_date: document.getElementById('release_date').value,
    rating: document.getElementById('rating').value,
    description: document.getElementById('description').value,
    poster_url: posterUrl,
    trailer_url: trailerUrl,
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
      showStatus(`Movie ${movie_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addMovieForm').reset();
      document.getElementById('movie_id').value = '';
      document.querySelector('#addMovieForm button[type="submit"]').textContent = 'Save Movie';
      fetchMovies();
    } else {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.error || 'Failed to save movie.';
      showStatus(errorMsg, true);
      alert(errorMsg);
    }
  } catch (error) {
    console.error('Error saving movie:', error);
    showStatus('An error occurred while saving the movie.', true);
  }
});

window.onload = fetchMovies;
