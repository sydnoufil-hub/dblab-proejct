async function fetchFrequentBookers() {
    try {
      const response = await fetch('http://localhost:3000/FrequentBookers');
      const data = await response.json();
  
      const tbody = document.querySelector('#frequentBookersTable tbody');
      tbody.innerHTML = '';
  
      data.forEach(booker => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = booker.user_id;
        row.insertCell(1).innerText = booker.name;
        row.insertCell(2).innerText = booker.total_bookings;
      });
    } catch (err) {
      console.error('Failed to fetch frequent bookers:', err);
    }
  }
  
  window.onload = fetchFrequentBookers;
  