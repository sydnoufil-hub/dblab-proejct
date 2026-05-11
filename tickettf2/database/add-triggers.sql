-- ============================================================================
-- TicketWaala Database Triggers Script
-- Run this script in SSMS to add all triggers
-- ============================================================================

USE TicketWaala;
GO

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

-- Trigger 1: Auto-reduce available_seats when booking is created
IF OBJECT_ID(N'dbo.TR_UpdateAvailableSeatsOnBooking', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_UpdateAvailableSeatsOnBooking;
GO
CREATE TRIGGER dbo.TR_UpdateAvailableSeatsOnBooking
ON dbo.Bookings
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    UPDATE dbo.Shows
    SET available_seats = available_seats - 1
    WHERE show_id IN (SELECT show_id FROM inserted);
END;
GO

-- Trigger 2: Prevent overbooking (booking creation fails if no seats available)
IF OBJECT_ID(N'dbo.TR_PreventOverbooking', N'TR') IS NOT NULL 
    DROP TRIGGER dbo.TR_PreventOverbooking;
GO
CREATE TRIGGER dbo.TR_PreventOverbooking
ON dbo.Bookings
INSTEAD OF INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.Shows s ON i.show_id = s.show_id WHERE s.available_seats <= 0)
    BEGIN
        RAISERROR('Cannot create booking: No available seats for this show.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
    
    INSERT INTO dbo.Bookings (user_id, show_id, total_price, payment_status, booking_time)
    SELECT user_id, show_id, total_price, payment_status, booking_time FROM inserted;
    
    UPDATE dbo.Shows
    SET available_seats = available_seats - 1
    WHERE show_id IN (SELECT show_id FROM inserted);
END;
GO

-- Trigger 3: Log payment status changes to audit table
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

-- Trigger 4: Auto-update wallet when payment status changes to Success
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

-- Trigger 5: Prevent duplicate theaters (same name or location)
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

-- Trigger 6: Prevent duplicate screens (same theater + screen number)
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

-- Trigger 7: Prevent duplicate seats (same screen + seat number)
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

-- Verification: Show all triggers created
SELECT name, type_desc FROM sys.objects WHERE type_desc = 'SQL_TRIGGER' AND name LIKE 'TR_%';
GO

PRINT '✓ All triggers have been successfully created!';
GO
