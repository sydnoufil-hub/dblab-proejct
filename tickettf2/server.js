const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

require('dotenv').config({ override: true });

const useWindowsAuth = (process.env.DB_AUTH_MODE || 'sql').toLowerCase() === 'windows';
const sql = useWindowsAuth ? require('mssql/msnodesqlv8') : require('mssql');

const app = express();
app.use(cors());
app.use(express.json()); // Enable JSON body parsing
const legacyFrontendPath = path.join(__dirname, 'frontend');
const reactBuildPath = path.join(__dirname, 'client', 'dist');

app.use('/legacy', express.static(legacyFrontendPath));
if (fs.existsSync(reactBuildPath)) {
  app.use(express.static(reactBuildPath));
} else {
  app.use(express.static(legacyFrontendPath));
}


const dbServer = process.env.DB_SERVER || 'localhost';
const dbName = process.env.DB_NAME || 'TicketWaala';
const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined;
const dbInstance = process.env.DB_INSTANCE || '';
const dbTrustCert = (process.env.DB_TRUST_SERVER_CERTIFICATE || 'true') === 'true';
const odbcDriver = process.env.DB_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server';
const dbConnectionTimeout = process.env.DB_CONNECTION_TIMEOUT ? Number(process.env.DB_CONNECTION_TIMEOUT) : 30000;
const dbRequestTimeout = process.env.DB_REQUEST_TIMEOUT ? Number(process.env.DB_REQUEST_TIMEOUT) : 30000;

function buildServerTarget() {
  if (dbPort) {
    return dbServer;
  }

  if (dbInstance) {
    return `${dbServer}\\${dbInstance}`;
  }

  return dbServer;
}

const baseDbConfig = {
  server: buildServerTarget(),
  database: dbName,
  connectionTimeout: dbConnectionTimeout,
  requestTimeout: dbRequestTimeout,
  options: {
    trustServerCertificate: dbTrustCert,
    trustedConnection: useWindowsAuth,
    enableArithAbort: true,
    encrypt: false,
  },
  ...(dbPort ? { port: dbPort } : {})
};

const config = useWindowsAuth
  ? {
      driver: 'msnodesqlv8',
      connectionString: `Driver={${odbcDriver}};Server=${dbInstance ? `${dbServer}\\${dbInstance}` : dbServer};Database=${dbName};Trusted_Connection=Yes;`,
      options: {
        trustServerCertificate: dbTrustCert,
        trustedConnection: true,
        enableArithAbort: true,
      },
    }
  : {
      ...baseDbConfig,
      user: process.env.DB_USER || 'sa',
      password: process.env.DB_PASSWORD || '1234',
    };

const DEFAULT_PORT = 3000;
const START_PORT = Number(process.env.PORT || DEFAULT_PORT);

// Helper function to validate URLs
function isValidUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch {
    return false;
  }
}

// **Create (Insert User)**
app.post('/Users', async (req, res) => {
    const { name, email, password, phone_number, role, wallet_balance, registered_at } = req.body;
    const normalizedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim();
    const normalizedPassword = String(password || '').trim();
    const normalizedPhone = String(phone_number || '').trim();

    if (!normalizedName || !normalizedEmail || !normalizedPassword || !normalizedPhone) {
      return res.status(400).json({ error: 'Kindly fill credentials.' });
    }

    if (normalizedPassword.length < 8) {
      return res.status(400).json({ error: 'Password should be of 8 digits.' });
    }
  
    try {
      const pool = await sql.connect(config);

      const duplicateCheck = await pool.request()
        .input('name', sql.NVarChar, normalizedName)
        .input('email', sql.NVarChar, normalizedEmail)
        .query(`
          SELECT TOP 1 user_id
          FROM Users
          WHERE LOWER(name) = LOWER(@name) OR LOWER(email) = LOWER(@email)
        `);

      if (duplicateCheck.recordset.length > 0) {
        return res.status(409).json({ error: 'Credentials already in use. Please use something else.' });
      }

      await pool.request()
        .input('name', sql.NVarChar, normalizedName)
        .input('email', sql.NVarChar, normalizedEmail)
        .input('password', sql.NVarChar, normalizedPassword)
        .input('phone_number', sql.NVarChar, normalizedPhone)
        .input('role', sql.NVarChar, role)
        .input('wallet_balance', sql.Decimal, wallet_balance)
        .input('registered_at', sql.DateTime, registered_at)
        .query(`INSERT INTO Users (name, email, password, phone_number, role, wallet_balance, registered_at)
                VALUES (@name, @email, @password, @phone_number, @role, @wallet_balance, @registered_at)`);
  
      res.status(201).json({ message: 'User registered' });
    } catch (err) {
      console.error(err);
      if (err?.number === 2601 || err?.number === 2627) {
        return res.status(409).json({ error: 'Credentials already in use. Please use something else.' });
      }
      res.status(500).json({ error: 'Registration failed' });
    }
  });
  
// **Read (Get all Users)**
app.get('/Users', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Users');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database query failed' });
    }
});

// **Update (Modify an existing User)**
app.put('/Users/:user_id', async (req, res) => {
    const { user_id } = req.params;
    const { name, email, phone_number, password, role, wallet_balance } = req.body;

    try {
        const pool = await sql.connect(config);

        // If a password is provided, update it, otherwise don't change it
        const query = `
            UPDATE Users 
            SET name = @name, email = @email, phone_number = @phone_number, 
                role = @role, wallet_balance = @wallet_balance 
            ${password ? ', password = @password' : ''}
            WHERE user_id = @user_id
        `;

        const request = pool.request()
            .input('user_id', sql.Int, user_id)
            .input('name', sql.NVarChar, name)
            .input('email', sql.NVarChar, email)
            .input('phone_number', sql.NVarChar, phone_number)
            .input('role', sql.NVarChar, role)
            .input('wallet_balance', sql.Decimal, wallet_balance);

        if (password) {
            request.input('password', sql.NVarChar, password); // Only add password if it's provided
        }

        await request.query(query);
        res.json({ message: 'User updated successfully' });
    } catch (err) {
        console.error('Error updating user:', err);
        res.status(500).json({ error: 'Failed to update user' });
    }
});
// **Delete (Remove User)**
app.delete('/Users/:user_id', async (req, res) => {
    const { user_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('user_id', sql.Int, user_id)
            .query('DELETE FROM Users WHERE user_id = @user_id');

        if (result.rowsAffected[0] > 0) {
            res.status(200).json({ message: 'User deleted successfully' });
        } else {
            res.status(404).json({ error: 'User not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// **Create a new theater**
app.post('/theaters', async (req, res) => {
    const { name, location, total_screens, contact_info } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('name', sql.NVarChar, name)
            .input('location', sql.NVarChar, location)
            .input('total_screens', sql.Int, total_screens)
            .input('contact_info', sql.NVarChar, contact_info)
            .query('INSERT INTO Theaters (name, location, total_screens, contact_info) VALUES (@name, @location, @total_screens, @contact_info)');
        res.status(201).json({ message: 'Theater added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add theater' });
    }
});

// **Get all theaters**
app.get('/theaters', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Theaters');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch theaters' });
    }
});

// **Update a theater**
app.put('/theaters/:theater_id', async (req, res) => {
    const { theater_id } = req.params;
    const { name, location, total_screens, contact_info } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('theater_id', sql.Int, theater_id)
            .input('name', sql.NVarChar, name)
            .input('location', sql.NVarChar, location)
            .input('total_screens', sql.Int, total_screens)
            .input('contact_info', sql.NVarChar, contact_info)
            .query('UPDATE Theaters SET name = @name, location = @location, total_screens = @total_screens, contact_info = @contact_info WHERE theater_id = @theater_id');
        res.json({ message: 'Theater updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update theater' });
    }
});

// **Delete a theater**
app.delete('/theaters/:theater_id', async (req, res) => {
    const { theater_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('theater_id', sql.Int, theater_id)
            .query('DELETE FROM Theaters WHERE theater_id = @theater_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Theater deleted successfully' });
        } else {
            res.status(404).json({ error: 'Theater not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete theater' });
    }
});
app.post('/Bookings', async (req, res) => {
  const { user_id, show_id, seat_ids, payment_method, transaction_id } = req.body;

  try {
    // Validate required fields
    if (!user_id || !show_id || !Array.isArray(seat_ids) || seat_ids.length === 0) {
      return res.status(400).json({ error: 'Missing or invalid: user_id, show_id, or seat_ids' });
    }
    
    if (!payment_method) {
      return res.status(400).json({ error: 'Missing payment_method' });
    }

    if (!transaction_id) {
      return res.status(400).json({ error: 'Missing transaction_id' });
    }

    // Convert seat_ids array to comma-separated string
    const seatList = seat_ids.join(',');

    const pool = await sql.connect(config);
    
    // Call the atomic booking transaction procedure
    const result = await pool.request()
      .input('UserId', sql.Int, user_id)
      .input('ShowId', sql.Int, show_id)
      .input('SeatList', sql.NVarChar(sql.MAX), seatList)
      .input('PaymentMethod', sql.VarChar(10), payment_method)
      .input('TransactionId', sql.VarChar(255), transaction_id)
      .execute('sp_BookTickets');

    const resultData = result.recordset[0];

    if (resultData.status === 'Success') {
      res.status(201).json({
        booking_id: resultData.booking_id,
        total_price: resultData.total_price,
        status: 'Success',
        message: 'Booking completed successfully'
      });
    } else {
      res.status(400).json({
        status: 'Failed',
        error: resultData.error_message || 'Booking failed',
        error_number: resultData.error_number
      });
    }

  } catch (err) {
    console.error("Booking transaction failed:", err);
    res.status(500).json({ error: 'Booking failed', details: err.message });
  }
});

// **Cancel a booking with refund**
app.post('/Bookings/:booking_id/cancel', async (req, res) => {
  const { booking_id } = req.params;
  const { user_id } = req.body;

  if (!user_id) {
    return res.status(400).json({ error: 'Missing user_id' });
  }

  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('BookingId', sql.Int, booking_id)
      .input('UserId', sql.Int, user_id)
      .execute('sp_CancelBooking');

    const resultData = result.recordset[0];

    if (resultData.status === 'Success') {
      res.json({
        booking_id: Number(booking_id),
        refund_amount: resultData.refund_amount,
        seat_count: resultData.seat_count,
        status: 'Success',
        message: 'Booking cancelled and refunded successfully'
      });
    } else {
      res.status(400).json({
        status: 'Failed',
        error: resultData.error_message || 'Cancellation failed',
        error_number: resultData.error_number
      });
    }
  } catch (err) {
    console.error('Cancellation failed:', err);
    res.status(500).json({ error: 'Cancellation failed', details: err.message });
  }
});

// **Recommend shows for a movie**
app.get('/Shows/Recommend/:movie_id', async (req, res) => {
  const { movie_id } = req.params;
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('MovieId', sql.Int, Number(movie_id))
      .execute('sp_RecommendShows');

    res.json(result.recordset || []);
  } catch (err) {
    console.error('Failed to load recommended shows:', err);
    res.status(500).json({ error: 'Failed to load recommended shows' });
  }
});


// **Get all bookings**
app.get('/Bookings', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Bookings');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve bookings' });
    }
});

// **Update a booking**
app.put('/Bookings/:booking_id', async (req, res) => {
    const { booking_id } = req.params;
    const { user_id, show_id, total_price, payment_status } = req.body;

    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('booking_id', sql.Int, booking_id)
            .input('user_id', sql.Int, user_id)
            .input('show_id', sql.Int, show_id)
            .input('total_price', sql.Decimal(10, 2), total_price)
            .input('payment_status', sql.NVarChar, payment_status)
            .query(`UPDATE Bookings 
                    SET user_id = @user_id, show_id = @show_id, 
                        total_price = @total_price, payment_status = @payment_status
                    WHERE booking_id = @booking_id`);

        res.json({ message: 'Booking updated successfully' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update booking' });
    }
});

// **Delete a booking**
app.delete('/Bookings/:booking_id', async (req, res) => {
    const { booking_id } = req.params;

    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('booking_id', sql.Int, booking_id)
            .query('DELETE FROM Bookings WHERE booking_id = @booking_id');

        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Booking deleted successfully' });
        } else {
            res.status(404).json({ error: 'Booking not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete booking' });
    }
});

// **Create a new show**
app.post('/shows', async (req, res) => {
    const { movie_id, theater_id, screen_id, show_time, available_seats, price } = req.body;
    try {
        const pool = await sql.connect(config);
        // get duration of the movie to calculate end time
        const movieRes = await pool.request().input('movie_id', sql.Int, movie_id).query('SELECT duration FROM Movies WHERE movie_id = @movie_id');
        if (!movieRes.recordset.length) {
          return res.status(400).json({ error: 'Invalid movie_id' });
        }
        const duration = movieRes.recordset[0].duration;
        const newStart = new Date(show_time);
        const newEnd = new Date(newStart.getTime() + duration * 60000);

        // check for conflicting shows on the same screen
        const conflictQuery = `
          SELECT TOP 1 s.show_id
          FROM Shows s
          JOIN Movies m ON s.movie_id = m.movie_id
          WHERE s.screen_id = @screen_id
            AND NOT (DATEADD(minute, m.duration, s.show_time) <= @newStart OR s.show_time >= @newEnd)
        `;
        const conflict = await pool.request()
          .input('screen_id', sql.Int, screen_id)
          .input('newStart', sql.DateTime, newStart)
          .input('newEnd', sql.DateTime, newEnd)
          .query(conflictQuery);

        if (conflict.recordset.length > 0) {
          return res.status(409).json({ error: 'A show already exists on this screen at the requested time' });
        }

        await pool.request()
            .input('movie_id', sql.Int, movie_id)
            .input('theater_id', sql.Int, theater_id)
            .input('screen_id', sql.Int, screen_id)
            .input('show_time', sql.DateTime, show_time)
            .input('available_seats', sql.Int, available_seats)
            .input('price', sql.Decimal(10, 2), price)
            .query(`INSERT INTO Shows (movie_id, theater_id, screen_id, show_time, available_seats, price)
                    VALUES (@movie_id, @theater_id, @screen_id, @show_time, @available_seats, @price)`);
        res.status(201).json({ message: 'Show added successfully' });
    } catch (err) {
        console.error('Error adding show:', err.message);
        res.status(500).json({ error: 'Failed to add show', details: err.message });
    }
});

// **Get all shows**
app.get('/Shows/:show_id/booked-seats', async (req, res) => {
  const showId = req.params.show_id;

  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('show_id', sql.Int, showId)
      .query(`
        SELECT seat_id 
        FROM Booked_Seats 
        WHERE show_id = @show_id
      `);

    const seatIds = result.recordset.map(row => row.seat_id);
    res.json(seatIds); // ✅ frontend expects [1, 2, 3]
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch booked seats for show' });
  }
});


// **Update a show**
app.put('/shows/:show_id', async (req, res) => {
    const { show_id } = req.params;
    const { movie_id, theater_id, screen_id, show_time, available_seats, price } = req.body;
    try {
        const pool = await sql.connect(config);
        // get duration of the movie to calculate end time
        const movieRes = await pool.request().input('movie_id', sql.Int, movie_id).query('SELECT duration FROM Movies WHERE movie_id = @movie_id');
        if (!movieRes.recordset.length) {
          return res.status(400).json({ error: 'Invalid movie_id' });
        }
        const duration = movieRes.recordset[0].duration;
        const newStart = new Date(show_time);
        const newEnd = new Date(newStart.getTime() + duration * 60000);

        // check for conflicting shows on the same screen excluding this show
        const conflictQuery = `
          SELECT TOP 1 s.show_id
          FROM Shows s
          JOIN Movies m ON s.movie_id = m.movie_id
          WHERE s.screen_id = @screen_id AND s.show_id <> @show_id
            AND NOT (DATEADD(minute, m.duration, s.show_time) <= @newStart OR s.show_time >= @newEnd)
        `;
        const conflict = await pool.request()
          .input('screen_id', sql.Int, screen_id)
          .input('show_id', sql.Int, show_id)
          .input('newStart', sql.DateTime, newStart)
          .input('newEnd', sql.DateTime, newEnd)
          .query(conflictQuery);

        if (conflict.recordset.length > 0) {
          return res.status(409).json({ error: 'A show already exists on this screen at the requested time' });
        }

        await pool.request()
            .input('show_id', sql.Int, show_id)
            .input('movie_id', sql.Int, movie_id)
            .input('theater_id', sql.Int, theater_id)
            .input('screen_id', sql.Int, screen_id)
            .input('show_time', sql.DateTime, show_time)
            .input('available_seats', sql.Int, available_seats)
            .input('price', sql.Decimal(10, 2), price)
            .query(`UPDATE Shows SET movie_id = @movie_id, theater_id = @theater_id, screen_id = @screen_id, 
                    show_time = @show_time, available_seats = @available_seats, price = @price 
                    WHERE show_id = @show_id`);
        res.json({ message: 'Show updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update show' });
    }
});

// **Delete a show**
app.delete('/shows/:show_id', async (req, res) => {
    const { show_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('show_id', sql.Int, show_id)
            .query('DELETE FROM Shows WHERE show_id = @show_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Show deleted successfully' });
        } else {
            res.status(404).json({ error: 'Show not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete show' });
    }
});

// Create a booked seat entry
// POST /Booked_Seats
app.post('/Booked_Seats', async (req, res) => {
  const { booking_id, show_id, seat_ids } = req.body;

  if (!Array.isArray(seat_ids) || seat_ids.length === 0 || !show_id) {
    return res.status(400).json({ error: 'Seat IDs array and show_id are required' });
  }

  try {
    const pool = await sql.connect(config);
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    const request = new sql.Request(transaction);

    // Build the VALUES clause dynamically
    const valuesClause = seat_ids
      .map((_, i) => `SELECT @booking_id AS booking_id, @show_id AS show_id, @seat_id${i} AS seat_id`)
      .join(' UNION ALL ');

    request.input('booking_id', sql.Int, booking_id);
    request.input('show_id', sql.Int, show_id);
    seat_ids.forEach((seatId, i) => {
      request.input(`seat_id${i}`, sql.Int, seatId);
    });

    // Check if any seat is already booked for this show
    const duplicateCheckQuery = `
      SELECT * FROM Booked_Seats
      WHERE show_id = @show_id AND seat_id IN (${seat_ids.map((_, i) => `@seat_id${i}`).join(', ')})
    `;
    const duplicateCheck = await request.query(duplicateCheckQuery);

    if (duplicateCheck.recordset.length > 0) {
      await transaction.rollback();
      return res.status(409).json({ error: 'One or more selected seats are already booked for this show' });
    }

    // Proceed with inserting into Booked_Seats
    const insertQuery = `
      INSERT INTO Booked_Seats (booking_id, show_id, seat_id)
      ${valuesClause}
    `;
    await request.query(insertQuery);
    await transaction.commit();

    res.status(201).json({ message: 'Booked seats inserted successfully.' });
  } catch (error) {
    console.error('Booked_Seats error:', error);
    res.status(500).json({ error: 'Booking seats failed.' });
  }
});



// Get all booked seats
app.get('/Booked_Seats', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Booked_Seats');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve booked seats' });
    }
});

// Delete a booked seat entry
app.delete('/Booked_Seats/:booking_id/:seat_id', async (req, res) => {
    const { booking_id, seat_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('booking_id', sql.Int, booking_id)
            .input('seat_id', sql.Int, seat_id)
            .query('DELETE FROM Booked_Seats WHERE booking_id = @booking_id AND seat_id = @seat_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Booked seat deleted successfully' });
        } else {
            res.status(404).json({ error: 'Booked seat not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete booked seat' });
    }
});
// Create a seat entry
app.post('/Seats', async (req, res) => {
  const { screen_id, seat_number, seat_type, price } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
      .input('screen_id', sql.Int, screen_id)
            .input('seat_number', sql.VarChar(10), seat_number)
            .input('seat_type', sql.VarChar(10), seat_type)
            .input('price', sql.Decimal(10, 2), price)
      .query(`INSERT INTO Seats (screen_id, seat_number, seat_type, price) VALUES (@screen_id, @seat_number, @seat_type, @price)`);
        res.status(201).json({ message: 'Seat added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add seat' });
    }
});

// Get all seats
app.get('/Seats', async (req, res) => {
    try {
        const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT s.*, sc.theater_id AS screen_theater_id, sc.screen_number, t.name AS theater_name
      FROM Seats s
      LEFT JOIN Screens sc ON s.screen_id = sc.screen_id
      LEFT JOIN Theaters t ON sc.theater_id = t.theater_id
    `);
    res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve seats' });
    }
});

// Update a seat entry
app.put('/Seats/:seat_id', async (req, res) => {
    const { seat_id } = req.params;
  const { screen_id, seat_number, seat_type, price } = req.body;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('seat_id', sql.Int, seat_id)
      .input('screen_id', sql.Int, screen_id)
            .input('seat_number', sql.VarChar(10), seat_number)
            .input('seat_type', sql.VarChar(10), seat_type)
            .input('price', sql.Decimal(10, 2), price)
      .query(`UPDATE Seats SET screen_id = @screen_id, seat_number = @seat_number, seat_type = @seat_type, price = @price WHERE seat_id = @seat_id`);
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Seat updated successfully' });
        } else {
            res.status(404).json({ error: 'Seat not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update seat' });
    }
});

// Delete a seat entry
app.delete('/Seats/:seat_id', async (req, res) => {
    const { seat_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('seat_id', sql.Int, seat_id)
            .query('DELETE FROM Seats WHERE seat_id = @seat_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Seat deleted successfully' });
        } else {
            res.status(404).json({ error: 'Seat not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete seat' });
    }
});

// **Screens CRUD Operations**

// Create a screen
app.post('/Screens', async (req, res) => {
    const { theater_id, screen_number, total_seats } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('theater_id', sql.Int, theater_id)
            .input('screen_number', sql.Int, screen_number)
            .input('total_seats', sql.Int, total_seats)
            .query(`INSERT INTO Screens (theater_id, screen_number, total_seats) VALUES (@theater_id, @screen_number, @total_seats)`);
        res.status(201).json({ message: 'Screen added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add screen' });
    }
});

// Get all screens
app.get('/Screens', async (req, res) => {
    try {
        const pool = await sql.connect(config);
    const theaterId = req.query.theater_id ? Number(req.query.theater_id) : null;
    const request = pool.request();
    const query = theaterId
      ? await request.input('theater_id', sql.Int, theaterId).query('SELECT * FROM Screens WHERE theater_id = @theater_id')
      : await request.query('SELECT * FROM Screens');
    res.json(query.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve screens' });
    }
});

// Update a screen
app.put('/Screens/:screen_id', async (req, res) => {
    const { screen_id } = req.params;
    const { theater_id, screen_number, total_seats } = req.body;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('screen_id', sql.Int, screen_id)
            .input('theater_id', sql.Int, theater_id)
            .input('screen_number', sql.Int, screen_number)
            .input('total_seats', sql.Int, total_seats)
            .query(`UPDATE Screens SET theater_id = @theater_id, screen_number = @screen_number, total_seats = @total_seats WHERE screen_id = @screen_id`);
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Screen updated successfully' });
        } else {
            res.status(404).json({ error: 'Screen not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update screen' });
    }
});

// Delete a screen
app.delete('/Screens/:screen_id', async (req, res) => {
    const { screen_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('screen_id', sql.Int, screen_id)
            .query('DELETE FROM Screens WHERE screen_id = @screen_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Screen deleted successfully' });
        } else {
            res.status(404).json({ error: 'Screen not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete screen' });
    }
});

// **Reviews CRUD Operations**

// Create a review
app.post('/Reviews', async (req, res) => {
    const { user_id, movie_id, rating, review_text } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('user_id', sql.Int, user_id)
            .input('movie_id', sql.Int, movie_id)
            .input('rating', sql.Int, rating)
            .input('review_text', sql.NVarChar, review_text)
            .query(`INSERT INTO Reviews (user_id, movie_id, rating, review_text, review_date) VALUES (@user_id, @movie_id, @rating, @review_text, GETDATE())`);
        res.status(201).json({ message: 'Review added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add review' });
    }
});

// Get all reviews
app.get('/Reviews', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Reviews');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve reviews' });
    }
});

// Update a review
app.put('/Reviews/:review_id', async (req, res) => {
    const { review_id } = req.params;
    const { rating, review_text } = req.body;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('review_id', sql.Int, review_id)
            .input('rating', sql.Int, rating)
            .input('review_text', sql.NVarChar, review_text)
            .query(`UPDATE Reviews SET rating = @rating, review_text = @review_text WHERE review_id = @review_id`);
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Review updated successfully' });
        } else {
            res.status(404).json({ error: 'Review not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update review' });
    }
});

// Delete a review
app.delete('/Reviews/:review_id', async (req, res) => {
    const { review_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('review_id', sql.Int, review_id)
            .query('DELETE FROM Reviews WHERE review_id = @review_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Review deleted successfully' });
        } else {
            res.status(404).json({ error: 'Review not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete review' });
    }
});

// **Payments CRUD Operations**

// Create a payment
app.post('/Payments', async (req, res) => {
  const { booking_id, user_id, amount, payment_method, transaction_id } = req.body;

  try {
    const pool = await sql.connect(config);

    // Check wallet balance
    const result = await pool.request()
      .input('user_id', sql.Int, user_id)
      .query('SELECT wallet_balance FROM Users WHERE user_id = @user_id');

    const walletBalance = result.recordset[0]?.wallet_balance || 0;

    if (payment_method === 'Wallet' && walletBalance < amount) {
      return res.status(400).json({ error: 'Insufficient wallet balance' });
    }

    // Insert Payment
    await pool.request()
      .input('booking_id', sql.Int, booking_id)
      .input('user_id', sql.Int, user_id)
      .input('amount', sql.Decimal(10, 2), amount)
      .input('payment_method', sql.VarChar(10), payment_method)
      .input('transaction_id', sql.VarChar(255), transaction_id)
      .input('payment_status', sql.VarChar(20), 'Success')
      .query(`
        INSERT INTO Payments (booking_id, user_id, amount, payment_method, transaction_id, payment_status, payment_date)
        VALUES (@booking_id, @user_id, @amount, @payment_method, @transaction_id, @payment_status, GETDATE())
      `);

    // Deduct wallet
    if (payment_method === 'Wallet') {
      await pool.request()
        .input('user_id', sql.Int, user_id)
        .input('amount', sql.Decimal(10, 2), amount)
        .query('UPDATE Users SET wallet_balance = wallet_balance - @amount WHERE user_id = @user_id');
    }

    res.status(201).json({ message: 'Payment added & wallet updated' });

  } catch (err) {
    console.error('Payment error:', err);
    res.status(500).json({ error: 'Failed to process payment' });
  }
});


// Get all payments
app.get('/Payments', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Payments');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve payments' });
    }
});

// Update a payment
app.put('/Payments/:payment_id', async (req, res) => {
    const { payment_id } = req.params;
    const { payment_status } = req.body;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('payment_id', sql.Int, payment_id)
            .input('payment_status', sql.VarChar(10), payment_status)
            .query(`UPDATE Payments SET payment_status = @payment_status WHERE payment_id = @payment_id`);
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Payment updated successfully' });
        } else {
            res.status(404).json({ error: 'Payment not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update payment' });
    }
});

// Delete a payment
app.delete('/Payments/:payment_id', async (req, res) => {
    const { payment_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('payment_id', sql.Int, payment_id)
            .query('DELETE FROM Payments WHERE payment_id = @payment_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Payment deleted successfully' });
        } else {
            res.status(404).json({ error: 'Payment not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete payment' });
    }
});

// **Movies CRUD Operations**

// Create a movie
app.post('/Movies', async (req, res) => {
    const { title, genre, duration, language, release_date, rating, description, poster_url, trailer_url } = req.body;
    
    // Validate URLs
    if (poster_url && !isValidUrl(poster_url)) {
      return res.status(400).json({ error: 'Poster URL must be a complete URL starting with http:// or https://' });
    }
    if (trailer_url && !isValidUrl(trailer_url)) {
      return res.status(400).json({ error: 'Trailer URL must be a complete URL starting with http:// or https://' });
    }
    
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('title', sql.VarChar(255), title)
            .input('genre', sql.VarChar(100), genre)
            .input('duration', sql.Int, duration)
            .input('language', sql.VarChar(50), language)
            .input('release_date', sql.Date, release_date)
            .input('rating', sql.Decimal(3,1), rating)
            .input('description', sql.NVarChar(sql.MAX), description)
            .input('poster_url', sql.VarChar(255), poster_url)
            .input('trailer_url', sql.VarChar(255), trailer_url)
            .query(`INSERT INTO Movies (title, genre, duration, language, release_date, rating, description, poster_url, trailer_url) VALUES (@title, @genre, @duration, @language, @release_date, @rating, @description, @poster_url, @trailer_url)`);
        res.status(201).json({ message: 'Movie added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add movie' });
    }
});

// Get all movies
app.get('/Movies', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Movies');
        res.json(result.recordset);
    } catch (err) {
        console.error('Error fetching movies:', err);
        res.status(500).json({ error: 'Failed to retrieve movies', details: err.message });
    }
});

// Update a movie
app.put('/Movies/:movie_id', async (req, res) => {
    const { movie_id } = req.params;
  const {
    title,
    genre,
    duration,
    language,
    release_date,
    rating,
    description,
    poster_url,
    trailer_url
  } = req.body;
    try {
        const pool = await sql.connect(config);
    const existingResult = await pool.request()
      .input('movie_id', sql.Int, movie_id)
      .query('SELECT TOP 1 * FROM Movies WHERE movie_id = @movie_id');

    const existingMovie = existingResult.recordset[0];
    if (!existingMovie) {
      return res.status(404).json({ error: 'Movie not found' });
    }

    const nextMovie = {
      title: title ?? existingMovie.title,
      genre: genre ?? existingMovie.genre,
      duration: duration ?? existingMovie.duration,
      language: language ?? existingMovie.language,
      release_date: release_date ?? existingMovie.release_date,
      rating: rating ?? existingMovie.rating,
      description: description ?? existingMovie.description,
      poster_url: poster_url ?? existingMovie.poster_url,
      trailer_url: trailer_url ?? existingMovie.trailer_url
    };

    // Validate URLs if provided
    if (poster_url && !isValidUrl(poster_url)) {
      return res.status(400).json({ error: 'Poster URL must be a complete URL starting with http:// or https://' });
    }
    if (trailer_url && !isValidUrl(trailer_url)) {
      return res.status(400).json({ error: 'Trailer URL must be a complete URL starting with http:// or https://' });
    }

        const result = await pool.request()
            .input('movie_id', sql.Int, movie_id)
      .input('title', sql.VarChar(255), nextMovie.title)
      .input('genre', sql.VarChar(100), nextMovie.genre)
      .input('duration', sql.Int, nextMovie.duration)
      .input('language', sql.VarChar(50), nextMovie.language)
      .input('release_date', sql.Date, nextMovie.release_date)
      .input('rating', sql.Decimal(3,1), nextMovie.rating)
      .input('description', sql.NVarChar(sql.MAX), nextMovie.description)
      .input('poster_url', sql.VarChar(255), nextMovie.poster_url)
      .input('trailer_url', sql.VarChar(255), nextMovie.trailer_url)
      .query(`
        UPDATE Movies
        SET title = @title,
          genre = @genre,
          duration = @duration,
          language = @language,
          release_date = @release_date,
          rating = @rating,
          description = @description,
          poster_url = @poster_url,
          trailer_url = @trailer_url
        WHERE movie_id = @movie_id
      `);
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Movie updated successfully' });
        } else {
            res.status(404).json({ error: 'Movie not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update movie' });
    }
});

// Delete a movie
app.delete('/Movies/:movie_id', async (req, res) => {
    const { movie_id } = req.params;
    try {
        const pool = await sql.connect(config);
    const transaction = new sql.Transaction(pool);

    await transaction.begin();
    try {
      const request = new sql.Request(transaction);

      const showResult = await request
        .input('movie_id', sql.Int, movie_id)
        .query('SELECT show_id FROM Shows WHERE movie_id = @movie_id');

      const showIds = showResult.recordset.map((row) => row.show_id);

      if (showIds.length > 0) {
        const showIdParams = showIds.map((_, index) => `@show${index}`);
        const childRequest = new sql.Request(transaction);

        showIds.forEach((showId, index) => {
          childRequest.input(`show${index}`, sql.Int, showId);
        });

        await childRequest.query(`DELETE FROM Booked_Seats WHERE show_id IN (${showIdParams.join(', ')})`);

        const bookingIdResult = await new sql.Request(transaction)
          .input('movie_id', sql.Int, movie_id)
          .query(`
            SELECT DISTINCT b.booking_id
            FROM Bookings b
            INNER JOIN Shows s ON s.show_id = b.show_id
            WHERE s.movie_id = @movie_id
          `);

        const bookingIds = bookingIdResult.recordset.map((row) => row.booking_id);
        if (bookingIds.length > 0) {
          const bookingIdParams = bookingIds.map((_, index) => `@booking${index}`);
          const bookingRequest = new sql.Request(transaction);
          bookingIds.forEach((bookingId, index) => {
            bookingRequest.input(`booking${index}`, sql.Int, bookingId);
          });

          await bookingRequest.query(`DELETE FROM Payments WHERE booking_id IN (${bookingIdParams.join(', ')})`);
          await bookingRequest.query(`DELETE FROM Bookings WHERE booking_id IN (${bookingIdParams.join(', ')})`);
        }

        await new sql.Request(transaction)
          .input('movie_id', sql.Int, movie_id)
          .query('DELETE FROM Reviews WHERE movie_id = @movie_id');

        await new sql.Request(transaction)
          .input('movie_id', sql.Int, movie_id)
          .query('DELETE FROM Shows WHERE movie_id = @movie_id');
      }

      const movieResult = await new sql.Request(transaction)
        .input('movie_id', sql.Int, movie_id)
        .query('DELETE FROM Movies WHERE movie_id = @movie_id');

      if (movieResult.rowsAffected[0] > 0) {
        await transaction.commit();
        res.json({ message: 'Movie deleted successfully' });
      } else {
        await transaction.rollback();
        res.status(404).json({ error: 'Movie not found' });
      }
    } catch (innerErr) {
      await transaction.rollback();
      throw innerErr;
    }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete movie' });
    }
});

// Create an admin
app.post('/Admins', async (req, res) => {
    const { admin_id, username, password } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('admin_id', sql.Int, admin_id)
            .input('username', sql.VarChar(100), username)
            .input('password', sql.VarChar(255), password)
            .query(`INSERT INTO Admins (admin_id, username, password) VALUES (@admin_id, @username, @password)`);
        res.status(201).json({ message: 'Admin added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add admin' });
    }
});

// Get all admins
app.get('/Admins', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query('SELECT * FROM Admins');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve admins' });
    }
});

// Update an admin
app.put('/Admins/:admin_id', async (req, res) => {
    const { admin_id } = req.params;
    const { username, password } = req.body;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('admin_id', sql.Int, admin_id)
            .input('username', sql.VarChar(100), username)
            .input('password', sql.VarChar(255), password)
            .query(`UPDATE Admins SET username = @username, password = @password WHERE admin_id = @admin_id`);
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Admin updated successfully' });
        } else {
            res.status(404).json({ error: 'Admin not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update admin' });
    }
});

// Delete an admin
app.delete('/Admins/:admin_id', async (req, res) => {
    const { admin_id } = req.params;
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('admin_id', sql.Int, admin_id)
            .query('DELETE FROM Admins WHERE admin_id = @admin_id');
        
        if (result.rowsAffected[0] > 0) {
            res.json({ message: 'Admin deleted successfully' });
        } else {
            res.status(404).json({ error: 'Admin not found' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete admin' });
    }
});

app.get('/Views', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().query(`
            SELECT b.booking_id, u.name, b.total_price, b.booking_time
            FROM Bookings b
            JOIN Users u ON b.user_id = u.user_id
            ORDER BY b.booking_time DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        console.error('❌ Failed to fetch views:', err);
        res.status(500).json({ error: 'Failed to fetch views' });
    }
});

app.get('/health/db', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    await pool.request().query('SELECT 1 AS ok');
    return res.status(200).json({ ok: true, database: config.database });
  } catch (err) {
    console.error('DB health check failed:', err);
    return res.status(500).json({
      ok: false,
      error: 'Database connection failed',
      details: err.message,
    });
  }
});

// GET /TopRatedMovies - Return movies with highest average ratings
app.get('/TopRatedMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT title, avg_rating
        FROM TopRatedMovies
      `);
      res.json(result.recordset);
    } catch (err) {
      console.error('❌ Failed to fetch top rated movies:', err);
      res.status(500).json({ error: 'Failed to fetch top rated movies' });
    }
  });
  app.get('/Top5RatedMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT TOP 5 title, rating
        FROM Movies
        ORDER BY rating DESC
      `);
      res.json(result.recordset);
    } catch (err) {
      console.error('Error fetching top 5 rated movies:', err);
      res.status(500).json({ error: 'Failed to fetch top 5 rated movies' });
    }
  });
  
  // GET /AllRatedMovies
  // GET /Top10RatedMovies
app.get('/Top10RatedMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT TOP 10 title, rating
        FROM Movies
        ORDER BY rating DESC
      `);
      res.json(result.recordset);
    } catch (err) {
      console.error('Error fetching top 10 rated movies:', err);
      res.status(500).json({ error: 'Failed to fetch top 10 rated movies' });
    }
  });
  app.get('/SuccessfulPayments', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`SELECT * FROM SuccessfulPayments`);
      res.json(result.recordset);
    } catch (err) {
      console.error('Error fetching SuccessfulPayments:', err);
      res.status(500).json({ error: 'Failed to fetch successful payments' });
    }
  });
  
  
  // GET /ShortestMovies
  app.get('/ShortestMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT title, duration
        FROM Movies
        ORDER BY duration ASC
      `);
      res.json(result.recordset);
    } catch (err) {
      console.error('Error fetching shortest movies:', err);
      res.status(500).json({ error: 'Failed to fetch shortest movies' });
    }
  });
  app.get('/MovieReviews', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT 
          u.name AS user_name, 
          m.title, 
          r.rating, 
          r.review_text, 
          r.review_date
        FROM Reviews r
        JOIN Users u ON r.user_id = u.user_id
        JOIN Movies m ON r.movie_id = m.movie_id
        WHERE u.role = 'Customer'
        ORDER BY r.review_date DESC
      `);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching movie reviews:', error);
      res.status(500).json({ error: 'Failed to fetch movie reviews' });
    }
  });

  app.get('/PendingPayments', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT * FROM PendingPayments
      `);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      res.status(500).json({ error: 'Failed to fetch pending payments' });
    }
  });
  app.get('/MostRecentMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT * FROM MostRecentMovies
      `);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching most recent movies:', error);
      res.status(500).json({ error: 'Failed to fetch most recent movies' });
    }
  });
  app.get('/MostPopularMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT * FROM MostPopularMovies
      `);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching most popular movies:', error);
      res.status(500).json({ error: 'Failed to fetch most popular movies' });
    }
  });
  app.get('/MostActiveTheaters', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT * FROM MostActiveTheaters
      `);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching most active theaters:', error);
      res.status(500).json({ error: 'Failed to fetch most active theaters' });
    }
  });

  app.get('/LowTicketSalesShows', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`
        SELECT * FROM LowTicketSalesShows
      `);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching low ticket sales shows:', error);
      res.status(500).json({ error: 'Failed to fetch low ticket sales shows' });
    }
  });
  
  app.get('/LowestRatedMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query(`SELECT * FROM LowestRatedMovies`);
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching lowest rated movies:', error);
      res.status(500).json({ error: 'Failed to fetch lowest rated movies' });
    }
  });
  app.get('/HighestGrossingMovies', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query('SELECT * FROM HighestGrossingMovies');
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching highest grossing movies:', error);
      res.status(500).json({ error: 'Failed to fetch highest grossing movies' });
    }
  });
  app.get('/FrequentBookers', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query('SELECT * FROM FrequentBookers');
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching frequent bookers:', error);
      res.status(500).json({ error: 'Failed to fetch frequent bookers' });
    }
  });
  app.get('/FailedPayments', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query('SELECT * FROM FailedPayments');
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching failed payments:', error);
      res.status(500).json({ error: 'Failed to fetch failed payments' });
    }
  });
  app.get('/BookingsByGenre', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query('SELECT * FROM BookingsByGenre');
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching bookings by genre:', error);
      res.status(500).json({ error: 'Failed to fetch bookings by genre' });
    }
  });
  
  app.get('/ActiveScreens', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request().query('SELECT * FROM ActiveScreens');
      res.json(result.recordset);
    } catch (error) {
      console.error('Error fetching active screens:', error);
      res.status(500).json({ error: 'Failed to fetch active screens' });
    }
  });
const handleLogin = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .input('password', sql.VarChar, password)
      .query('SELECT TOP 1 user_id, role, name, email FROM Users WHERE email = @email AND password = @password');

    const user = result.recordset[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    return res.json({
      message: 'Login successful',
      user_id: user.user_id,
      role: user.role,
      name: user.name,
      email: user.email
    });
  } catch (err) {
    console.error('Login failed:', err);
    return res.status(500).json({ error: 'Failed to login' });
  }
};

app.post('/auth/login', handleLogin);
app.post('/login', handleLogin);
app.post('/Login', handleLogin);

app.get('/ShowsByMovie/:id', async (req, res) => {
    try {
      const pool = await sql.connect(config);
      const result = await pool.request()
        .input('movie_id', sql.Int, req.params.id)
        .query(`
          SELECT 
            s.show_id, 
            s.show_time, 
            s.screen_id, 
            sc.screen_number,
            s.theater_id,
            t.name AS theater_name,
            s.price
          FROM Shows s
          JOIN Screens sc ON s.screen_id = sc.screen_id
          JOIN Theaters t ON s.theater_id = t.theater_id
          WHERE s.movie_id = @movie_id
        `);
  
      res.json(result.recordset);
    } catch (err) {
      console.error('Error fetching shows by movie:', err);
      res.status(500).json({ error: 'Failed to load shows for this movie.' });
    }
  });
  app.get('/Seats/ByScreen/:screen_id', async (req, res) => {
    const { screen_id } = req.params;
  
    try {
      const pool = await sql.connect(config);
      const result = await pool.request()
        .input('screen_id', sql.Int, screen_id)
        .query('SELECT * FROM Seats WHERE screen_id = @screen_id');
  
      res.json(result.recordset);
    } catch (err) {
      console.error("Error fetching seats by screen:", err);
      res.status(500).json({ error: "Failed to fetch seats." });
    }
  });

  app.get('/Seats/ByScreen/:screenId', async (req, res) => {
    const screenId = req.params.screenId;
    try {
      const pool = await sql.connect(config);
      const result = await pool.request()
        .input('screenId', sql.Int, screenId)
        .query('SELECT * FROM Seats WHERE screen_id = @screenId');
      res.json(result.recordset);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch seats' });
    }
  });
  
  app.get('/LatestBooking/:user_id', async (req, res) => {
    const { user_id } = req.params;
    try {
      const pool = await sql.connect(config);
      const result = await pool.request()
        .input('user_id', sql.Int, user_id)
        .query(`
          SELECT TOP 1 * 
          FROM Bookings 
          WHERE user_id = @user_id 
          ORDER BY booking_id DESC
        `);
  
      if (result.recordset.length > 0) {
        res.json(result.recordset[0]);
      } else {
        res.status(404).json({ error: 'No bookings found for this user' });
      }
    } catch (err) {
      console.error('Error fetching latest booking:', err);
      res.status(500).json({ error: 'Failed to fetch booking' });
    }
  });
  // GET all seats by screen_id (used in select_seat.js)
  app.get('/Seats/ByScreen/:screen_id', async (req, res) => {
    const screen_id = parseInt(req.params.screen_id);
  
    try {
      const pool = await sql.connect(config);
      const result = await pool.request()
        .input('screen_id', sql.Int, screen_id)
        .query('SELECT * FROM Seats WHERE screen_id = @screen_id');
  
      res.status(200).json(result.recordset);
    } catch (err) {
      console.error('Error fetching seats by screen:', err);
      res.status(500).json({ error: 'Failed to fetch seats' });
    }
  });
  // Get available (unbooked) seats for a screen and show
  app.get('/Seats/Available', async (req, res) => {
    const { screen_id, show_id } = req.query;
  
    if (!screen_id || !show_id) {
      return res.status(400).json({ error: 'Missing screen_id or show_id' });
    }
  
    try {
      const pool = await sql.connect(config);
      const result = await pool.request()
        .input('screen_id', sql.Int, screen_id)
        .input('show_id', sql.Int, show_id)
        .query(`
          SELECT * FROM Seats
          WHERE screen_id = @screen_id
          AND seat_id NOT IN (
            SELECT seat_id FROM Booked_Seats WHERE show_id = @show_id
          )
        `);
  
      res.status(200).json(result.recordset);
    } catch (err) {
      console.error('Error loading available seats:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
 //remove the stuff below if error 

 app.get('/Shows/:showId/booked-seats', async (req, res) => {
  const { showId } = req.params;

  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('showId', sql.Int, showId)
      .query(`
        SELECT seat_id
        FROM Booked_Seats
        WHERE show_id = @showId
      `);

    res.json(result.recordset.map((row) => row.seat_id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load booked seats' });
  }
});

// ✅ Get full show details for invoice page
app.get('/ShowDetails/:show_id', async (req, res) => {
  const { show_id } = req.params;
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('show_id', sql.Int, show_id)
      .query(`
        SELECT 
          s.show_time, 
          m.title AS movie_title, 
          t.name AS theater_name 
        FROM Shows s
        JOIN Movies m ON s.movie_id = m.movie_id
        JOIN Theaters t ON s.theater_id = t.theater_id
        WHERE s.show_id = @show_id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Show not found' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error("Error fetching show details:", err);
    res.status(500).json({ error: "Failed to load show details" });
  }
});

// Deprecated duplicate login route removed in favor of handleLogin.
app.get('/Shows', async (req, res) => {
  const movieId = req.query.movie_id;

  try {
    const pool = await sql.connect(config);

    let query = 'SELECT * FROM Shows';
    if (movieId) {
      query += ' WHERE movie_id = @movie_id';
    }

    const request = pool.request();
    if (movieId) {
      request.input('movie_id', sql.Int, movieId);
    }

    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load shows for this movie' });
  }
});

app.post('/complete-booking', async (req, res) => {
  const { user_id, show_id, seat_ids, total_price, payment_method, transaction_id } = req.body;

  if (!user_id || !show_id || !Array.isArray(seat_ids) || seat_ids.length === 0 || !total_price || !payment_method) {
    return res.status(400).json({ error: 'Missing booking, seat, or payment data' });
  }

  const normalizedSeatIds = seat_ids
    .map((seatId) => Number(seatId))
    .filter((seatId) => Number.isInteger(seatId));

  if (normalizedSeatIds.length !== seat_ids.length) {
    return res.status(400).json({ error: 'Invalid seat selection' });
  }

  const uniqueSeatIds = new Set(normalizedSeatIds);
  if (uniqueSeatIds.size !== normalizedSeatIds.length) {
    return res.status(400).json({ error: 'Duplicate seats selected' });
  }

  const pool = await sql.connect(config);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    const seatPlaceholders = normalizedSeatIds.map((_, index) => `@seat_id_${index}`).join(', ');
    const overlapRequest = new sql.Request(transaction);
    overlapRequest.input('show_id', sql.Int, show_id);
    normalizedSeatIds.forEach((seatId, index) => {
      overlapRequest.input(`seat_id_${index}`, sql.Int, seatId);
    });

    const overlapResult = await overlapRequest.query(`
      SELECT seat_id
      FROM Booked_Seats
      WHERE show_id = @show_id
        AND seat_id IN (${seatPlaceholders})
    `);

    if (overlapResult.recordset.length > 0) {
      await transaction.rollback();
      return res.status(409).json({ error: 'One or more selected seats are already booked for this show' });
    }

    // Only check wallet balance if payment method is Wallet.
    if (payment_method === 'Wallet') {
      const walletRes = await new sql.Request(transaction)
        .input('user_id', sql.Int, user_id)
        .query('SELECT wallet_balance FROM Users WHERE user_id = @user_id');

      const balance = walletRes.recordset[0]?.wallet_balance || 0;

      if (balance < total_price) {
        await transaction.rollback();
        return res.status(400).json({ error: 'Insufficient wallet balance' });
      }
    }

    const bookingRes = await new sql.Request(transaction)
      .input('user_id', sql.Int, user_id)
      .input('show_id', sql.Int, show_id)
      .input('total_price', sql.Decimal(10, 2), total_price)
      .input('payment_status', sql.VarChar(20), 'Success')
      .query(`
        INSERT INTO Bookings (user_id, show_id, total_price, payment_status)
        OUTPUT INSERTED.booking_id
        VALUES (@user_id, @show_id, @total_price, @payment_status)
      `);

    const booking_id = bookingRes.recordset[0].booking_id;

    for (const seat_id of normalizedSeatIds) {
      await new sql.Request(transaction)
        .input('booking_id', sql.Int, booking_id)
        .input('seat_id', sql.Int, seat_id)
        .input('show_id', sql.Int, show_id)
        .query(`
          INSERT INTO Booked_Seats (booking_id, seat_id, show_id)
          VALUES (@booking_id, @seat_id, @show_id)
        `);
    }

    await new sql.Request(transaction)
      .input('booking_id', sql.Int, booking_id)
      .input('user_id', sql.Int, user_id)
      .input('amount', sql.Decimal(10, 2), total_price)
      .input('payment_method', sql.VarChar(20), payment_method)
      .input('transaction_id', sql.VarChar(255), transaction_id)
      .input('payment_status', sql.VarChar(20), 'Success')
      .query(`
        INSERT INTO Payments (booking_id, user_id, amount, payment_method, transaction_id, payment_status, payment_date)
        VALUES (@booking_id, @user_id, @amount, @payment_method, @transaction_id, @payment_status, GETDATE())
      `);

    if (payment_method === 'Wallet') {
      await new sql.Request(transaction)
        .input('user_id', sql.Int, user_id)
        .input('amount', sql.Decimal(10, 2), total_price)
        .query(`
          UPDATE Users SET wallet_balance = wallet_balance - @amount WHERE user_id = @user_id
        `);
    }

    await transaction.commit();
    res.status(200).json({ message: 'Booking and payment completed', booking_id });

  } catch (err) {
    console.error('Booking transaction failed:', err);
    try {
      await transaction.rollback();
    } catch (rollbackErr) {
      console.error('Booking rollback failed:', rollbackErr);
    }
    res.status(500).json({ error: 'Booking failed. Rolled back.' });
  }
});

// Lowercase compatibility aliases for a normalized API contract.
const resourceAliasMap = [
  ['users', 'Users', 'user_id'],
  ['bookings', 'Bookings', 'booking_id'],
  ['booked-seats', 'Booked_Seats', 'booking_id'],
  ['shows', 'Shows', 'show_id'],
  ['seats', 'Seats', 'seat_id'],
  ['screens', 'Screens', 'screen_id'],
  ['reviews', 'Reviews', 'review_id'],
  ['payments', 'Payments', 'payment_id'],
  ['movies', 'Movies', 'movie_id'],
  ['admins', 'Admins', 'admin_id']
];

resourceAliasMap.forEach(([alias, canonical, idParam]) => {
  app.get(`/${alias}`, (req, res) => res.redirect(307, `/${canonical}`));
  app.post(`/${alias}`, (req, res) => res.redirect(307, `/${canonical}`));
  app.put(`/${alias}/:${idParam}`, (req, res) => res.redirect(307, `/${canonical}/${req.params[idParam]}`));
  app.delete(`/${alias}/:${idParam}`, (req, res) => res.redirect(307, `/${canonical}/${req.params[idParam]}`));
});

app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (res.headersSent) {
    return next(err);
  }
  return res.status(500).json({ error: 'Internal server error' });
});


  
// React SPA fallback (or legacy fallback when dist does not exist)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/legacy')) {
    return next();
  }

  if (fs.existsSync(reactBuildPath)) {
    return res.sendFile(path.join(reactBuildPath, 'index.html'));
  }

  return res.sendFile(path.join(legacyFrontendPath, 'login.html'));
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Server started on port ${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is in use. Retrying in 1000ms...`);
      setTimeout(() => startServer(port), 1000);
      return;
    }
    throw err;
  });

  return server;
}

// Start server on port 3000
startServer(START_PORT);
