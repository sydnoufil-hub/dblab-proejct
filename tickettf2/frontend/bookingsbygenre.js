async function fetchBookingsByGenre() {
    try {
      const response = await fetch('http://localhost:3000/BookingsByGenre');
      const data = await response.json();
  
      const tbody = document.querySelector('#bookingsByGenreTable tbody');
      tbody.innerHTML = '';
  
      data.forEach(entry => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = entry.genre;
        row.insertCell(1).innerText = entry.total_bookings;
      });
    } catch (error) {
      console.error('Error fetching bookings by genre:', error);
    }
  }
  
  window.onload = fetchBookingsByGenre;
  