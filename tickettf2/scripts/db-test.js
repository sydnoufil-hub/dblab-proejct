require('dotenv').config({ override: true });

const useWindowsAuth = (process.env.DB_AUTH_MODE || 'sql').toLowerCase() === 'windows';

const dbServer = process.env.DB_SERVER || 'localhost';
const dbInstance = process.env.DB_INSTANCE || '';
const dbName = process.env.DB_NAME || 'TicketWaala';
const odbcDriver = process.env.DB_ODBC_DRIVER || 'ODBC Driver 17 for SQL Server';

function instanceTarget() {
  return dbInstance ? `${dbServer}\\${dbInstance}` : dbServer;
}

async function runWindowsAuthTest() {
  const v8 = require('msnodesqlv8');
  const connectionString = `Driver={${odbcDriver}};Server=${instanceTarget()};Database=${dbName};Trusted_Connection=Yes;`;

  return new Promise((resolve, reject) => {
    v8.query(connectionString, 'SELECT DB_NAME() AS db_name, SYSTEM_USER AS login_name', (err, rows) => {
      if (err) {
        return reject(err);
      }
      resolve(rows[0]);
    });
  });
}

async function runSqlAuthTest() {
  const sql = require('mssql');
  const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined;
  const pool = await sql.connect({
    server: dbServer,
    database: dbName,
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '1234',
    ...(dbPort ? { port: dbPort } : {}),
    options: {
      trustServerCertificate: true,
      encrypt: false,
      enableArithAbort: true,
    },
  });

  const result = await pool.request().query('SELECT DB_NAME() AS db_name, SYSTEM_USER AS login_name');
  await pool.close();
  return result.recordset[0];
}

(async () => {
  try {
    const row = useWindowsAuth ? await runWindowsAuthTest() : await runSqlAuthTest();
    console.log('DB_CONNECT_OK:', row);
    process.exit(0);
  } catch (err) {
    console.error('DB_CONNECT_ERROR:', err.message || err);
    process.exit(1);
  }
})();
