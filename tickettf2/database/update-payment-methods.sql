-- Update payment methods to Card and Wallet only (no Cash for online bookings)

USE TicketWaala;
GO

-- First, update any existing Cash payments to Card
UPDATE dbo.Payments
SET payment_method = 'Card'
WHERE payment_method = 'Cash';
GO

-- Drop existing constraint if it exists
IF OBJECT_ID(N'dbo.CK_Payments_payment_method', N'C') IS NOT NULL
    ALTER TABLE dbo.Payments DROP CONSTRAINT CK_Payments_payment_method;
GO

-- Drop any other payment_method check constraints
DECLARE @ConstraintName NVARCHAR(128);

SELECT TOP 1 @ConstraintName = cc.name
FROM sys.check_constraints cc
WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Payments')
    AND cc.definition LIKE '%payment_method%';

WHILE @ConstraintName IS NOT NULL
BEGIN
    DECLARE @SQL NVARCHAR(MAX) = N'ALTER TABLE dbo.Payments DROP CONSTRAINT ' + QUOTENAME(@ConstraintName);
    EXEC sp_executesql @SQL;
    
    SELECT TOP 1 @ConstraintName = cc.name
    FROM sys.check_constraints cc
    WHERE cc.parent_object_id = OBJECT_ID(N'dbo.Payments')
        AND cc.definition LIKE '%payment_method%';
END;
GO

-- Add new constraint allowing only Card and Wallet
ALTER TABLE dbo.Payments
ADD CONSTRAINT CK_Payments_payment_method
CHECK (payment_method IN ('Card', 'Wallet'));
GO

PRINT 'Payment methods updated to Card and Wallet only.';
GO
