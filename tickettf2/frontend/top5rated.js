async function fetchTop5Rated() {
    try {
      const response = await fetch('http://localhost:3000/Top5RatedMovies');
      const movies = await response.json();
  
      const tbody = document.querySelector('#top5Table tbody');
      tbody.innerHTML = '';
  
      movies.forEach(movie => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = movie.title;
        row.insertCell(1).innerText = movie.rating;
      });
    } catch (error) {
      console.error('Failed to fetch top 5 rated movies:', error);
    }
  }
  
  window.onload = fetchTop5Rated;
  