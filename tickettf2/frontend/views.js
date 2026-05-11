async function fetchViews() {
    try {
      const response = await fetch('http://localhost:3000/Views');
      const views = await response.json();
  
      const tbody = document
        .getElementById('viewsTable')
        .getElementsByTagName('tbody')[0];
      tbody.innerHTML = '';
  
      views.forEach(view => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = view.booking_id;
        row.insertCell(1).innerText = view.name;
        row.insertCell(2).innerText = parseFloat(view.total_price).toFixed(2);
        row.insertCell(3).innerText = new Date(view.booking_time).toLocaleString();
      });
    } catch (err) {
      console.error('Error loading views:', err);
    }
  }
  
  window.onload = fetchViews;
  