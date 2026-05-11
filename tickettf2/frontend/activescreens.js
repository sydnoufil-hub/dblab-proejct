async function fetchActiveScreens() {
    try {
      const response = await fetch('http://localhost:3000/ActiveScreens');
      const data = await response.json();
  
      const tbody = document.querySelector('#activeScreensTable tbody');
      tbody.innerHTML = '';
  
      data.forEach(screen => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = screen.screen_id;
        row.insertCell(1).innerText = screen.theater;
        row.insertCell(2).innerText = screen.screen_number;
        row.insertCell(3).innerText = screen.running_shows;
      });
    } catch (error) {
      console.error('Error loading active screens:', error);
    }
  }
  
  window.onload = fetchActiveScreens;
  