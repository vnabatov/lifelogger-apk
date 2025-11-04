const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const path = require('path');

// Database file path - can be configured for different environments
const dbPath = path.join(__dirname, 'data', 'keyvaluestore.json');

// Default data structure
const defaultData = {
  keyValuePairs: []
};

class Database {
  constructor() {
    this.adapter = new JSONFile(dbPath);
    this.db = new Low(this.adapter, defaultData);
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    
    // Create data directory if it doesn't exist
    const fs = require('fs');
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    await this.db.read();
    
    // Initialize with default data if file is empty
    if (!this.db.data) {
      this.db.data = defaultData;
      await this.db.write();
    }
    
    this.initialized = true;
    console.log('Database initialized at:', dbPath);
  }

  // Generate unique ID for new entries
  generateId() {
    const entries = this.db.data.keyValuePairs;
    return entries.length > 0 ? Math.max(...entries.map(e => e.id || 0)) + 1 : 1;
  }

  // Get all entries with pagination and date filtering
  async getAll(options = {}) {
    await this.init();
    
    const {
      page = 1,
      limit = 10,
      showAll = false,
      dateFrom,
      dateTo
    } = options;

    let entries = [...this.db.data.keyValuePairs];

    // Apply date filtering
    if (!showAll) {
      // Show only last month's data
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      entries = entries.filter(entry => new Date(entry.date) >= oneMonthAgo);
    } else if (dateFrom || dateTo) {
      entries = entries.filter(entry => {
        const entryDate = new Date(entry.date);
        const from = dateFrom ? new Date(dateFrom) : null;
        const to = dateTo ? new Date(dateTo) : null;
        
        if (from && to) {
          return entryDate >= from && entryDate <= to;
        } else if (from) {
          return entryDate >= from;
        } else if (to) {
          return entryDate <= to;
        }
        return true;
      });
    }

    // Sort by date descending
    entries.sort((a, b) => new Date(b.date) - new Date(a.date));

    const total = entries.length;
    const totalPages = Math.ceil(total / limit);

    // Apply pagination
    const offset = (page - 1) * limit;
    const paginatedEntries = entries.slice(offset, offset + limit);

    return {
      data: paginatedEntries,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages
      }
    };
  }

  // Search entries by key with pagination and date filtering
  async search(filter, options = {}) {
    await this.init();
    
    const {
      numRecords = 50,
      page = 1,
      showAll = false,
      dateFrom, 
      dateTo
    } = options;

    let entries = [...this.db.data.keyValuePairs];

    // Apply key filter
    if (filter) {
      const searchTerm = filter.includes(':') ? filter : filter;
      entries = entries.filter(entry => {
        if (filter.includes(':')) {
          return entry.key === searchTerm;
        } else {
          return entry.key.toLowerCase().includes(searchTerm.toLowerCase());
        }
      });
    }

    // Apply date filtering
    if (!showAll) {
      // Show only last month's data
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      entries = entries.filter(entry => new Date(entry.date) >= oneMonthAgo);
    } else if (dateFrom || dateTo) {
      entries = entries.filter(entry => {
        const entryDate = new Date(entry.date);
        const from = dateFrom ? new Date(dateFrom) : null;
        const to = dateTo ? new Date(dateTo) : null;
        
        if (from && to) {
          return entryDate >= from && entryDate <= to;
        } else if (from) {
          return entryDate >= from;
        } else if (to) {
          return entryDate <= to;
        }
        return true;
      });
    }

    // Sort by date descending
    entries.sort((a, b) => new Date(b.date) - new Date(a.date));

    const total = entries.length;
    const totalPages = Math.ceil(total / numRecords);

    // Apply pagination
    const offset = (page - 1) * numRecords;
    const paginatedEntries = entries.slice(offset, offset + numRecords);

    return {
      data: paginatedEntries,
      pagination: {
        page: parseInt(page),
        limit: parseInt(numRecords),
        total,
        totalPages
      }
    };
  }

  // Add new entry
  async add(key, value) {
    await this.init();
    
    const newEntry = {
      id: this.generateId(),
      date: new Date().toISOString(),
      key: key,
      value: value
    };

    this.db.data.keyValuePairs.push(newEntry);
    await this.db.write();
    
    return newEntry;
  }

  // Get entry by key
  async getByKey(key) {
    await this.init();
    
    return this.db.data.keyValuePairs.filter(entry => entry.key === key);
  }

  // Delete entry by ID
  async deleteById(id) {
    await this.init();
    
    const index = this.db.data.keyValuePairs.findIndex(entry => entry.id == id);
    if (index === -1) {
      return false;
    }

    this.db.data.keyValuePairs.splice(index, 1);
    await this.db.write();
    
    return true;
  }

  // Get key counts for analytics
  async getKeyCounts() {
    await this.init();
    
    const keyCounts = {};
    this.db.data.keyValuePairs.forEach(entry => {
      keyCounts[entry.key] = (keyCounts[entry.key] || 0) + 1;
    });

    return Object.entries(keyCounts)
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count);
  }

  // Export all data
  async exportAll() {
    await this.init();
    return this.db.data.keyValuePairs;
  }

  // Import data (for migrations or backups)
  async importData(data) {
    await this.init();
    
    // Validate data structure
    if (!Array.isArray(data)) {
      throw new Error('Import data must be an array');
    }

    // Add imported data with new IDs to avoid conflicts
    data.forEach(entry => {
      const newEntry = {
        id: this.generateId(),
        date: entry.date || new Date().toISOString(),
        key: entry.key,
        value: entry.value
      };
      this.db.data.keyValuePairs.push(newEntry);
    });

    await this.db.write();
    return data.length;
  }
}

// Export singleton instance
module.exports = new Database();