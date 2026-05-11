let shows = [];

// Fetch and populate movies dropdown
async function loadMovies() {
  try {
    const response = await fetch('http://localhost:3000/Movies');
    const movies = await response.json();
    const select = document.getElementById('movie_id');
    select.innerHTML = '<option value="">-- Select a Movie --</option>';
    movies.forEach(movie => {
      const option = document.createElement('option');
      option.value = movie.movie_id;
      option.textContent = movie.title;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('Error loading movies:', error);
  }
}

// Fetch and populate theaters dropdown
async function loadTheaters() {
  try {
    const response = await fetch('http://localhost:3000/Theaters');
    const theaters = await response.json();
    const select = document.getElementById('theater_id');
    select.innerHTML = '<option value="">-- Select a Theater --</option>';
    theaters.forEach(theater => {
      const option = document.createElement('option');
      option.value = theater.theater_id;
      option.textContent = theater.name;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('Error loading theaters:', error);
  }
}

// Fetch and populate screens dropdown based on selected theater
async function loadScreens() {
  const theaterId = document.getElementById('theater_id').value;
  if (!theaterId) {
    document.getElementById('screen_id').innerHTML = '<option value="">-- Select a Theater First --</option>';
    return;
  }

  try {
    const response = await fetch(`http://localhost:3000/Screens?theater_id=${theaterId}`);
    const screens = await response.json();
    const select = document.getElementById('screen_id');
    select.innerHTML = '<option value="">-- Select a Screen --</option>';
    screens.forEach(screen => {
      const option = document.createElement('option');
      option.value = screen.screen_id;
      option.textContent = `Screen ${screen.screen_number} (${screen.total_seats} seats)`;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('Error loading screens:', error);
  }
}

async function fetchShows() {
  try {
    const response = await fetch('http://localhost:3000/Shows');
    const data = await response.json();
    shows = data;

    const tableBody = document.getElementById('showsTable').getElementsByTagName('tbody')[0];
    tableBody.innerHTML = '';

    shows.forEach(show => {
      const row = tableBody.insertRow();
      row.insertCell(0).innerText = show.show_id;
      row.insertCell(1).innerText = show.movie_id;
      row.insertCell(2).innerText = show.screen_id;
      row.insertCell(3).innerText = show.theater_id;
      row.insertCell(4).innerText = new Date(show.show_time).toLocaleString();
      row.insertCell(5).innerText = show.available_seats;
      row.insertCell(6).innerText = `₨${show.price}`;

      const actionsCell = row.insertCell(7);

      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.classList.add('action-btn', 'edit-btn');
      editBtn.onclick = () => editShow(show);
      actionsCell.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.classList.add('action-btn', 'delete-btn');
      deleteBtn.onclick = () => deleteShow(show.show_id);
      actionsCell.appendChild(deleteBtn);
    });
  } catch (error) {
    console.error('Error fetching shows:', error);
  }
}

function editShow(show) {
  document.getElementById('show_id').value = show.show_id;
  document.getElementById('movie_id').value = show.movie_id;
  document.getElementById('theater_id').value = show.theater_id;
  loadScreens().then(() => {
    document.getElementById('screen_id').value = show.screen_id;
  });
  document.getElementById('show_time').value = new Date(show.show_time).toISOString().slice(0, 16);
  document.getElementById('available_seats').value = show.available_seats;
  document.getElementById('price').value = show.price;
  document.querySelector('#addShowForm button[type="submit"]').textContent = 'Update Show';
  document.getElementById("addShowForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
}

async function deleteShow(showId) {
  if (confirm("Are you sure you want to delete this show?")) {
    try {
      await fetch(`http://localhost:3000/Shows/${showId}`, {
        method: 'DELETE',
      });
      fetchShows();
    } catch (error) {
      console.error('Error deleting show:', error);
    }
  }
}

document.getElementById('addShowForm').addEventListener('submit', async function (e) {
  e.preventDefault();

  const show_id = document.getElementById('show_id').value;
  const movie_id = parseInt(document.getElementById('movie_id').value);
  const screen_id = parseInt(document.getElementById('screen_id').value);
  const theater_id = parseInt(document.getElementById('theater_id').value);
  const show_time = new Date(document.getElementById('show_time').value).toISOString();
  const available_seats = parseInt(document.getElementById('available_seats').value);
  const price = parseInt(document.getElementById('price').value);

  const show = {
    movie_id,
    screen_id,
    theater_id,
    show_time,
    available_seats,
    price
  };

  try {
    let response;
    if (show_id) {
      response = await fetch(`http://localhost:3000/Shows/${show_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(show),
      });
    } else {
      response = await fetch('http://localhost:3000/Shows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(show),
      });
    }

    if (response.ok) {
      alert(`Show ${show_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addShowForm').reset();
      document.getElementById('available_seats').value = '220';
      document.getElementById('price').value = '500';
      document.getElementById('show_id').value = '';
      document.querySelector('#addShowForm button[type="submit"]').textContent = 'Add Show';
      fetchShows();
    } else {
      alert('Failed to save show.');
    }
  } catch (error) {
    console.error('Error saving show:', error);
  }
});

window.onload = fetchShows;
