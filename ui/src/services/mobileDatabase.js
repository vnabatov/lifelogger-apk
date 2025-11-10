// Capacitor Mobile API Integration - Now with SQLite support
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { App } from '@capacitor/app';
import { sqliteDatabase } from './sqliteDatabase';

class MobileDatabase {
  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.dbPath = 'lifelogger-data.json';
    this.defaultData = { keyValuePairs: [] };
    this.useSQLite = true; // Enable SQLite by default
  }

  async init() {
    if (this.isNative) {
      if (this.useSQLite) {
        // Initialize SQLite database
        try {
          await sqliteDatabase.init();
          console.log('MobileDatabase: SQLite initialized successfully');
          
          // Check for existing JSON data and migrate if needed
          await this.migrateJSONToSQLite();
        } catch (error) {
          console.error('MobileDatabase: SQLite initialization failed, falling back to JSON:', error);
          this.useSQLite = false;
          await this.initJSON();
        }
      } else {
        await this.initJSON();
      }
    } else {
      // Running in browser - use regular API calls
      console.log('MobileDatabase: Running in browser mode');
    }
  }

  async initJSON() {
    // Original JSON-based initialization
    try {
      await this.readData();
    } catch (error) {
      // File doesn't exist, create it
      await this.writeData(this.defaultData);
    }
  }

  async migrateJSONToSQLite() {
    try {
      // Check if JSON file exists
      const jsonData = await this.readData();
      
      if (jsonData && jsonData.keyValuePairs && jsonData.keyValuePairs.length > 0) {
        console.log(`MobileDatabase: Found ${jsonData.keyValuePairs.length} records in JSON, migrating to SQLite...`);
        
        // Migrate data to SQLite
        const migrationResult = await sqliteDatabase.migrateFromJSON(jsonData);
        console.log('MobileDatabase: Migration result:', migrationResult);
        
        // Optionally, backup the JSON file and remove it
        if (migrationResult && migrationResult.migrated > 0) {
          const backupPath = `lifelogger-data-backup-${Date.now()}.json`;
          await Filesystem.writeFile({
            path: backupPath,
            data: JSON.stringify(jsonData, null, 2),
            directory: Directory.Data,
            encoding: Encoding.UTF8
          });
          console.log(`MobileDatabase: JSON data backed up to ${backupPath}`);
        }
      } else {
        console.log('MobileDatabase: No JSON data found or file empty');
      }
    } catch (error) {
      console.log('MobileDatabase: No existing JSON file to migrate or migration failed:', error);
    }
  }

  async readData() {
    if (!this.isNative) {
      throw new Error('Use regular API in browser mode');
    }

    try {
      const result = await Filesystem.readFile({
        path: this.dbPath,
        directory: Directory.Data,
        encoding: Encoding.UTF8
      });
      return JSON.parse(result.data);
    } catch (error) {
      console.log('Database file not found, creating new one');
      return this.defaultData;
    }
  }

  async writeData(data) {
    if (!this.isNative) {
      throw new Error('Use regular API in browser mode');
    }

    await Filesystem.writeFile({
      path: this.dbPath,
      data: JSON.stringify(data, null, 2),
      directory: Directory.Data,
      encoding: Encoding.UTF8
    });
  }

  async getAllEntries(options = {}) {
    console.log('mobileDatabase.getAllEntries called:', { isNative: this.isNative, useSQLite: this.useSQLite, options });
    
    if (!this.isNative) {
      // Browser mode - use existing API
      const response = await fetch('/store?' + new URLSearchParams(options));
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.getAllEntries(options);
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    let entries = [...data.keyValuePairs];
    
    console.log('Retrieved entries from JSON database:', { totalEntries: entries.length });

    // If no options provided, return all entries as array (for simple usage)
    if (Object.keys(options).length === 0) {
      console.log('Returning all entries as simple array:', entries.length);
      return entries;
    }

    // Apply filtering logic (similar to LowDB implementation)
    const {
      page = 1,
      limit = 10,
      showAll = false,
      dateFrom,
      dateTo
    } = options;

    // Date filtering
    if (!showAll) {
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

  async addEntry(key, value) {
    console.log('mobileDatabase.addEntry called:', { key, value, isNative: this.isNative, useSQLite: this.useSQLite });
    
    if (!this.isNative) {
      // Browser mode - use existing API
      const response = await fetch(`/store/${key}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value })
      });
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.addEntry(key, value);
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    console.log('Current data before adding:', { totalEntries: data.keyValuePairs.length });
    
    const newEntry = {
      id: data.keyValuePairs.length > 0 ? Math.max(...data.keyValuePairs.map(e => e.id || 0)) + 1 : 1,
      date: new Date().toISOString(),
      key: key,
      value: value
    };
    
    console.log('Adding new entry:', newEntry);

    data.keyValuePairs.push(newEntry);
    await this.writeData(data);
    
    console.log('Entry added successfully. New total:', data.keyValuePairs.length);
    
    return { message: `Added ${key} : ${value}` };
  }

  async deleteEntry(id) {
    console.log('mobileDatabase.deleteEntry called:', { id, isNative: this.isNative, useSQLite: this.useSQLite });
    
    if (!this.isNative) {
      // Browser mode - use existing API
      const response = await fetch(`/store/${id}`, { method: 'DELETE' });
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.deleteEntry(id);
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    const index = data.keyValuePairs.findIndex(entry => entry.id === id);
    
    if (index === -1) {
      throw new Error('Record not found');
    }

    data.keyValuePairs.splice(index, 1);
    await this.writeData(data);
    
    return { message: `Deleted record with ID: ${id}`, deletedId: parseInt(id) };
  }

  async searchEntries(filter, options = {}) {
    console.log('mobileDatabase.searchEntries called:', { filter, options, isNative: this.isNative, useSQLite: this.useSQLite });
    
    if (!this.isNative) {
      // Browser mode - use existing API
      const { numRecords = 50, ...otherOptions } = options;
      const queryParams = new URLSearchParams(otherOptions);
      const response = await fetch(`/store/search/${filter}/${numRecords}?${queryParams}`);
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.searchEntries(filter, options);
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    let entries = [...data.keyValuePairs];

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

    // Apply same filtering logic as getAllEntries
    // ... (similar date filtering and pagination code)
    
    return {
      data: entries,
      pagination: {
        page: 1,
        limit: entries.length,
        total: entries.length,
        totalPages: 1
      }
    };
  }

  async getKeyCounts() {
    console.log('mobileDatabase.getKeyCounts called:', { isNative: this.isNative, useSQLite: this.useSQLite });
    
    if (!this.isNative) {
      // Browser mode - use existing API
      const response = await fetch('/keys/count');
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.getKeyCounts();
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    const keyCounts = {};
    
    data.keyValuePairs.forEach(entry => {
      keyCounts[entry.key] = (keyCounts[entry.key] || 0) + 1;
    });

    const keyCountsArray = Object.entries(keyCounts)
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count);

    return { keyCounts: keyCountsArray };
  }

  async exportAll() {
    console.log('mobileDatabase.exportAll called:', { isNative: this.isNative, useSQLite: this.useSQLite });
    
    if (!this.isNative) {
      const response = await fetch('/export/all');
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.exportAll();
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    return data.keyValuePairs;
  }

  async importData(importData) {
    console.log('mobileDatabase.importData called:', { count: importData.length, isNative: this.isNative, useSQLite: this.useSQLite });
    
    if (!this.isNative) {
      const response = await fetch('/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: importData })
      });
      return response.json();
    }

    if (this.useSQLite) {
      // Use SQLite database
      return await sqliteDatabase.importData(importData);
    }

    // Fallback to JSON (original implementation)
    const data = await this.readData();
    
    // Add imported data with new IDs
    importData.forEach(entry => {
      const newEntry = {
        id: data.keyValuePairs.length > 0 ? Math.max(...data.keyValuePairs.map(e => e.id || 0)) + 1 : 1,
        date: entry.date || new Date().toISOString(),
        key: entry.key,
        value: entry.value
      };
      data.keyValuePairs.push(newEntry);
    });

    await this.writeData(data);
    return { message: `Successfully imported ${importData.length} records` };
  }
}

// Export singleton instance
export const mobileDatabase = new MobileDatabase();

// Initialize on app start
export const initializeMobileDatabase = async () => {
  await mobileDatabase.init();
  console.log('Mobile database initialized');
};

// App state handlers for Capacitor
export const setupAppHandlers = () => {
  if (Capacitor.isNativePlatform()) {
    App.addListener('appStateChange', ({ isActive }) => {
      console.log('App state changed. Is active?', isActive);
      
      if (!isActive) {
        // App is going to background - could save data here
        console.log('App going to background');
      } else {
        // App is coming to foreground - could sync data here
        console.log('App coming to foreground');
      }
    });

    App.addListener('backButton', ({ canGoBack }) => {
      if (!canGoBack) {
        App.exitApp();
      } else {
        window.history.back();
      }
    });
  }
};