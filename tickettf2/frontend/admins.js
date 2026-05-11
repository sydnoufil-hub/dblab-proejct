let admins = [];

// Fetch admins
async function fetchAdmins() {
  try {
    const response = await fetch('http://localhost:3000/Admins');
    const data = await response.json();
    admins = data;

    const tbody = document.getElementById('adminsTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';

    admins.forEach(admin => {
      const row = tbody.insertRow();
      row.insertCell(0).innerText = admin.admin_id;
      row.insertCell(1).innerText = admin.username;
      row.insertCell(2).innerText = admin.password;

      const actionsCell = row.insertCell(3);

      const editBtn = document.createElement('button');
      editBtn.textContent = 'Edit';
      editBtn.classList.add('action-btn', 'edit-btn');
      editBtn.onclick = () => editAdmin(admin);
      actionsCell.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = 'Delete';
      deleteBtn.classList.add('action-btn', 'delete-btn');
      deleteBtn.onclick = () => deleteAdmin(admin.admin_id);
      actionsCell.appendChild(deleteBtn);
    });
  } catch (error) {
    console.error('Error fetching admins:', error);
  }
}

// Edit admin
function editAdmin(admin) {
  document.getElementById('admin_id').value = admin.admin_id;
  document.getElementById('username').value = admin.username;
  document.getElementById('password').value = admin.password;

  document.querySelector('#addAdminForm button[type="submit"]').textContent = 'Update Admin';
  document.getElementById("addAdminForm").style.display = "block";
  document.getElementById("toggleFormBtn").textContent = "Hide Form";
}

// Delete admin
async function deleteAdmin(adminId) {
  if (confirm("Are you sure you want to delete this admin?")) {
    try {
      await fetch(`http://localhost:3000/Admins/${adminId}`, {
        method: 'DELETE',
      });
      fetchAdmins();
    } catch (error) {
      console.error('Error deleting admin:', error);
    }
  }
}

// Handle form submit
document.getElementById('addAdminForm').addEventListener('submit', async function (e) {
  e.preventDefault();

  const admin_id = document.getElementById('admin_id').value;
  const admin = {
    username: document.getElementById('username').value,
    password: document.getElementById('password').value,
  };

  try {
    let response;
    if (admin_id) {
      response = await fetch(`http://localhost:3000/Admins/${admin_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(admin),
      });
    } else {
      response = await fetch('http://localhost:3000/Admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(admin),
      });
    }

    if (response.ok) {
      alert(`Admin ${admin_id ? 'updated' : 'added'} successfully!`);
      document.getElementById('addAdminForm').reset();
      document.getElementById('admin_id').value = '';
      document.querySelector('#addAdminForm button[type="submit"]').textContent = 'Add Admin';
      fetchAdmins();
    } else {
      alert('Failed to save admin.');
    }
  } catch (error) {
    console.error('Error saving admin:', error);
  }
});

// On page load
window.onload = fetchAdmins;
