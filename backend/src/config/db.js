import pkg from "pg";
import { env } from "./env.js";

const { Pool } = pkg;

const sslConfig = env.db.useSSL ? { ssl: { rejectUnauthorized: false } } : {};

const poolConfig = env.db.connectionString
  ? {
      connectionString: env.db.connectionString,
      ...sslConfig,
    }
  : {
      host: env.db.host,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      port: env.db.port,
      ...sslConfig,
    };

const pool = new Pool(poolConfig);

export const connectDB = async () => {
  try {
    const client = await pool.connect();
    client.release();
    console.log("✅ PostgreSQL connected");
  } catch (err) {
    console.error("❌ DB connection error:", err.message);
  }
};

/**
 * Run a callback inside a PostgreSQL transaction.
 * Automatically handles BEGIN, COMMIT, ROLLBACK, and client release.
 */
export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch((rollbackErr) => {
      console.error("Transaction rollback error:", rollbackErr);
    });
    throw err;
  } finally {
    client.release();
  }
};

export default pool;
