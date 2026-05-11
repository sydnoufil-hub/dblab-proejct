const showId = localStorage.getItem('selectedShowId');
const screenId = localStorage.getItem('selectedScreenId');
const userId = localStorage.getItem('loggedInUserId');

if (!showId || !screenId || !userId) {
  alert('Missing data. Please start from the movies page.');
  window.location.href = 'movies.html';
}

async function loadSeats() {
  try {
    // Get all seats for the selected screen
    const seatResponse = await fetch(`http://localhost:3000/Seats?screen_id=${screenId}`);
    const seats = await seatResponse.json();

    // Get booked seat IDs for the current show
    const bookedRes = await fetch(`http://localhost:3000/Shows/${showId}/booked-seats`);
    const bookedSeatIds = await bookedRes.json(); // array of seat_ids

    const tbody = document.getElementById('seatsTableBody');
    tbody.innerHTML = '';

    if (seats.length === 0) {
      const row = tbody.insertRow();
      const cell = row.insertCell(0);
      cell.colSpan = 5;
      cell.innerText = 'No seats found.';
      return;
    }

    seats.forEach(seat => {
      const row = document.createElement('tr');
      const isBooked = bookedSeatIds.includes(seat.seat_id);

      // Checkbox cell
      const selectCell = document.createElement('td');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = JSON.stringify(seat);
      checkbox.disabled = isBooked;
      checkbox.title = isBooked ? 'Already booked' : 'Available';
      selectCell.appendChild(checkbox);
      row.appendChild(selectCell);

      // Other cells
      row.innerHTML += `
        <td>${seat.seat_id}</td>
        <td>${seat.seat_number}</td>
        <td>${seat.seat_type}</td>
        <td>${seat.price}</td>
      `;

      if (isBooked) row.style.opacity = '0.5';
      tbody.appendChild(row);
    });
  } catch (error) {
    console.error('Error loading seats:', error.message || error);
    alert('Failed to load seats. Please try again.');
  }
}

function confirmBooking() {
  const selectedSeats = Array.from(document.querySelectorAll('input[type="checkbox"]:checked'))
    .map(input => JSON.parse(input.value));

  if (selectedSeats.length === 0) {
    alert('Please select at least one seat.');
    return;
  }

  localStorage.setItem('selectedSeats', JSON.stringify(selectedSeats));
  window.location.href = 'payment.html';
}

window.onload = loadSeats;
