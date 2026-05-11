async function fetchShortestMovies() {
    try {
      const response = await fetch('http://localhost:3000/ShortestMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#shortestMoviesTable tbody');
      tbody.innerHTML = '';
  
      movies.forEach(m => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = m.title;
        row.insertCell(1).innerText = m.duration;
      });
    } catch (err) {
      console.error('Failed to fetch shortest movies:', err);
    }
  }
  
  window.onload = fetchShortestMovies;
  