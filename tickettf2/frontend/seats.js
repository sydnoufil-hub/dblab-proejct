let seats = [];

// Fetch and display all seats
async function fetchSeats() {
  try {
    const response = await fetch('http://localhost:3000/Seats');
    const data = await response.json();
    seats = data;

    const tableBody = document.getElementById('seatsTable').getElementsByTagName('tbody')[0];
    tableBody.innerHTML = '';

    seats.forEach(seat => {
      const row = tableBody.insertRow();
      row.insertCell(0).innerText = seat.seat_id;
      row.insertCell(1).innerText = seat.screen_id;
      row.insertCell(2).innerText = seat.seat_number;
      row.insertCell(3).innerText = seat.seat_type;
      row.insertCell(4).innerText = seat.price;

      const actionsCell = row.insertCell(5);

      // Edit Button
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.classList.add('action-btn', 'edit-btn');
      editBtn.onclick = () => editSeat(seat);
      actionsCell.appendChild(editBtn);

      // Delete Button
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.classList.add('action-btn', 'delete-btn');
      deleteBtn.onclick = () => deleteSeat(seat.seat_id);
      actionsCell.appendChild(deleteBtn);
    });
  } catch (error) {
    console.error('Error fetching seats:', error);
  }
}

// Edit seat
function editSeat(seat) {
  document.getElementById('seat_id').value = seat.seat_id;
  document.getElementById('screen_id').value = seat.screen_id;
  document.getElementById('seat_number').value = seat.seat_number;
  document.getElementById('seat_type').value = seat.seat_type;
  document.getElementById('price').value = seat.price;

  document.querySelector('#addSeatForm button[type="submit"]').textContent = 'Update Seat';
  document.getElementById("addSeatForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
}

// Delete seat
async function deleteSeat(seatId) {
  if (confirm("Are you sure you want to delete this seat?")) {
    try {
      await fetch(`http://localhost:3000/Seats/${seatId}`, {
        method: 'DELETE',
      });
      fetchSeats();
    } catch (error) {
      console.error('Error deleting seat:', error);
    }
  }
}

// Handle form submit for add/update
document.getElementById('addSeatForm').addEventListener('submit', async function (event) {
  event.preventDefault();

  const seat_id = document.getElementById('seat_id').value;
  const screen_id = document.getElementById('screen_id').value;
  const seat_number = document.getElementById('seat_number').value;
  const seat_type = document.getElementById('seat_type').value;
  const price = document.getElementById('price').value;

  const seat = {
    screen_id,
    seat_number,
    seat_type,
    price
  };

  try {
    let response;
    if (seat_id) {
      // Update
      response = await fetch(`http://localhost:3000/Seats/${seat_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(seat)
      });
    } else {
      // Add new
      response = await fetch('http://localhost:3000/Seats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(seat)
      });
    }

    if (response.ok) {
      alert(`Seat ${seat_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addSeatForm').reset();
      document.getElementById('seat_id').value = '';
      document.querySelector('#addSeatForm button[type="submit"]').textContent = 'Add Seat';
      fetchSeats();
    } else {
      alert('Failed to save seat.');
    }
  } catch (error) {
    console.error('Error saving seat:', error);
  }
});

// Initial load
window.onload = fetchSeats;
