async function fetchTop10RatedMovies() {
    try {
      const response = await fetch('http://localhost:3000/Top10RatedMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#top10RatedTable tbody');
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = movie.rating;
      });
    } catch (error) {
      console.error('Failed to fetch top 10 rated movies:', error);
    }
  }
  
  window.onload = fetchTop10RatedMovies;
  