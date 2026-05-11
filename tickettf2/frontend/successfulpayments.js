async function fetchSuccessfulPayments() {
    try {
      const response = await fetch('http://localhost:3000/SuccessfulPayments');
      const payments = await response.json();
  
      const tbody = document.querySelector('#paymentsTable tbody');
      tbody.innerHTML = '';
  
      payments.forEach(payment => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = payment.payment_id;
        row.insertCell(1).innerText = payment.user_id;
        row.insertCell(2).innerText = payment.name;
      });
    } catch (err) {
      console.error('Failed to fetch successful payments:', err);
    }
  }
  
  window.onload = fetchSuccessfulPayments;
  