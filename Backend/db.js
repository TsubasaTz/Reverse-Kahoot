const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
const mysql = require("mysql2/promise");

let pool;

function getPool() {
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DB_HOST || "127.0.0.1",
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "",
            database: process.env.DB_NAME || "reverse_kahoot",
            charset: "utf8mb4",
            waitForConnections: true,
            connectionLimit: 10,
            connectTimeout: 5000
        });
    }
    return pool;
}

module.exports = { getPool };
