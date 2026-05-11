async function fetchLowTicketSalesShows() {
    try {
      const response = await fetch('http://localhost:3000/LowTicketSalesShows');
      const shows = await response.json();
  
      const tbody = document.querySelector('#showsTable tbody');
      tbody.innerHTML = '';
  
      shows.forEach(show => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = show.show_id;
        row.insertCell(1).innerText = show.title;
        row.insertCell(2).innerText = show.theater;
        row.insertCell(3).innerText = show.total_bookings;
      });
    } catch (err) {
      console.error('Failed to fetch low ticket sales shows:', err);
    }
  }
  
  window.onload = fetchLowTicketSalesShows;
  