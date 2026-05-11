async function fetchLowestRatedMovies() {
    try {
      const response = await fetch('http://localhost:3000/LowestRatedMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#lowestRatedMoviesTable tbody');
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = movie.rating;
      });
    } catch (err) {
      console.error('Failed to fetch lowest rated movies:', err);
    }
  }
  
  window.onload = fetchLowestRatedMovies;
  