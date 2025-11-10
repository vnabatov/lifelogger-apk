// SQLite Database Service for LifeLogger
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { App } from '@capacitor/app';

class SQLiteDatabase {
  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.dbName = 'lifelogger.db';
    this.dbVersion = 1;
    this.encrypted = false;
    this.mode = 'no-encryption';
    this.readonly = false;
    
    this.sqlite = null;
    this.db = null;
    this.isDbReady = false;
  }

  async init() {
    if (!this.isNative) {
      console.log('SQLite: Running in browser mode - falling back to JSON');
      return;
    }

    try {
      console.log('SQLite: Initializing database...');
      
      // Initialize SQLite connection
      this.sqlite = new SQLiteConnection(CapacitorSQLite);
      
      // Check if database exists
      const isExists = await this.sqlite.isDatabase(this.dbName);
      console.log(`SQLite: Database exists: ${isExists.result}`);
      
      // Create/open database
      this.db = await this.sqlite.createConnection(
        this.dbName,
        this.encrypted,
        this.mode,
        this.dbVersion,
        this.readonly
      );
      
      // Open database
      await this.db.open();
      console.log('SQLite: Database opened successfully');
      
      // Create tables if they don't exist
      await this.createTables();
      
      this.isDbReady = true;
      console.log('SQLite: Database initialized and ready');
      
    } catch (error) {
      console.error('SQLite: Failed to initialize database:', error);
      throw error;
    }
  }

  async createTables() {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS key_value_pairs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `;

    const createIndexSQL = `
      CREATE INDEX IF NOT EXISTS idx_date ON key_value_pairs(date);
      CREATE INDEX IF NOT EXISTS idx_key ON key_value_pairs(key);
      CREATE INDEX IF NOT EXISTS idx_key_date ON key_value_pairs(key, date);
    `;

    try {
      await this.db.execute(createTableSQL);
      await this.db.execute(createIndexSQL);
      console.log('SQLite: Tables and indexes created successfully');
    } catch (error) {
      console.error('SQLite: Failed to create tables:', error);
      throw error;
    }
  }

  async getAllEntries(options = {}) {
    console.log('SQLite: getAllEntries called:', { isNative: this.isNative, options });
    
    if (!this.isNative || !this.isDbReady) {
      // Browser mode - use existing API
      const response = await fetch('/store?' + new URLSearchParams(options));
      return response.json();
    }

    try {
      const {
        page = 1,
        limit = 10,
        showAll = false,
        dateFrom,
        dateTo
      } = options;

      let whereClause = '';
      let params = [];

      // Date filtering
      if (!showAll && !dateFrom && !dateTo) {
        // Default: show last month
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
        whereClause = 'WHERE date >= ?';
        params.push(oneMonthAgo.toISOString());
      } else if (dateFrom || dateTo) {
        const conditions = [];
        if (dateFrom) {
          conditions.push('date >= ?');
          params.push(dateFrom);
        }
        if (dateTo) {
          // Add one day to include the entire end date
          const endDate = new Date(dateTo);
          endDate.setDate(endDate.getDate() + 1);
          conditions.push('date < ?');
          params.push(endDate.toISOString());
        }
        whereClause = 'WHERE ' + conditions.join(' AND ');
      }

      // Count total records
      const countSQL = `SELECT COUNT(*) as total FROM key_value_pairs ${whereClause}`;
      const countResult = await this.db.query(countSQL, params);
      const total = countResult.values[0].total;

      // Calculate pagination
      const totalPages = Math.ceil(total / limit);
      const offset = (page - 1) * limit;

      // Get paginated data
      const dataSQL = `
        SELECT id, date, key, value 
        FROM key_value_pairs 
        ${whereClause}
        ORDER BY date DESC, id DESC 
        LIMIT ? OFFSET ?
      `;
      const dataParams = [...params, limit, offset];
      const result = await this.db.query(dataSQL, dataParams);

      console.log(`SQLite: Retrieved ${result.values.length} entries`);

      // If no options provided, return all entries as array (for simple usage)
      if (Object.keys(options).length === 0) {
        return result.values;
      }

      return {
        data: result.values,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages
        }
      };

    } catch (error) {
      console.error('SQLite: Error getting entries:', error);
      throw error;
    }
  }

  async addEntry(key, value) {
    console.log('SQLite: addEntry called:', { key, value, isNative: this.isNative });
    
    if (!this.isNative || !this.isDbReady) {
      // Browser mode - use existing API
      const response = await fetch(`/store/${key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value })
      });
      return response.json();
    }

    try {
      const date = new Date().toISOString();
      const sql = `
        INSERT INTO key_value_pairs (date, key, value) 
        VALUES (?, ?, ?)
      `;
      
      const result = await this.db.run(sql, [date, key, value]);
      console.log('SQLite: Entry added successfully:', result);
      
      return { 
        message: `Added ${key} : ${value}`,
        id: result.changes.lastId 
      };
      
    } catch (error) {
      console.error('SQLite: Error adding entry:', error);
      throw error;
    }
  }

  async deleteEntry(id) {
    console.log('SQLite: deleteEntry called:', { id, isNative: this.isNative });
    
    if (!this.isNative || !this.isDbReady) {
      // Browser mode - use existing API
      const response = await fetch(`/store/${id}`, { method: 'DELETE' });
      return response.json();
    }

    try {
      const sql = 'DELETE FROM key_value_pairs WHERE id = ?';
      const result = await this.db.run(sql, [id]);
      
      if (result.changes.changes === 0) {
        throw new Error('Record not found');
      }
      
      console.log('SQLite: Entry deleted successfully');
      return { 
        message: `Deleted record with ID: ${id}`, 
        deletedId: parseInt(id) 
      };
      
    } catch (error) {
      console.error('SQLite: Error deleting entry:', error);
      throw error;
    }
  }

  async searchEntries(filter, options = {}) {
    console.log('SQLite: searchEntries called:', { filter, options, isNative: this.isNative });
    
    if (!this.isNative || !this.isDbReady) {
      // Browser mode - use existing API
      const { numRecords = 50, ...otherOptions } = options;
      const queryParams = new URLSearchParams(otherOptions);
      const response = await fetch(`/store/search/${filter}/${numRecords}?${queryParams}`);
      return response.json();
    }

    try {
      const {
        limit = 50,
        showAll = false,
        dateFrom,
        dateTo
      } = options;

      let whereClause = '';
      let params = [];

      // Search filter
      if (filter) {
        if (filter.includes(':')) {
          whereClause = 'WHERE key = ?';
          params.push(filter);
        } else {
          whereClause = 'WHERE key LIKE ?';
          params.push(`%${filter}%`);
        }
      }

      // Date filtering
      if (!showAll && !dateFrom && !dateTo) {
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
        const dateCondition = 'date >= ?';
        
        if (whereClause) {
          whereClause += ` AND ${dateCondition}`;
        } else {
          whereClause = `WHERE ${dateCondition}`;
        }
        params.push(oneMonthAgo.toISOString());
      } else if (dateFrom || dateTo) {
        const conditions = [];
        if (dateFrom) {
          conditions.push('date >= ?');
          params.push(dateFrom);
        }
        if (dateTo) {
          const endDate = new Date(dateTo);
          endDate.setDate(endDate.getDate() + 1);
          conditions.push('date < ?');
          params.push(endDate.toISOString());
        }
        
        const dateCondition = conditions.join(' AND ');
        if (whereClause) {
          whereClause += ` AND (${dateCondition})`;
        } else {
          whereClause = `WHERE ${dateCondition}`;
        }
      }

      const sql = `
        SELECT id, date, key, value 
        FROM key_value_pairs 
        ${whereClause}
        ORDER BY date DESC, id DESC 
        LIMIT ?
      `;
      
      const result = await this.db.query(sql, [...params, limit]);
      
      console.log(`SQLite: Search found ${result.values.length} entries`);
      
      return {
        data: result.values,
        pagination: {
          page: 1,
          limit: result.values.length,
          total: result.values.length,
          totalPages: 1
        }
      };
      
    } catch (error) {
      console.error('SQLite: Error searching entries:', error);
      throw error;
    }
  }

  async getKeyCounts() {
    console.log('SQLite: getKeyCounts called:', { isNative: this.isNative });
    
    if (!this.isNative || !this.isDbReady) {
      // Browser mode - use existing API
      const response = await fetch('/keys/count');
      return response.json();
    }

    try {
      const sql = `
        SELECT key, COUNT(*) as count 
        FROM key_value_pairs 
        GROUP BY key 
        ORDER BY count DESC
      `;
      
      const result = await this.db.query(sql);
      
      return { 
        keyCounts: result.values.map(row => ({
          key: row.key,
          count: row.count
        }))
      };
      
    } catch (error) {
      console.error('SQLite: Error getting key counts:', error);
      throw error;
    }
  }

  async exportAll() {
    console.log('SQLite: exportAll called:', { isNative: this.isNative });
    
    if (!this.isNative || !this.isDbReady) {
      const response = await fetch('/export/all');
      return response.json();
    }

    try {
      const sql = `
        SELECT id, date, key, value 
        FROM key_value_pairs 
        ORDER BY date DESC, id DESC
      `;
      
      const result = await this.db.query(sql);
      return result.values;
      
    } catch (error) {
      console.error('SQLite: Error exporting all data:', error);
      throw error;
    }
  }

  async importData(importData) {
    console.log('SQLite: importData called:', { count: importData.length, isNative: this.isNative });
    
    if (!this.isNative || !this.isDbReady) {
      const response = await fetch('/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: importData })
      });
      return response.json();
    }

    try {
      // Begin transaction for better performance
      await this.db.execute('BEGIN TRANSACTION');
      
      const sql = `
        INSERT INTO key_value_pairs (date, key, value) 
        VALUES (?, ?, ?)
      `;
      
      for (const entry of importData) {
        await this.db.run(sql, [
          entry.date || new Date().toISOString(),
          entry.key,
          entry.value
        ]);
      }
      
      await this.db.execute('COMMIT');
      
      console.log(`SQLite: Successfully imported ${importData.length} records`);
      return { message: `Successfully imported ${importData.length} records` };
      
    } catch (error) {
      await this.db.execute('ROLLBACK');
      console.error('SQLite: Error importing data:', error);
      throw error;
    }
  }

  async migrateFromJSON(jsonData) {
    console.log('SQLite: migrateFromJSON called:', { count: jsonData.keyValuePairs?.length });
    
    if (!this.isNative || !this.isDbReady) {
      console.log('SQLite: Migration skipped - not in native mode');
      return;
    }

    try {
      // Check if database already has data
      const countResult = await this.db.query('SELECT COUNT(*) as total FROM key_value_pairs');
      const existingCount = countResult.values[0].total;
      
      if (existingCount > 0) {
        console.log(`SQLite: Database already has ${existingCount} records, skipping migration`);
        return { message: `Database already has ${existingCount} records, migration skipped` };
      }

      if (!jsonData.keyValuePairs || jsonData.keyValuePairs.length === 0) {
        console.log('SQLite: No JSON data to migrate');
        return { message: 'No JSON data to migrate' };
      }

      // Import the JSON data
      await this.importData(jsonData.keyValuePairs);
      console.log('SQLite: JSON migration completed successfully');
      
      return { 
        message: `Successfully migrated ${jsonData.keyValuePairs.length} records from JSON to SQLite`,
        migrated: jsonData.keyValuePairs.length
      };
      
    } catch (error) {
      console.error('SQLite: Error during JSON migration:', error);
      throw error;
    }
  }

  async close() {
    if (this.db) {
      try {
        await this.db.close();
        console.log('SQLite: Database closed');
      } catch (error) {
        console.error('SQLite: Error closing database:', error);
      }
    }
  }
}

// Export singleton instance
export const sqliteDatabase = new SQLiteDatabase();

// Initialize on app start
export const initializeSQLiteDatabase = async () => {
  await sqliteDatabase.init();
  console.log('SQLite: Database service initialized');
};

// App state handlers for Capacitor
export const setupSQLiteAppHandlers = () => {
  if (Capacitor.isNativePlatform()) {
    App.addListener('appStateChange', ({ isActive }) => {
      console.log('SQLite: App state changed. Is active?', isActive);
      
      if (!isActive) {
        // App is going to background - could close DB connection if needed
        console.log('SQLite: App going to background');
      } else {
        // App is coming to foreground - ensure DB is ready
        console.log('SQLite: App coming to foreground');
      }
    });

    App.addListener('backButton', ({ canGoBack }) => {
      console.log('SQLite: Back button pressed. Can go back?', canGoBack);
      
      if (!canGoBack) {
        // Exit app - close database
        sqliteDatabase.close();
        App.exitApp();
      }
    });
  }
};