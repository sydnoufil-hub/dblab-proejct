async function fetchHighestGrossingMovies() {
    try {
      const response = await fetch('http://localhost:3000/HighestGrossingMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#highestGrossingMoviesTable tbody');
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = movie.total_revenue;
      });
    } catch (err) {
      console.error('Failed to fetch highest grossing movies:', err);
    }
  }
  
  window.onload = fetchHighestGrossingMovies;
  