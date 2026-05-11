-- 06_fix_ticketwaala_access.sql
-- Run this in SSMS as sysadmin, connected to master.
-- It forces TicketWaala back to MULTI_USER if it was left in SINGLE_USER mode,
-- then ensures your Windows login exists and is mapped in the database.

USE master;
GO

IF DB_ID(N'TicketWaala') IS NULL
BEGIN
    RAISERROR('Database TicketWaala does not exist.', 16, 1);
    RETURN;
END
GO

-- Terminate any active sessions using TicketWaala except this one.
DECLARE @killSql nvarchar(max) = N'';
SELECT @killSql = @killSql + N'KILL ' + CAST(s.session_id AS nvarchar(10)) + N';'
FROM sys.dm_exec_sessions s
WHERE s.database_id = DB_ID(N'TicketWaala')
    AND s.session_id <> @@SPID;

IF LEN(@killSql) > 0
BEGIN
        EXEC sp_executesql @killSql;
END
GO

-- Move database ownership away from the Windows login so it can be mapped normally.
ALTER AUTHORIZATION ON DATABASE::TicketWaala TO sa;
GO

-- Force multi-user mode so other connections can open the database.
ALTER DATABASE TicketWaala SET MULTI_USER WITH ROLLBACK IMMEDIATE;
GO

-- Ensure the Windows login exists at the server level.
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'DESKTOP-S58Q3OK\hp')
BEGIN
    CREATE LOGIN [DESKTOP-S58Q3OK\hp] FROM WINDOWS;
END
GO

USE TicketWaala;
GO

-- Ensure the database user exists and has basic access.
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'DESKTOP-S58Q3OK\hp')
BEGIN
    CREATE USER [DESKTOP-S58Q3OK\hp] FOR LOGIN [DESKTOP-S58Q3OK\hp];
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members drm
    JOIN sys.database_principals dp ON drm.role_principal_id = dp.principal_id
    JOIN sys.database_principals mp ON drm.member_principal_id = mp.principal_id
    WHERE dp.name = 'db_datareader' AND mp.name = N'DESKTOP-S58Q3OK\hp'
)
BEGIN
    ALTER ROLE db_datareader ADD MEMBER [DESKTOP-S58Q3OK\hp];
END
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members drm
    JOIN sys.database_principals dp ON drm.role_principal_id = dp.principal_id
    JOIN sys.database_principals mp ON drm.member_principal_id = mp.principal_id
    WHERE dp.name = 'db_datawriter' AND mp.name = N'DESKTOP-S58Q3OK\hp'
)
BEGIN
    ALTER ROLE db_datawriter ADD MEMBER [DESKTOP-S58Q3OK\hp];
END
GO

GRANT CONNECT TO [DESKTOP-S58Q3OK\hp];
GO

SELECT name, user_access_desc
FROM sys.databases
WHERE name = N'TicketWaala';
GO
