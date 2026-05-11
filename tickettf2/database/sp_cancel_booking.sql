USE TicketWaala;
GO

CREATE OR ALTER PROCEDURE dbo.sp_CancelBooking
    @BookingId INT,
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @RefundAmount DECIMAL(10,2);
        DECLARE @ShowId INT;
        DECLARE @SeatCount INT;

        SELECT @RefundAmount = total_price,
               @ShowId = show_id
        FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
        WHERE booking_id = @BookingId
          AND user_id = @UserId
          AND payment_status = 'Success';

        IF @RefundAmount IS NULL
            THROW 50010, 'Booking not found, already cancelled, or not eligible for refund.', 1;

        SELECT @SeatCount = COUNT(*)
        FROM dbo.Booked_Seats
        WHERE booking_id = @BookingId;

        DELETE FROM dbo.Payments
        WHERE booking_id = @BookingId;

        DELETE FROM dbo.Booked_Seats
        WHERE booking_id = @BookingId;

        DELETE FROM dbo.Bookings
        WHERE booking_id = @BookingId;

        UPDATE dbo.Users
        SET wallet_balance = COALESCE(wallet_balance, 0) + @RefundAmount
        WHERE user_id = @UserId;

        IF @ShowId IS NOT NULL
        BEGIN
            UPDATE dbo.Shows
            SET available_seats = available_seats + COALESCE(@SeatCount, 0)
            WHERE show_id = @ShowId;
        END

        COMMIT TRANSACTION;

        SELECT @RefundAmount AS refund_amount,
               @SeatCount AS seat_count,
               'Success' AS status;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        SELECT
            NULL AS refund_amount,
            NULL AS seat_count,
            'Failed' AS status,
            ERROR_MESSAGE() AS error_message,
            ERROR_NUMBER() AS error_number;
    END CATCH;
END;
GO
