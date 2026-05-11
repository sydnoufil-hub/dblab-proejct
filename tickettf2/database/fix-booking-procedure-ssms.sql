-- Run this in SSMS against the existing TicketWaala database.
-- It removes the conflicting booking trigger and recreates the atomic booking procedure.

USE TicketWaala;
GO

-- Remove the trigger that blocks INSERT and breaks the transaction procedure
IF OBJECT_ID(N'dbo.TR_PreventOverbooking', N'TR') IS NOT NULL
    DROP TRIGGER dbo.TR_PreventOverbooking;
GO

-- Optional cleanup: remove the old seat-update trigger if you no longer want it
-- IF OBJECT_ID(N'dbo.TR_UpdateAvailableSeatsOnBooking', N'TR') IS NOT NULL
--     DROP TRIGGER dbo.TR_UpdateAvailableSeatsOnBooking;
-- GO

-- Allow Cash in Payments by dropping any existing check constraint on payment_method
DECLARE @DropConstraintSql NVARCHAR(MAX);

WHILE EXISTS (
        SELECT 1
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Payments')
            AND cc.definition LIKE '%payment_method%'
)
BEGIN
        SELECT TOP 1 @DropConstraintSql = N'ALTER TABLE dbo.Payments DROP CONSTRAINT ' + QUOTENAME(cc.name) + N';'
        FROM sys.check_constraints cc
        WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Payments')
            AND cc.definition LIKE '%payment_method%';

        EXEC sp_executesql @DropConstraintSql;
END;
GO

ALTER TABLE dbo.Payments
ADD CONSTRAINT CK_Payments_payment_method
CHECK (payment_method IN ('Cash', 'Card', 'UPI', 'Wallet'));
GO

-- Recreate the atomic booking procedure
IF OBJECT_ID(N'dbo.sp_BookTickets', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_BookTickets;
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

        DECLARE @SeatCount INT = (
            SELECT COUNT(*)
            FROM STRING_SPLIT(@SeatList, ',')
            WHERE TRY_CAST(value AS INT) IS NOT NULL
        );

        DECLARE @AvailableSeats INT;
        DECLARE @TotalPrice DECIMAL(10,2);
        DECLARE @BookingId INT;
        DECLARE @BookingIds TABLE (booking_id INT);

        SELECT @AvailableSeats = available_seats
        FROM dbo.Shows WITH (UPDLOCK, HOLDLOCK)
        WHERE show_id = @ShowId;

        IF @AvailableSeats IS NULL
            THROW 50001, 'Invalid show selected.', 1;

        IF @AvailableSeats < @SeatCount
            THROW 50002, 'Not enough seats available.', 1;

        SELECT @TotalPrice = SUM(s.price)
        FROM dbo.Seats s
        WHERE s.seat_id IN (
            SELECT TRY_CAST(value AS INT)
            FROM STRING_SPLIT(@SeatList, ',')
            WHERE TRY_CAST(value AS INT) IS NOT NULL
        );

        IF @TotalPrice IS NULL
            THROW 50003, 'Invalid seat selection.', 1;

        INSERT INTO dbo.Bookings (user_id, show_id, total_price, payment_status, booking_time)
        OUTPUT INSERTED.booking_id INTO @BookingIds(booking_id)
        VALUES (@UserId, @ShowId, @TotalPrice, 'Pending', GETDATE());

        SELECT TOP 1 @BookingId = booking_id FROM @BookingIds;

        IF @BookingId IS NULL
            THROW 50004, 'Booking id was not generated.', 1;

        INSERT INTO dbo.Booked_Seats (booking_id, seat_id, show_id)
        SELECT @BookingId, TRY_CAST(value AS INT), @ShowId
        FROM STRING_SPLIT(@SeatList, ',')
        WHERE TRY_CAST(value AS INT) IS NOT NULL;

        INSERT INTO dbo.Payments (booking_id, user_id, amount, payment_method, transaction_id, payment_status, payment_date)
        VALUES (@BookingId, @UserId, @TotalPrice, @PaymentMethod, @TransactionId, 'Success', GETDATE());

        UPDATE dbo.Bookings
        SET payment_status = 'Success'
        WHERE booking_id = @BookingId;

        UPDATE dbo.Shows
        SET available_seats = available_seats - @SeatCount
        WHERE show_id = @ShowId;

        COMMIT TRANSACTION;

        SELECT @BookingId AS booking_id, @TotalPrice AS total_price, 'Success' AS status;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        SELECT
            NULL AS booking_id,
            NULL AS total_price,
            'Failed' AS status,
            ERROR_MESSAGE() AS error_message,
            ERROR_NUMBER() AS error_number;
    END CATCH;
END;
GO

PRINT 'Booking procedure and payment constraint updated successfully.';
GO