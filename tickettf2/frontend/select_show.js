window.onload = () => {
  const movieId = localStorage.getItem("selectedMovieId");

  if (!movieId) {
    alert("No movie selected. Redirecting to movies list.");
    window.location.href = "movies.html";
    return;
  }

  fetchShowsByMovie(movieId);
};

async function fetchShowsByMovie(movieId) {
  try {
    const response = await fetch('http://localhost:3000/Shows');
    const shows = await response.json();

    const filteredShows = shows.filter(show => show.movie_id == movieId);
    const tbody = document.getElementById('showsTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';

    if (filteredShows.length === 0) {
      const row = tbody.insertRow();
      const cell = row.insertCell(0);
      cell.colSpan = 6;
      cell.innerText = 'No shows available for this movie.';
      cell.style.textAlign = 'center';
      return;
    }

    filteredShows.forEach(show => {
      const row = tbody.insertRow();
      row.insertCell(0).innerText = show.show_id;

      const showTime = new Date(show.show_time);
      row.insertCell(1).innerText = showTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      row.insertCell(2).innerText = showTime.toLocaleDateString();
      row.insertCell(3).innerText = show.screen_id;
      row.insertCell(4).innerText = show.theater_id;

      const actionCell = row.insertCell(5);
      const btn = document.createElement('button');
      btn.textContent = 'Select';
      btn.onclick = () => {
        localStorage.setItem('selectedShowId', show.show_id);
        localStorage.setItem('selectedScreenId', show.screen_id);
        localStorage.setItem('selectedTheaterId', show.theater_id);
        window.location.href = 'select_seat.html';
      };
      actionCell.appendChild(btn);
    });

  } catch (error) {
    console.error('Error fetching shows:', error);
    alert("Failed to load shows for this movie.");
  }
}
