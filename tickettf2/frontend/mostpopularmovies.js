async function fetchPopularMovies() {
    try {
      const response = await fetch('http://localhost:3000/MostPopularMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#popularMoviesTable tbody');
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = movie.total_bookings;
      });
    } catch (err) {
      console.error('Failed to fetch most popular movies:', err);
    }
  }
  
  window.onload = fetchPopularMovies;
  