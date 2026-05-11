const v8 = require('msnodesqlv8');

const cs = 'Driver={ODBC Driver 17 for SQL Server};Server=DESKTOP-S58Q3OK\\SQLEXPRESS;Database=TicketWaala;Trusted_Connection=Yes;';

v8.query(cs, `SELECT movie_id, title, genre, duration, rating FROM Movies WHERE LOWER(title) IN ('terminator', 'joker')`, (err, rows) => {
  if (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
  if (rows.length === 0) {
    console.log('No movies found with those titles.');
  } else {
    console.log('Found movies:');
    console.log(JSON.stringify(rows, null, 2));
  }
  process.exit(0);
});
