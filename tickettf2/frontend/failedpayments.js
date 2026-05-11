async function fetchFailedPayments() {
    try {
      const response = await fetch('http://localhost:3000/FailedPayments');
      const data = await response.json();
  
      const tbody = document.querySelector('#failedPaymentsTable tbody');
      tbody.innerHTML = '';
  
      data.forEach(payment => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = payment.payment_id;
        row.insertCell(1).innerText = payment.user_id;
        row.insertCell(2).innerText = payment.name;
      });
    } catch (err) {
      console.error('Failed to fetch failed payments:', err);
    }
  }
  
  window.onload = fetchFailedPayments;
  