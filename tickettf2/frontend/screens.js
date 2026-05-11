let screens = [];

// Fetch and display all screens
async function fetchScreens() {
  try {
    const response = await fetch('http://localhost:3000/Screens');
    const data = await response.json();
    screens = data;

    const tableBody = document.getElementById('screensTable').getElementsByTagName('tbody')[0];
    tableBody.innerHTML = '';

    screens.forEach(screen => {
      const row = tableBody.insertRow();
      row.insertCell(0).innerText = screen.screen_id;
      row.insertCell(1).innerText = screen.theater_id;
      row.insertCell(2).innerText = screen.screen_number;
      row.insertCell(3).innerText = screen.total_seats;

      const actionsCell = row.insertCell(4);

      // Edit button
      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.classList.add('action-btn', 'edit-btn');
      editBtn.onclick = () => editScreen(screen);
      actionsCell.appendChild(editBtn);

      // Delete button
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.classList.add('action-btn', 'delete-btn');
      deleteBtn.onclick = () => deleteScreen(screen.screen_id);
      actionsCell.appendChild(deleteBtn);
    });
  } catch (error) {
    console.error('Error fetching screens:', error);
  }
}

// Edit screen
function editScreen(screen) {
  document.getElementById('screen_id').value = screen.screen_id;
  document.getElementById('theater_id').value = screen.theater_id;
  document.getElementById('screen_number').value = screen.screen_number;
  document.getElementById('total_seats').value = screen.total_seats;

  document.querySelector('#addScreenForm button[type="submit"]').textContent = 'Update Screen';
  document.getElementById("addScreenForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
}

// Delete screen
async function deleteScreen(screenId) {
  if (confirm("Are you sure you want to delete this screen?")) {
    try {
      await fetch(`http://localhost:3000/Screens/${screenId}`, {
        method: 'DELETE',
      });
      fetchScreens();
    } catch (error) {
      console.error('Error deleting screen:', error);
    }
  }
}

// Add or update screen
document.getElementById('addScreenForm').addEventListener('submit', async function (event) {
  event.preventDefault();

  const screen_id = document.getElementById('screen_id').value;
  const theater_id = document.getElementById('theater_id').value;
  const screen_number = document.getElementById('screen_number').value;
  const total_seats = document.getElementById('total_seats').value;

  const screen = {
    theater_id,
    screen_number,
    total_seats
  };

  try {
    let response;
    if (screen_id) {
      response = await fetch(`http://localhost:3000/Screens/${screen_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(screen)
      });
    } else {
      response = await fetch('http://localhost:3000/Screens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(screen)
      });
    }

    if (response.ok) {
      alert(`Screen ${screen_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addScreenForm').reset();
      document.getElementById('screen_id').value = '';
      document.querySelector('#addScreenForm button[type="submit"]').textContent = 'Add Screen';
      fetchScreens();
    } else {
      alert('Failed to save screen.');
    }
  } catch (error) {
    console.error('Error saving screen:', error);
  }
});

// Load on page ready
window.onload = fetchScreens;
