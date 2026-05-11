let theaters = [];

// Function to fetch and display all theaters
async function fetchTheaters() {
    try {
        const response = await fetch('http://localhost:3000/theaters');
        const theatersData = await response.json();

        theaters = theatersData;
        const theatersTable = document.getElementById('theatersTable').getElementsByTagName('tbody')[0];
        theatersTable.innerHTML = '';

        theaters.forEach(theater => {
            const row = theatersTable.insertRow();
            row.insertCell(0).innerText = theater.theater_id;
            row.insertCell(1).innerText = theater.name;
            row.insertCell(2).innerText = theater.location;
            row.insertCell(3).innerText = theater.total_screens;

            const actionsCell = row.insertCell(4);

            // Edit Button
            const editButton = document.createElement('button');
            editButton.textContent = 'Edit';
            editButton.classList.add('btn', 'edit-btn');
            editButton.onclick = () => editTheater(theater.theater_id);
            actionsCell.appendChild(editButton);

            // Delete Button
            const deleteButton = document.createElement('button');
            deleteButton.textContent = 'Delete';
            deleteButton.classList.add('btn', 'delete-btn');
            deleteButton.onclick = () => deleteTheater(theater.theater_id);
            actionsCell.appendChild(deleteButton);
        });
    } catch (error) {
        console.error('Error fetching theaters:', error);
    }
}

// Function to handle editing a theater
function editTheater(theaterId) {
    const theater = theaters.find(t => t.theater_id === theaterId);

    if (theater) {
        document.getElementById('theater_id').value = theater.theater_id;
        document.getElementById('name').value = theater.name;
        document.getElementById('location').value = theater.location;
        document.getElementById('total_screens').value = theater.total_screens;
        document.getElementById('contact_info').value = theater.contact_info;

        // Show form when editing
        const form = document.getElementById("addTheaterForm");
        form.style.display = "block";

        // Change toggle button text
        const toggleBtn = document.getElementById("toggleFormBtn");
        if (toggleBtn) toggleBtn.textContent = "Hide Form";

        // Change submit button text
        document.querySelector('button[type="submit"]').textContent = 'Update Theater';
    }
}

// Function to handle deleting a theater
async function deleteTheater(theaterId) {
    if (confirm('Are you sure you want to delete this theater?')) {
        try {
            await fetch(`http://localhost:3000/theaters/${theaterId}`, {
                method: 'DELETE',
            });

            fetchTheaters();
        } catch (err) {
            console.error('Failed to delete theater', err);
            alert('Error deleting theater');
        }
    }
}

// Function to handle the form submission for adding or updating a theater
document.getElementById('addTheaterForm').addEventListener('submit', async function(event) {
    event.preventDefault();

    const theaterId = document.getElementById('theater_id').value;
    const name = document.getElementById('name').value;
    const location = document.getElementById('location').value;
    const total_screens = document.getElementById('total_screens').value;
    const contact_info = document.getElementById('contact_info').value;

    const theater = {
        theater_id: theaterId ? parseInt(theaterId) : undefined,
        name,
        location,
        total_screens,
        contact_info
    };

    try {
        let response;
        if (theaterId) {
            response = await fetch(`http://localhost:3000/theaters/${theaterId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(theater),
            });
        } else {
            response = await fetch('http://localhost:3000/theaters', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(theater),
            });
        }

        if (!response.ok) throw new Error('Error saving theater');

        // Reset form and refresh list
        document.getElementById('addTheaterForm').reset();
        document.querySelector('button[type="submit"]').textContent = 'Add Theater';
        fetchTheaters();

        // Hide form and reset toggle button
        document.getElementById("addTheaterForm").style.display = "none";
        const toggleBtn = document.getElementById("toggleFormBtn");
        if (toggleBtn) toggleBtn.textContent = "Add New Theater";

    } catch (err) {
        console.error('Failed to save theater', err);
        alert('Error saving theater');
    }
});

// Fetch theaters when the page loads
window.onload = fetchTheaters;
