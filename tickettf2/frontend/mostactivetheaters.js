async function fetchMostActiveTheaters() {
    try {
      const response = await fetch('http://localhost:3000/MostActiveTheaters');
      const theaters = await response.json();
  
      const tbody = document.querySelector('#theatersTable tbody');
      tbody.innerHTML = '';
  
      theaters.forEach(theater => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = theater.theater_id;
        row.insertCell(1).innerText = theater.name;
        row.insertCell(2).innerText = theater.total_shows;
      });
    } catch (err) {
      console.error('Failed to fetch most active theaters:', err);
    }
  }
  
  window.onload = fetchMostActiveTheaters;
  