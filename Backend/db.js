const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
const mysql = require("mysql2/promise");

let pool;

function getPool() {
    if (!pool) {
        const useTls = /^(true|1)$/i.test(process.env.DB_SSL || "false");
        const ssl = useTls ? { rejectUnauthorized: true } : undefined;
        if (ssl && process.env.DB_SSL_CA) {
            ssl.ca = process.env.DB_SSL_CA.replace(/\\n/g, "\n");
        }
        pool = mysql.createPool({
            host: process.env.DB_HOST || "127.0.0.1",
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "",
            database: process.env.DB_NAME || "reverse_kahoot",
            ssl,
            charset: "utf8mb4",
            waitForConnections: true,
            connectionLimit: 10,
            connectTimeout: 5000
        });
    }
    return pool;
}

module.exports = { getPool };
