-- create_windows_user_for_ticketwaala.sql
-- Run this in SSMS as sysadmin.
-- Replace the login name if your Windows account is different.

USE master;
GO

-- Ensure the database is owned by sa, not by the Windows login being mapped.
IF DB_ID(N'TicketWaala') IS NOT NULL
BEGIN
    ALTER AUTHORIZATION ON DATABASE::TicketWaala TO sa;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'DESKTOP-S58Q3OK\hp')
BEGIN
    PRINT 'Creating server login: DESKTOP-S58Q3OK\hp';
    CREATE LOGIN [DESKTOP-S58Q3OK\hp] FROM WINDOWS;
END
ELSE
    PRINT 'Login already exists: DESKTOP-S58Q3OK\hp';
GO

USE TicketWaala;
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'DESKTOP-S58Q3OK\hp')
BEGIN
    PRINT 'Creating database user and granting access';
    CREATE USER [DESKTOP-S58Q3OK\hp] FOR LOGIN [DESKTOP-S58Q3OK\hp];
    ALTER ROLE db_datareader ADD MEMBER [DESKTOP-S58Q3OK\hp];
    ALTER ROLE db_datawriter ADD MEMBER [DESKTOP-S58Q3OK\hp];
    GRANT CONNECT TO [DESKTOP-S58Q3OK\hp];
END
ELSE
BEGIN
    PRINT 'Database user already exists: DESKTOP-S58Q3OK\hp';
END
GO

PRINT 'User mapping and role assignment complete.';
GO
