async function fetchTopRatedMovies() {
    try {
      const response = await fetch('http://localhost:3000/TopRatedMovies');
      const movies = await response.json();
  
      const tbody = document
        .getElementById('topRatedTable')
        .getElementsByTagName('tbody')[0];
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = movie.avg_rating;
      });
    } catch (err) {
      console.error('Error loading top rated movies:', err);
    }
  }
  
  window.onload = fetchTopRatedMovies;
  