let bookedSeats = [];

async function getBookedSeatIdsForShow(showId) {
  try {
    const response = await fetch('http://localhost:3000/Booked_Seats');
    const data = await response.json();
    const filtered = data.filter(seat => seat.show_id === parseInt(showId));
    return filtered.map(seat => seat.seat_id);
  } catch (error) {
    console.error("Error fetching booked seats:", error);
    return [];
  }
}

async function renderSeatGrid() {
  const seatGrid = document.getElementById('seatGrid');
  seatGrid.innerHTML = '';

  const showId = document.getElementById('show_id').value;
  const bookedSeatIds = showId ? await getBookedSeatIdsForShow(showId) : [];

  for (let i = 1; i <= 25; i++) {
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.cursor = 'pointer';
    label.style.opacity = bookedSeatIds.includes(i) ? '0.5' : '1';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = i;
    checkbox.name = 'seat_ids';
    checkbox.disabled = bookedSeatIds.includes(i);
    checkbox.style.marginRight = '6px';

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(`Seat ${i}`));
    seatGrid.appendChild(label);
  }
}

async function fetchBookedSeats() {
  try {
    const response = await fetch('http://localhost:3000/Booked_Seats');
    const data = await response.json();
    bookedSeats = data;

    const tbody = document.querySelector('#bookedSeatsTable tbody');
    tbody.innerHTML = '';

    bookedSeats.forEach((seat, index) => {
      const row = tbody.insertRow();
      row.insertCell(0).innerText = seat.booking_id;
      row.insertCell(1).innerText = seat.seat_id;
      row.insertCell(2).innerText = seat.show_id;

      const actionsCell = row.insertCell(3);
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.classList.add('action-btn', 'delete-btn');
      deleteBtn.onclick = () => deleteSeat(seat.booking_id, seat.seat_id);
      actionsCell.appendChild(deleteBtn);
    });
  } catch (error) {
    console.error('Error fetching booked seats:', error);
  }
}

async function deleteSeat(bookingId, seatId) {
  if (confirm("Are you sure you want to delete this booked seat?")) {
    try {
      await fetch(`http://localhost:3000/Booked_Seats/${bookingId}/${seatId}`, {
        method: 'DELETE',
      });
      fetchBookedSeats();
      renderSeatGrid(); // Refresh disabled checkboxes
    } catch (error) {
      console.error('Error deleting booked seat:', error);
    }
  }
}

document.getElementById('bookSeatForm').addEventListener('submit', async function (e) {
  e.preventDefault();

  const booking_id = parseInt(document.getElementById('booking_id').value);
  const show_id = parseInt(document.getElementById('show_id').value);

  const selectedCheckboxes = Array.from(document.querySelectorAll('input[name="seat_ids"]:checked'));
  const seat_ids = selectedCheckboxes.map(cb => parseInt(cb.value));

  if (seat_ids.length === 0) {
    alert('Please select at least one seat.');
    return;
  }

  const seatData = {
    booking_id,
    show_id,
    seat_ids
  };

  try {
    const response = await fetch('http://localhost:3000/Booked_Seats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(seatData)
    });

    if (response.ok) {
      alert('Seats booked successfully!');
      document.getElementById('bookSeatForm').reset();
      await fetchBookedSeats();
      renderSeatGrid();
    } else {
      const err = await response.json();
      alert('Booking failed: ' + (err.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error booking seats:', error);
  }
});

// Re-render seat grid when show_id input changes
document.getElementById('show_id').addEventListener('input', renderSeatGrid);

window.onload = () => {
  fetchBookedSeats();
  renderSeatGrid();
};
