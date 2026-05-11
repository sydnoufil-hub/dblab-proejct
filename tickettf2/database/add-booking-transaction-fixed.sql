-- ============================================================================
-- Atomic Ticket Booking Transaction Procedure
-- Run this script in SSMS to add the transaction-based booking procedure
-- ============================================================================

USE TicketWaala;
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
        FROM dbo.Shows WITH (UPDLOCK, HOLDLOCK)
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
        DECLARE @BookingIds TABLE (booking_id INT);

        INSERT INTO dbo.Bookings (user_id, show_id, total_price, payment_status, booking_time)
        OUTPUT INSERTED.booking_id INTO @BookingIds(booking_id)
        VALUES (@UserId, @ShowId, @TotalPrice, 'Pending', GETDATE());

        SELECT TOP 1 @BookingId = booking_id FROM @BookingIds;

        IF @BookingId IS NULL
            THROW 50004, 'Booking id was not generated.', 1;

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

PRINT '✓ Atomic Ticket Booking Procedure (sp_BookTickets) has been created successfully!';
GO

-- Test the procedure (optional)
-- EXEC dbo.sp_BookTickets @UserId = 1, @ShowId = 1, @SeatList = '1,2,3', @PaymentMethod = 'Cash', @TransactionId = 'TXN-TEST-001';
