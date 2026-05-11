const sql = require('mssql/msnodesqlv8');

const config = {
    driver: 'msnodesqlv8',
    connectionString: `Driver={ODBC Driver 17 for SQL Server};Server=DESKTOP-S58Q3OK\\SQLEXPRESS;Database=TicketWaala;Trusted_Connection=Yes;`,
    options: {
        trustServerCertificate: true,
        trustedConnection: true,
        enableArithAbort: true,
    }
};

async function debug() {
    try {
        console.log('🔍 Connecting to TicketWaala database...\n');
        
        const pool = new sql.ConnectionPool(config);
        await pool.connect();
        
        // Check seats for show 22 (from the invoice screenshot)
        console.log('📊 Seats for Screen 1:');
        let result = await pool.request().query(
            'SELECT seat_id, screen_id, seat_number, seat_type, price FROM dbo.Seats WHERE screen_id = 1 ORDER BY seat_id'
        );
        console.table(result.recordset);
        console.log('');
        
        // Check shows
        console.log('📺 Shows data:');
        result = await pool.request().query(
            'SELECT TOP 5 show_id, movie_id, theater_id, screen_id, available_seats, price FROM dbo.Shows ORDER BY show_id DESC'
        );
        console.table(result.recordset);
        console.log('');
        
        // Check latest bookings
        console.log('📋 Latest Bookings:');
        result = await pool.request().query(
            'SELECT TOP 5 booking_id, user_id, show_id, total_price, payment_status FROM dbo.Bookings ORDER BY booking_id DESC'
        );
        console.table(result.recordset);
        console.log('');
        
        // Check latest payments
        console.log('💳 Latest Payments:');
        result = await pool.request().query(
            'SELECT TOP 5 booking_id, user_id, amount, payment_method, transaction_id, payment_status FROM dbo.Payments ORDER BY booking_id DESC'
        );
        console.table(result.recordset);
        console.log('');
        
        await pool.close();
        console.log('✅ Debug complete!');
        
    } catch (err) {
        console.error('❌ Error:', err.message);
    }
}

debug();
