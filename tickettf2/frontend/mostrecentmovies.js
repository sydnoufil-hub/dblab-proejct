async function fetchRecentMovies() {
    try {
      const response = await fetch('http://localhost:3000/MostRecentMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#recentMoviesTable tbody');
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = new Date(movie.release_date).toLocaleDateString();
      });
    } catch (err) {
      console.error('Failed to fetch most recent movies:', err);
    }
  }
  
  window.onload = fetchRecentMovies;
  