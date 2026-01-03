import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

pool
  .getConnection()
  .then((connection) => {
    console.log(" Pool MySQL connecté");
    connection.release();
  })
  .catch((err) => {
    console.error("Erreur connexion pool MySQL:", err.message);
  });

export default pool;
