/*
  TicketWaala database bootstrap script
  Safe to rerun in development environments.
*/

IF DB_ID(N'TicketWaala') IS NULL
BEGIN
    CREATE DATABASE TicketWaala;
END;
GO

USE TicketWaala;


IF OBJECT_ID(N'dbo.Booked_Seats', N'U') IS NOT NULL DROP TABLE dbo.Booked_Seats;
IF OBJECT_ID(N'dbo.Payments', N'U') IS NOT NULL DROP TABLE dbo.Payments;
IF OBJECT_ID(N'dbo.Admins', N'U') IS NOT NULL DROP TABLE dbo.Admins;
IF OBJECT_ID(N'dbo.Reviews', N'U') IS NOT NULL DROP TABLE dbo.Reviews;
IF OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL DROP TABLE dbo.Bookings;
IF OBJECT_ID(N'dbo.Shows', N'U') IS NOT NULL DROP TABLE dbo.Shows;
IF OBJECT_ID(N'dbo.Seats', N'U') IS NOT NULL DROP TABLE dbo.Seats;
IF OBJECT_ID(N'dbo.Screens', N'U') IS NOT NULL DROP TABLE dbo.Screens;
IF OBJECT_ID(N'dbo.Theaters', N'U') IS NOT NULL DROP TABLE dbo.Theaters;
IF OBJECT_ID(N'dbo.Movies', N'U') IS NOT NULL DROP TABLE dbo.Movies;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.Users;
GO

CREATE TABLE dbo.Users (
    user_id INT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    phone_number VARCHAR(15) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(10) CHECK (role IN ('Admin', 'Customer')) DEFAULT 'Customer',
    registered_at DATETIME DEFAULT GETDATE(),
    wallet_balance DECIMAL(10,2) DEFAULT 0.00
);
GO

CREATE TABLE dbo.Movies (
    movie_id INT IDENTITY(1,1) PRIMARY KEY,
    title VARCHAR(255) UNIQUE,
    genre VARCHAR(100) NOT NULL,
    duration INT NOT NULL,
    language VARCHAR(50) NOT NULL,
    release_date DATE NOT NULL,
    rating DECIMAL(3,1) NOT NULL,
    description NVARCHAR(MAX) NOT NULL,
    poster_url VARCHAR(255),
    trailer_url VARCHAR(255)
);
GO

CREATE TABLE dbo.Theaters (
    theater_id INT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    total_screens INT NOT NULL,
    contact_info VARCHAR(100) NOT NULL
);
GO

CREATE TABLE dbo.Screens (
    screen_id INT IDENTITY(1,1) PRIMARY KEY,
    theater_id INT NOT NULL,
    screen_number INT NOT NULL,
    total_seats INT NOT NULL,
    CONSTRAINT FK_Screens_Theaters FOREIGN KEY (theater_id) REFERENCES dbo.Theaters(theater_id)
);
GO

CREATE TABLE dbo.Seats (
    seat_id INT IDENTITY(1,1) PRIMARY KEY,
    screen_id INT NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    seat_type VARCHAR(10) CHECK (seat_type IN ('Regular', 'VIP', 'Premium')),
    price DECIMAL(10,2) NOT NULL,
    CONSTRAINT FK_Seats_Screens FOREIGN KEY (screen_id) REFERENCES dbo.Screens(screen_id)
);
GO

CREATE TABLE dbo.Shows (
    show_id INT IDENTITY(1,1) PRIMARY KEY,
    movie_id INT NOT NULL,
    theater_id INT NOT NULL,
    screen_id INT NOT NULL,
    show_time DATETIME NOT NULL,
    available_seats INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    CONSTRAINT FK_Shows_Movies FOREIGN KEY (movie_id) REFERENCES dbo.Movies(movie_id),
    CONSTRAINT FK_Shows_Theaters FOREIGN KEY (theater_id) REFERENCES dbo.Theaters(theater_id),
    CONSTRAINT FK_Shows_Screens FOREIGN KEY (screen_id) REFERENCES dbo.Screens(screen_id)
);
GO

CREATE TABLE dbo.Bookings (
    booking_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    show_id INT NOT NULL,
    booking_time DATETIME DEFAULT GETDATE(),
    total_price DECIMAL(10,2) NOT NULL,
    payment_status VARCHAR(10) CHECK (payment_status IN ('Pending', 'Completed', 'Failed', 'Success')) DEFAULT 'Pending',
    CONSTRAINT FK_Bookings_Users FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id),
    CONSTRAINT FK_Bookings_Shows FOREIGN KEY (show_id) REFERENCES dbo.Shows(show_id)
);
GO

CREATE TABLE dbo.Booked_Seats (
    booking_id INT NOT NULL,
    seat_id INT NOT NULL,
    show_id INT NOT NULL,
    CONSTRAINT PK_Booked_Seats PRIMARY KEY (booking_id, seat_id),
    CONSTRAINT FK_Booked_Seats_Bookings FOREIGN KEY (booking_id) REFERENCES dbo.Bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT FK_Booked_Seats_Seats FOREIGN KEY (seat_id) REFERENCES dbo.Seats(seat_id),
    CONSTRAINT FK_Booked_Seats_Shows FOREIGN KEY (show_id) REFERENCES dbo.Shows(show_id) ON DELETE CASCADE,
    CONSTRAINT UQ_Booked_Seats_Seat_Show UNIQUE (seat_id, show_id)
);
GO

CREATE TABLE dbo.Payments (
    payment_id INT IDENTITY(1,1) PRIMARY KEY,
    booking_id INT NOT NULL,
    user_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(10) CHECK (payment_method IN ('Cash', 'Card', 'UPI', 'Wallet')),
    transaction_id VARCHAR(255),
    payment_status VARCHAR(10) CHECK (payment_status IN ('Success', 'Failed', 'Pending')),
    payment_date DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_Payments_Bookings FOREIGN KEY (booking_id) REFERENCES dbo.Bookings(booking_id),
    CONSTRAINT FK_Payments_Users FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id)
);
GO

CREATE TABLE dbo.Reviews (
    review_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    review_text NVARCHAR(MAX),
    review_date DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_Reviews_Users FOREIGN KEY (user_id) REFERENCES dbo.Users(user_id),
    CONSTRAINT FK_Reviews_Movies FOREIGN KEY (movie_id) REFERENCES dbo.Movies(movie_id)
);
GO

CREATE TABLE dbo.Admins (
    admin_id INT PRIMARY KEY,
    username VARCHAR(100) UNIQUE,
    password VARCHAR(255) NOT NULL,
    CONSTRAINT FK_Admins_Users FOREIGN KEY (admin_id) REFERENCES dbo.Users(user_id) ON DELETE CASCADE
);
GO

INSERT INTO dbo.Users (name, email, phone_number, password, role, wallet_balance)
VALUES
('John Doe', 'john@example.com', '1234567890', 'password123', 'Customer', 500.00),
('Jane Smith', 'jane@example.com', '0987654321', 'password456', 'Customer', 750.00),
('Admin User', 'admin@example.com', '5555555555', 'adminpass', 'Admin', 0.00);

INSERT INTO dbo.Movies (title, genre, duration, language, release_date, rating, description, poster_url, trailer_url)
VALUES
('Avengers: Endgame', 'Action', 181, 'English', '2019-04-26', 8.2,
 'The remaining Avengers reassemble to undo the damage caused by Thanos.',
 'https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
 'https://www.youtube.com/watch?v=TcMBFSGVi1c'),
('The Shawshank Redemption', 'Drama', 142, 'English', '1994-09-23', 9.3,
 'Two imprisoned men bond over a number of years, finding solace and eventual redemption.',
 'https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg',
 'https://www.youtube.com/watch?v=6hB3S9bIaco');

INSERT INTO dbo.Theaters (name, location, total_screens, contact_info)
VALUES
('Cinema City', '123 Main St, New York', 8, '+1-212-555-0100'),
('Premier Cinemas', '456 Broadway, Los Angeles', 12, '+1-213-555-0200');

INSERT INTO dbo.Screens (theater_id, screen_number, total_seats)
VALUES
(1, 1, 150),
(1, 2, 200),
(2, 1, 250);

INSERT INTO dbo.Seats (screen_id, seat_number, seat_type, price)
VALUES
(1, 'A01', 'Regular', 12.00),
(1, 'A02', 'Regular', 12.00),
(2, 'B01', 'VIP', 25.00),
(2, 'B02', 'Premium', 18.00),
(3, 'C01', 'Regular', 12.00),
(3, 'C02', 'Regular', 12.00);

INSERT INTO dbo.Shows (movie_id, theater_id, screen_id, show_time, available_seats, price)
VALUES
(1, 1, 1, '2025-02-20 19:00:00', 148, 12.00),
(1, 2, 3, '2025-02-20 21:00:00', 248, 12.00);

INSERT INTO dbo.Bookings (user_id, show_id, total_price, payment_status)
VALUES
(1, 1, 24.00, 'Pending'),
(2, 1, 50.00, 'Pending');

INSERT INTO dbo.Booked_Seats (booking_id, seat_id, show_id)
VALUES
(1, 1, 1),
(1, 2, 1),
(2, 3, 1),
(2, 4, 1);

INSERT INTO dbo.Payments (booking_id, user_id, amount, payment_method, transaction_id, payment_status)
VALUES
(1, 1, 24.00, 'Card', 'TRX123456789', 'Success'),
(2, 2, 50.00, 'Wallet', 'TRX987654321', 'Pending');

INSERT INTO dbo.Reviews (user_id, movie_id, rating, review_text, review_date)
VALUES
(1, 1, 5, 'Amazing conclusion to the series!', GETDATE()),
(2, 1, 4, 'Great movie, though a bit long.', GETDATE());
GO

IF OBJECT_ID(N'dbo.Top10Movies', N'V') IS NOT NULL DROP VIEW dbo.Top10Movies;
GO
CREATE VIEW dbo.Top10Movies AS
SELECT TOP 10 M.title, M.rating
FROM dbo.Movies AS M
ORDER BY M.rating DESC;
GO

IF OBJECT_ID(N'dbo.Top5Movies', N'V') IS NOT NULL DROP VIEW dbo.Top5Movies;
GO
CREATE VIEW dbo.Top5Movies AS
SELECT TOP 5 M.title, M.rating
FROM dbo.Movies AS M
ORDER BY M.rating DESC;
GO

IF OBJECT_ID(N'dbo.LowestRatedMovies', N'V') IS NOT NULL DROP VIEW dbo.LowestRatedMovies;
GO
CREATE VIEW dbo.LowestRatedMovies AS
SELECT TOP 10 M.title, M.rating
FROM dbo.Movies AS M
ORDER BY M.rating ASC;
GO

IF OBJECT_ID(N'dbo.MostRecentMovies', N'V') IS NOT NULL DROP VIEW dbo.MostRecentMovies;
GO
CREATE VIEW dbo.MostRecentMovies AS
SELECT TOP 10 M.title, M.release_date
FROM dbo.Movies AS M
ORDER BY M.release_date DESC;
GO

IF OBJECT_ID(N'dbo.ShortestMovies', N'V') IS NOT NULL DROP VIEW dbo.ShortestMovies;
GO
CREATE VIEW dbo.ShortestMovies AS
SELECT TOP 10 M.title, M.duration
FROM dbo.Movies AS M
ORDER BY M.duration ASC;
GO

IF OBJECT_ID(N'dbo.MostPopularMovies', N'V') IS NOT NULL DROP VIEW dbo.MostPopularMovies;
GO
CREATE VIEW dbo.MostPopularMovies AS
SELECT M.title, COUNT(B.booking_id) AS total_bookings
FROM dbo.Movies AS M
JOIN dbo.Shows AS S ON M.movie_id = S.movie_id
JOIN dbo.Bookings AS B ON S.show_id = B.show_id
GROUP BY M.title;
GO

IF OBJECT_ID(N'dbo.HighestGrossingMovies', N'V') IS NOT NULL DROP VIEW dbo.HighestGrossingMovies;
GO
CREATE VIEW dbo.HighestGrossingMovies AS
SELECT M.title, SUM(B.total_price) AS total_revenue
FROM dbo.Movies AS M
JOIN dbo.Shows AS S ON M.movie_id = S.movie_id
JOIN dbo.Bookings AS B ON S.show_id = B.show_id
GROUP BY M.title;
GO

IF OBJECT_ID(N'dbo.TopRatedMovies', N'V') IS NOT NULL DROP VIEW dbo.TopRatedMovies;
GO
CREATE VIEW dbo.TopRatedMovies AS
SELECT M.title, AVG(CAST(R.rating AS DECIMAL(10,2))) AS avg_rating
FROM dbo.Movies AS M
JOIN dbo.Reviews AS R ON M.movie_id = R.movie_id
GROUP BY M.title;
GO

IF OBJECT_ID(N'dbo.FrequentBookers', N'V') IS NOT NULL DROP VIEW dbo.FrequentBookers;
GO
CREATE VIEW dbo.FrequentBookers AS
SELECT U.user_id, U.name, COUNT(B.booking_id) AS total_bookings
FROM dbo.Users AS U
JOIN dbo.Bookings AS B ON U.user_id = B.user_id
GROUP BY U.user_id, U.name;
GO

IF OBJECT_ID(N'dbo.MostActiveTheaters', N'V') IS NOT NULL DROP VIEW dbo.MostActiveTheaters;
GO
CREATE VIEW dbo.MostActiveTheaters AS
SELECT T.theater_id, T.name, COUNT(S.show_id) AS total_shows
FROM dbo.Theaters AS T
JOIN dbo.Shows AS S ON T.theater_id = S.theater_id
GROUP BY T.theater_id, T.name;
GO

IF OBJECT_ID(N'dbo.UnpaidBookings', N'V') IS NOT NULL DROP VIEW dbo.UnpaidBookings;
GO
CREATE VIEW dbo.UnpaidBookings AS
SELECT B.booking_id, U.name, B.total_price, B.booking_time
FROM dbo.Bookings AS B
JOIN dbo.Users AS U ON B.user_id = U.user_id
WHERE B.payment_status = 'Pending';
GO

IF OBJECT_ID(N'dbo.BookingsByGenre', N'V') IS NOT NULL DROP VIEW dbo.BookingsByGenre;
GO
CREATE VIEW dbo.BookingsByGenre AS
SELECT M.genre, COUNT(B.booking_id) AS total_bookings
FROM dbo.Movies AS M
JOIN dbo.Shows AS S ON M.movie_id = S.movie_id
JOIN dbo.Bookings AS B ON S.show_id = B.show_id
GROUP BY M.genre;
GO

IF OBJECT_ID(N'dbo.LowTicketSalesShows', N'V') IS NOT NULL DROP VIEW dbo.LowTicketSalesShows;
GO
CREATE VIEW dbo.LowTicketSalesShows AS
SELECT S.show_id, M.title, T.name AS theater, COUNT(B.booking_id) AS total_bookings
FROM dbo.Shows AS S
JOIN dbo.Movies AS M ON S.movie_id = M.movie_id
JOIN dbo.Theaters AS T ON S.theater_id = T.theater_id
LEFT JOIN dbo.Bookings AS B ON S.show_id = B.show_id
GROUP BY S.show_id, M.title, T.name
HAVING COUNT(B.booking_id) < 5;
GO

IF OBJECT_ID(N'dbo.RecentReviews', N'V') IS NOT NULL DROP VIEW dbo.RecentReviews;
GO
CREATE VIEW dbo.RecentReviews AS
SELECT TOP 10 U.name AS user_name, M.title, R.rating, R.review_text, R.review_date
FROM dbo.Reviews AS R
JOIN dbo.Users AS U ON R.user_id = U.user_id
JOIN dbo.Movies AS M ON R.movie_id = M.movie_id
ORDER BY R.review_date DESC;
GO

IF OBJECT_ID(N'dbo.ActiveScreens', N'V') IS NOT NULL DROP VIEW dbo.ActiveScreens;
GO
CREATE VIEW dbo.ActiveScreens AS
SELECT S.screen_id, T.name AS theater, S.screen_number, COUNT(Sh.show_id) AS running_shows
FROM dbo.Screens AS S
JOIN dbo.Theaters AS T ON S.theater_id = T.theater_id
JOIN dbo.Shows AS Sh ON S.screen_id = Sh.screen_id
WHERE Sh.show_time >= GETDATE()
GROUP BY S.screen_id, T.name, S.screen_number;
GO

IF OBJECT_ID(N'dbo.PendingPayments', N'V') IS NOT NULL DROP VIEW dbo.PendingPayments;
GO
CREATE VIEW dbo.PendingPayments AS
SELECT P.payment_id, P.user_id, U.name
FROM dbo.Payments AS P
JOIN dbo.Users AS U ON P.user_id = U.user_id
WHERE P.payment_status = 'Pending';
GO

IF OBJECT_ID(N'dbo.FailedPayments', N'V') IS NOT NULL DROP VIEW dbo.FailedPayments;
GO
CREATE VIEW dbo.FailedPayments AS
SELECT P.payment_id, P.user_id, U.name
FROM dbo.Payments AS P
JOIN dbo.Users AS U ON P.user_id = U.user_id
WHERE P.payment_status = 'Failed';
GO

IF OBJECT_ID(N'dbo.SuccessfulPayments', N'V') IS NOT NULL DROP VIEW dbo.SuccessfulPayments;
GO
CREATE VIEW dbo.SuccessfulPayments AS
SELECT P.payment_id, P.user_id, U.name
FROM dbo.Payments AS P
JOIN dbo.Users AS U ON P.user_id = U.user_id
WHERE P.payment_status = 'Success';
GO

CREATE OR ALTER PROCEDURE dbo.UpdateUserBalance
    @user_id INT,
    @wallet_balance DECIMAL(10,2)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Users
    SET wallet_balance = @wallet_balance + wallet_balance
    WHERE user_id = @user_id;
END;
GO

CREATE OR ALTER PROCEDURE dbo.ShowBookingsOfUser
    @user_id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT U.user_id, U.name, B.booking_id, B.booking_time, B.show_id, B.payment_status
    FROM dbo.Users AS U
    JOIN dbo.Bookings AS B ON U.user_id = B.user_id
    WHERE U.user_id = @user_id;
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetUserBalance
    @user_id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT wallet_balance
    FROM dbo.Users
    WHERE user_id = @user_id;
END;
GO

CREATE OR ALTER PROCEDURE dbo.CreateAccount
    @name VARCHAR(100),
    @email VARCHAR(100),
    @phone_number VARCHAR(15),
    @password VARCHAR(255),
    @role VARCHAR(10)
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.Users (name, email, phone_number, password, role)
    VALUES (@name, @email, @phone_number, @password, @role);
END;
GO

-- Atomic Ticket Booking Transaction Procedure
-- This procedure ensures the entire booking process is atomic
-- If any step fails, the entire transaction is rolled back
IF OBJECT_ID(N'dbo.sp_BookTickets', N'P') IS NOT NULL DROP PROCEDURE dbo.sp_BookTickets;
GO
CREATE PROCEDURE dbo.sp_BookTickets
    @UserId INT,
    @ShowId INT,
    @SeatList NVARCHAR(MAX),
    @PaymentMethod VARCHAR(10),
    @TransactionId VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- DECLARE variables
        DECLARE @SeatCount INT = (
            SELECT COUNT(*) FROM STRING_SPLIT(@SeatList, ',')
        );

        DECLARE @AvailableSeats INT;

        -- 1. Validate seat availability (with lock)
        SELECT @AvailableSeats = available_seats
        FROM dbo.Shows (UPDLOCK, HOLDLOCK)
        WHERE show_id = @ShowId;

        IF @AvailableSeats IS NULL
            THROW 50001, 'Invalid show selected.', 1;

        IF @AvailableSeats < @SeatCount
            THROW 50002, 'Not enough seats available.', 1;

        -- 2. Calculate total price
        DECLARE @TotalPrice DECIMAL(10,2);

        SELECT @TotalPrice = SUM(s.price)
        FROM dbo.Seats s
        WHERE s.seat_id IN (
            SELECT TRY_CAST(value AS INT)
            FROM STRING_SPLIT(@SeatList, ',')
            WHERE TRY_CAST(value AS INT) IS NOT NULL
        );

        IF @TotalPrice IS NULL
            THROW 50003, 'Invalid seat selection.', 1;

        -- 3. Create booking record
        DECLARE @BookingId INT;

        INSERT INTO dbo.Bookings (user_id, show_id, total_price, payment_status, booking_time)
        VALUES (@UserId, @ShowId, @TotalPrice, 'Pending', GETDATE());

        SET @BookingId = SCOPE_IDENTITY();

        -- 4. Insert booked seats
        INSERT INTO dbo.Booked_Seats (booking_id, seat_id, show_id)
        SELECT @BookingId, TRY_CAST(value AS INT), @ShowId
        FROM STRING_SPLIT(@SeatList, ',')
        WHERE TRY_CAST(value AS INT) IS NOT NULL;

        -- 5. Insert payment information
        INSERT INTO dbo.Payments (booking_id, user_id, amount, payment_method, transaction_id, payment_status, payment_date)
        VALUES (@BookingId, @UserId, @TotalPrice, @PaymentMethod, @TransactionId, 'Success', GETDATE());

        -- 6. Update booking payment status
        UPDATE dbo.Bookings
        SET payment_status = 'Success'
        WHERE booking_id = @BookingId;

        -- 7. Update available seats
        UPDATE dbo.Shows
        SET available_seats = available_seats - @SeatCount
        WHERE show_id = @ShowId;

        COMMIT TRANSACTION;

        -- Return the booking ID on success
        SELECT @BookingId AS booking_id, @TotalPrice AS total_price, 'Success' AS status;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        -- Return error details
        SELECT 
            NULL AS booking_id,
            NULL AS total_price,
            'Failed' AS status,
            ERROR_MESSAGE() AS error_message,
            ERROR_NUMBER() AS error_number;
    END CATCH;
END;
GO

-- Quick smoke checks
SELECT COUNT(*) AS users_count FROM dbo.Users;
SELECT COUNT(*) AS movies_count FROM dbo.Movies;
SELECT COUNT(*) AS shows_count FROM dbo.Shows;
SELECT COUNT(*) AS bookings_count FROM dbo.Bookings;
GO

-- ============================================================================
-- TRIGGERS SECTION
-- ============================================================================

-- Audit table for payment changes
IF OBJECT_ID(N'dbo.PaymentAudit', N'U') IS NOT NULL DROP TABLE dbo.PaymentAudit;
GO
CREATE TABLE dbo.PaymentAudit (
    audit_id INT IDENTITY(1,1) PRIMARY KEY,
    payment_id INT NOT NULL,
    user_id INT NOT NULL,
    old_status VARCHAR(20),
    new_status VARCHAR(20),
    change_date DATETIME DEFAULT GETDATE()
);
GO

-- Trigger 1: Log payment status changes to audit table
IF OBJECT_ID(N'dbo.TR_AuditPaymentChanges', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_AuditPaymentChanges;
GO
CREATE TRIGGER dbo.TR_AuditPaymentChanges
ON dbo.Payments
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO dbo.PaymentAudit (payment_id, user_id, old_status, new_status)
    SELECT 
        i.payment_id,
        i.user_id,
        d.payment_status,
        i.payment_status
    FROM inserted i
    JOIN deleted d ON i.payment_id = d.payment_id
    WHERE i.payment_status <> d.payment_status;
END;
GO

-- Trigger 2: Auto-update wallet when payment status changes to Success
IF OBJECT_ID(N'dbo.TR_UpdateWalletOnSuccessfulPayment', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_UpdateWalletOnSuccessfulPayment;
GO
CREATE TRIGGER dbo.TR_UpdateWalletOnSuccessfulPayment
ON dbo.Payments
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE dbo.Users
    SET wallet_balance = wallet_balance - i.amount
    FROM inserted i
    JOIN deleted d ON i.payment_id = d.payment_id
    WHERE i.payment_status = 'Success' AND d.payment_status <> 'Success'
        AND i.payment_method = 'Wallet'
        AND Users.user_id = i.user_id;
END;
GO

-- Trigger 3: Prevent duplicate theaters (same name or location)
IF OBJECT_ID(N'dbo.TR_PreventDuplicateTheater', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_PreventDuplicateTheater;
GO
CREATE TRIGGER dbo.TR_PreventDuplicateTheater
ON dbo.Theaters
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    IF EXISTS (
        SELECT 1 FROM inserted i 
        WHERE EXISTS (
            SELECT 1 FROM dbo.Theaters t 
            WHERE LOWER(t.name) = LOWER(i.name) OR LOWER(t.location) = LOWER(i.location)
        )
    )
    BEGIN
        RAISERROR('Theatre with this name or location already exists.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
    
    INSERT INTO dbo.Theaters (name, location, total_screens, contact_info)
    SELECT name, location, total_screens, contact_info FROM inserted;
END;
GO

-- Trigger 4: Prevent duplicate screens (same theater + screen number)
IF OBJECT_ID(N'dbo.TR_PreventDuplicateScreen', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_PreventDuplicateScreen;
GO
CREATE TRIGGER dbo.TR_PreventDuplicateScreen
ON dbo.Screens
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    IF EXISTS (
        SELECT 1 FROM inserted i 
        WHERE EXISTS (
            SELECT 1 FROM dbo.Screens s 
            WHERE s.theater_id = i.theater_id AND s.screen_number = i.screen_number
        )
    )
    BEGIN
        RAISERROR('Screen already exists for this theatre.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
    
    INSERT INTO dbo.Screens (theater_id, screen_number, total_seats)
    SELECT theater_id, screen_number, total_seats FROM inserted;
END;
GO

-- Trigger 5: Prevent duplicate seats (same screen + seat number)
IF OBJECT_ID(N'dbo.TR_PreventDuplicateSeat', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_PreventDuplicateSeat;
GO
CREATE TRIGGER dbo.TR_PreventDuplicateSeat
ON dbo.Seats
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    IF EXISTS (
        SELECT 1 FROM inserted i 
        WHERE EXISTS (
            SELECT 1 FROM dbo.Seats s 
            WHERE s.screen_id = i.screen_id AND s.seat_number = i.seat_number
        )
    )
    BEGIN
        RAISERROR('Seat already exists for this screen.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
    
    INSERT INTO dbo.Seats (screen_id, seat_number, seat_type, price)
    SELECT screen_id, seat_number, seat_type, price FROM inserted;
END;
GO
