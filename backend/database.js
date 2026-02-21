const fs = require('fs');
const path = require('path');
const BetterSqlite3 = require('better-sqlite3');

// Database file path
const dbPath = path.join(__dirname, 'data', 'keyvaluestore.db');

class Database {
  constructor() {
    this.db = null;
    this.initialized = false;

    // Prepared statements (cached after init)
    this._stmts = {};
  }

  async init() {
    if (this.initialized) return;

    // Create data directory if it doesn't exist
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new BetterSqlite3(dbPath);

    // Performance pragmas – safe for a single-writer app, big win on low-RAM boxes
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.pragma('cache_size = -2000');   // 2 MB page cache
    this.db.pragma('temp_store = MEMORY');

    // Create table + indexes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS kv_pairs (
        id    INTEGER PRIMARY KEY AUTOINCREMENT,
        date  TEXT    NOT NULL,
        key   TEXT    NOT NULL,
        value TEXT    NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_kv_key  ON kv_pairs (key);
      CREATE INDEX IF NOT EXISTS idx_kv_date ON kv_pairs (date);
    `);

    // Pre-compile frequently used statements
    this._stmts = {
      insert:       this.db.prepare('INSERT INTO kv_pairs (date, key, value) VALUES (?, ?, ?)'),
      deleteById:   this.db.prepare('DELETE FROM kv_pairs WHERE id = ?'),
      getByKey:     this.db.prepare('SELECT * FROM kv_pairs WHERE key = ? ORDER BY date DESC'),
      keyCounts:    this.db.prepare('SELECT key, COUNT(*) as count FROM kv_pairs GROUP BY key ORDER BY count DESC'),
      exportAll:    this.db.prepare('SELECT * FROM kv_pairs ORDER BY date ASC'),
    };

    this.initialized = true;
    console.log('SQLite database initialized at:', dbPath);
  }

  // ---------------------------------------------------------------------------
  // Get all entries with pagination and date filtering
  // ---------------------------------------------------------------------------
  async getAll(options = {}) {
    await this.init();

    const { page = 1, limit = 10, showAll = false, dateFrom, dateTo } = options;

    const { where, params } = this._buildDateFilter({ showAll, dateFrom, dateTo });

    const countRow = this.db.prepare(`SELECT COUNT(*) as total FROM kv_pairs ${where}`).get(...params);
    const total = countRow.total;
    const totalPages = Math.ceil(total / limit);

    const offset = (page - 1) * limit;
    const rows = this.db
      .prepare(`SELECT * FROM kv_pairs ${where} ORDER BY date DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    return {
      data: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Search entries by key with pagination and date filtering
  // ---------------------------------------------------------------------------
  async search(filter, options = {}) {
    await this.init();

    const { numRecords = 50, page = 1, showAll = false, dateFrom, dateTo } = options;

    // Build key filter
    let keyWhere = '';
    const keyParams = [];
    if (filter) {
      if (filter.includes(':')) {
        keyWhere = 'key = ?';
        keyParams.push(filter);
      } else {
        keyWhere = 'key LIKE ?';
        keyParams.push(`%${filter}%`);     // case-insensitive by default in SQLite
      }
    }

    // Build date filter
    const { where: dateWhere, params: dateParams } = this._buildDateFilter({ showAll, dateFrom, dateTo });

    // Combine
    const conditions = [keyWhere, dateWhere.replace(/^WHERE /, '')].filter(Boolean);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const params = [...keyParams, ...dateParams];

    const countRow = this.db.prepare(`SELECT COUNT(*) as total FROM kv_pairs ${where}`).get(...params);
    const total = countRow.total;
    const totalPages = Math.ceil(total / numRecords);

    const offset = (page - 1) * numRecords;
    const rows = this.db
      .prepare(`SELECT * FROM kv_pairs ${where} ORDER BY date DESC LIMIT ? OFFSET ?`)
      .all(...params, numRecords, offset);

    return {
      data: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(numRecords),
        total,
        totalPages,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Add new entry
  // ---------------------------------------------------------------------------
  async add(key, value) {
    await this.init();

    const date = new Date().toISOString();
    const info = this._stmts.insert.run(date, key, value);

    return { id: info.lastInsertRowid, date, key, value };
  }

  // ---------------------------------------------------------------------------
  // Get entry by key
  // ---------------------------------------------------------------------------
  async getByKey(key) {
    await this.init();
    return this._stmts.getByKey.all(key);
  }

  // ---------------------------------------------------------------------------
  // Delete entry by ID
  // ---------------------------------------------------------------------------
  async deleteById(id) {
    await this.init();
    const info = this._stmts.deleteById.run(id);
    return info.changes > 0;
  }

  // ---------------------------------------------------------------------------
  // Key counts for analytics
  // ---------------------------------------------------------------------------
  async getKeyCounts() {
    await this.init();
    return this._stmts.keyCounts.all();   // already sorted DESC
  }

  // ---------------------------------------------------------------------------
  // Export all data
  // ---------------------------------------------------------------------------
  async exportAll() {
    await this.init();
    return this._stmts.exportAll.all();
  }

  // ---------------------------------------------------------------------------
  // Import data (for migrations or backups)
  // ---------------------------------------------------------------------------
  async importData(data) {
    await this.init();

    if (!Array.isArray(data)) {
      throw new Error('Import data must be an array');
    }

    const insertMany = this.db.transaction((rows) => {
      for (const entry of rows) {
        this._stmts.insert.run(
          entry.date || new Date().toISOString(),
          entry.key,
          entry.value,
        );
      }
    });

    insertMany(data);
    return data.length;
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  _buildDateFilter({ showAll = false, dateFrom, dateTo } = {}) {
    const parts = [];
    const params = [];

    if (!showAll) {
      // Default: last month only
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      parts.push('date >= ?');
      params.push(oneMonthAgo.toISOString());
    } else if (dateFrom || dateTo) {
      if (dateFrom) {
        parts.push('date >= ?');
        params.push(new Date(dateFrom).toISOString());
      }
      if (dateTo) {
        parts.push('date <= ?');
        params.push(new Date(dateTo).toISOString());
      }
    }

    const where = parts.length ? `WHERE ${parts.join(' AND ')}` : '';
    return { where, params };
  }
}

// Export singleton instance
module.exports = new Database();