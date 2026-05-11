let bookings = [];

// Fetch all bookings
async function fetchBookings() {
  try {
    const response = await fetch('http://localhost:3000/Bookings');
    const data = await response.json();
    bookings = data;

    const tbody = document.getElementById('bookingsTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';

    bookings.forEach(booking => {
      const row = tbody.insertRow();
      row.insertCell(0).innerText = booking.booking_id;
      row.insertCell(1).innerText = booking.user_id;
      row.insertCell(2).innerText = booking.show_id;
      row.insertCell(3).innerText = booking.total_price;
      row.insertCell(4).innerText = booking.payment_status;

      const actionsCell = row.insertCell(5);

      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.classList.add('action-btn', 'edit-btn');
      editBtn.onclick = () => editBooking(booking);
      actionsCell.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.classList.add('action-btn', 'delete-btn');
      deleteBtn.onclick = () => deleteBooking(booking.booking_id);
      actionsCell.appendChild(deleteBtn);
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
  }
}

// Edit booking
function editBooking(booking) {
  document.getElementById('booking_id').value = booking.booking_id;
  document.getElementById('user_id').value = booking.user_id;
  document.getElementById('show_id').value = booking.show_id;
  document.getElementById('total_price').value = booking.total_price;
  document.getElementById('payment_status').value = booking.payment_status;

  document.querySelector('#addBookingForm button[type="submit"]').textContent = 'Update Booking';
  document.getElementById("addBookingForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
}

// Delete booking
async function deleteBooking(bookingId) {
  if (confirm("Are you sure you want to delete this booking?")) {
    try {
      await fetch(`http://localhost:3000/Bookings/${bookingId}`, {
        method: 'DELETE',
      });
      fetchBookings();
    } catch (error) {
      console.error('Error deleting booking:', error);
    }
  }
}

// Add/Update booking
document.getElementById('addBookingForm').addEventListener('submit', async function (event) {
  event.preventDefault();

  const booking_id = document.getElementById('booking_id').value;
  const booking = {
    user_id: document.getElementById('user_id').value,
    show_id: document.getElementById('show_id').value,
    total_price: document.getElementById('total_price').value,
    payment_status: document.getElementById('payment_status').value
  };

  try {
    let response;
    if (booking_id) {
      response = await fetch(`http://localhost:3000/Bookings/${booking_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
    } else {
      response = await fetch('http://localhost:3000/Bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
    }

    if (response.ok) {
      alert(`Booking ${booking_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addBookingForm').reset();
      document.getElementById('booking_id').value = '';
      document.querySelector('#addBookingForm button[type="submit"]').textContent = 'Add Booking';
      fetchBookings();
    } else {
      alert('Failed to save booking.');
    }
  } catch (error) {
    console.error('Error saving booking:', error);
  }
});

// Initial load
window.onload = fetchBookings;
