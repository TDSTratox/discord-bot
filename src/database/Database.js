import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

class Database {
  constructor() {
    this.pool = null;
    this.enabled = process.env.USE_DATABASE === 'true';
  }

  async connect() {
    if (!this.enabled) {
      console.log('🟡 Base de données désactivée');
      return;
    }

    try {
      this.pool = mysql.createPool({
        host: process.env.DB_HOST || '127.0.0.1',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 5,
      });

      const conn = await this.pool.getConnection();
      await conn.ping();
      conn.release();

      await this.createTables();
      console.log('✓ Base de données connectée');
    } catch (err) {
      console.error('❌ DB indisponible, lancement sans DB');
      this.pool = null;
      this.enabled = false;
    }
  }

  async query(sql, params = []) {
    if (!this.enabled || !this.pool) return null;
    const [rows] = await this.pool.execute(sql, params);
    return rows;
  }

  async createTables() {
    if (!this.enabled) return;
    // 👉 garde tes CREATE TABLE ici si un jour tu réactives la DB
  }

  async close() {
    if (this.pool) await this.pool.end();
  }
}

export default Database;
