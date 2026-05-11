const v8 = require('msnodesqlv8');

const cs = 'Driver={ODBC Driver 17 for SQL Server};Server=DESKTOP-S58Q3OK\\SQLEXPRESS;Database=TicketWaala;Trusted_Connection=Yes;';

async function checkData() {
  console.log('Checking if Booking ID 8 and User ID 4 exist...\n');

  // Check User ID 4
  v8.query(cs, `SELECT user_id, name, email FROM Users WHERE user_id = 4`, (err, rows) => {
    if (err) {
      console.error('ERROR checking users:', err.message);
      return;
    }
    if (rows.length === 0) {
      console.log('❌ User ID 4 does NOT exist!');
    } else {
      console.log('✅ User ID 4 exists:', rows[0]);
    }
  });

  // Check Booking ID 8
  v8.query(cs, `SELECT booking_id, user_id, show_id FROM Bookings WHERE booking_id = 8`, (err, rows) => {
    if (err) {
      console.error('ERROR checking bookings:', err.message);
      return;
    }
    if (rows.length === 0) {
      console.log('❌ Booking ID 8 does NOT exist!');
    } else {
      console.log('✅ Booking ID 8 exists:', rows[0]);
    }
  });

  // Check if transaction ID already exists
  v8.query(cs, `SELECT transaction_id FROM Payments WHERE transaction_id = 'TXN-556213'`, (err, rows) => {
    if (err) {
      console.error('ERROR checking payments:', err.message);
      return;
    }
    if (rows.length === 0) {
      console.log('✅ Transaction ID is unique');
    } else {
      console.log('❌ Transaction ID already exists!');
    }
  });

  // List all valid booking IDs and user IDs
  setTimeout(() => {
    v8.query(cs, `SELECT TOP 10 booking_id, user_id FROM Bookings ORDER BY booking_id DESC`, (err, rows) => {
      if (err) {
        console.error('ERROR:', err.message);
        return;
      }
      console.log('\nLatest Bookings:');
      console.table(rows);
    });

    v8.query(cs, `SELECT TOP 10 user_id, name FROM Users ORDER BY user_id DESC`, (err, rows) => {
      if (err) {
        console.error('ERROR:', err.message);
        return;
      }
      console.log('\nLatest Users:');
      console.table(rows);
    });
  }, 1000);
}

checkData();
