// Sample users array for demo purposes (you'll be fetching from your backend)
let users = [];

// Function to fetch users from the server
async function fetchUsers() {
    try {
        const response = await fetch('http://localhost:3000/Users');
        const usersData = await response.json();

        users = usersData;
        const usersTable = document.getElementById('usersTable').getElementsByTagName('tbody')[0];
        usersTable.innerHTML = ''; // Clear table first

        users.forEach(user => {
            const row = usersTable.insertRow();

            row.insertCell(0).innerText = user.user_id;
            row.insertCell(1).innerText = user.name;
            row.insertCell(2).innerText = user.email;
            row.insertCell(3).innerText = user.phone_number;
            row.insertCell(4).innerText = user.role;
            row.insertCell(5).innerText = user.wallet_balance.toFixed(2);

            const actionsCell = row.insertCell(6);

            // Edit Button
            const editButton = document.createElement('button');
            editButton.textContent = 'Edit';
            editButton.classList.add('btn', 'edit-btn');
            editButton.onclick = () => editUser(user.user_id);
            actionsCell.appendChild(editButton);

            // Delete Button
            const deleteButton = document.createElement('button');
            deleteButton.textContent = 'Delete';
            deleteButton.classList.add('btn', 'delete-btn');
            deleteButton.onclick = () => deleteUser(user.user_id);
            actionsCell.appendChild(deleteButton);
        });
    } catch (error) {
        console.error('Error fetching users:', error);
    }
}

// Function to handle editing a user
function editUser(userId) {
    const user = users.find(u => u.user_id === userId);

    if (user) {
        // Pre-fill the form
        document.getElementById('user_id').value = user.user_id;
        document.getElementById('name').value = user.name;
        document.getElementById('email').value = user.email;
        document.getElementById('phone_number').value = user.phone_number;
        document.getElementById('password').value = '';
        document.getElementById('role').value = user.role;
        document.getElementById('wallet_balance').value = user.wallet_balance;

        // Show the form
        const form = document.getElementById("addUserForm");
        form.style.display = "block";

        // Update the toggle button text
        const toggleBtn = document.getElementById("toggleFormBtn");
        if (toggleBtn) toggleBtn.textContent = "Hide Form";

        // Change submit button text
        document.querySelector('button[type="submit"]').textContent = 'Update User';
    }
}

// Function to handle deleting a user
async function deleteUser(userId) {
    if (confirm('Are you sure you want to delete this user?')) {
        try {
            await fetch(`http://localhost:3000/Users/${userId}`, {
                method: 'DELETE',
            });

            users = users.filter(user => user.user_id !== userId);
            fetchUsers();
        } catch (err) {
            console.error('Failed to delete user', err);
            alert('Error deleting user');
        }
    }
}

// Function to handle form submission for adding or updating a user
document.getElementById('addUserForm').addEventListener('submit', async function (event) {
    event.preventDefault();

    const userId = document.getElementById('user_id').value;
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const phone_number = document.getElementById('phone_number').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;
    const wallet_balance = document.getElementById('wallet_balance').value;

    const user = {
        user_id: userId ? parseInt(userId) : undefined,
        name,
        email,
        phone_number,
        role,
        wallet_balance: parseFloat(wallet_balance),
    };

    if (password) {
        user.password = password;
    }

    try {
        let response;
        if (userId) {
            response = await fetch(`http://localhost:3000/Users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(user),
            });
        } else {
            response = await fetch('http://localhost:3000/Users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(user),
            });
        }

        if (!response.ok) throw new Error('Error saving user');

        // Reset form and refresh list
        document.getElementById('addUserForm').reset();
        document.querySelector('button[type="submit"]').textContent = 'Add User';
        fetchUsers();

        // Hide form and reset toggle button
        document.getElementById("addUserForm").style.display = "none";
        const toggleBtn = document.getElementById("toggleFormBtn");
        if (toggleBtn) toggleBtn.textContent = "Add New User";

    } catch (err) {
        console.error('Failed to save user', err);
        alert('Error saving user');
    }
});

// Fetch users on page load
window.onload = fetchUsers;
