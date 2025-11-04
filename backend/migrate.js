const mysql = require('mysql');
const database = require('./database');
require('dotenv').config();

async function migrateFromMySQL() {
  console.log('Starting migration from MySQL to LowDB...');

  // Create MySQL connection
  const pool = mysql.createPool({
    connectionLimit: 10,
    host: 'localhost',
    user: 'root',
    password: process.env.MYSQL_PASSWORD,
    database: 'keyvaluestore',
  });

  try {
    // Initialize LowDB
    await database.init();
    console.log('LowDB initialized');

    // Fetch all data from MySQL
    const query = 'SELECT `id`, `date`, `key`, `value` FROM keyValuePairs ORDER BY date ASC';
    
    pool.query(query, async (error, results) => {
      if (error) {
        console.error('MySQL query error:', error);
        process.exit(1);
      }

      console.log(`Found ${results.length} records in MySQL`);

      if (results.length === 0) {
        console.log('No data to migrate');
        pool.end();
        return;
      }

      try {
        // Import data to LowDB
        const importedCount = await database.importData(results);
        console.log(`Successfully migrated ${importedCount} records to LowDB`);

        // Verify migration
        const allData = await database.exportAll();
        console.log(`Verification: LowDB now contains ${allData.length} records`);

        pool.end();
        console.log('Migration completed successfully!');
        console.log('You can now use the LowDB version of your application.');
      } catch (importError) {
        console.error('Error importing to LowDB:', importError);
        pool.end();
        process.exit(1);
      }
    });

  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

// Run migration if this script is executed directly
if (require.main === module) {
  migrateFromMySQL();
}

module.exports = { migrateFromMySQL };