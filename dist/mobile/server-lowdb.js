const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const fetch = require('node-fetch');
const database = require('./database');

const app = express();

async function main() {
  require('dotenv').config();

  const prepareString = (str, replaceSymbol = '') => {
    return str.replace(/["']/g, '').replace(/[^A-ZА-Яa-zа-я0-9: ._,]/g, replaceSymbol)
  }

  // Initialize database
  await database.init();
  console.log('LowDB database initialized successfully');

  app.use(express.static(path.join('..', 'ui', 'build')));
  app.use(bodyParser.json());

  app.post('/generateQuestions', async (req, res) => {
    try {
      console.log(req.body);

      const response = await fetch('http://77.51.213.160:25625/questions',
        {
          method: "POST",
          body: JSON.stringify(req.body),
          headers: {
            "Content-Type": "application/json",
          },
        })
      const json = await response.json()

      console.log(json);
      res.json(json);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: 'Failed to generate questions' });
    }
  });

  app.get('/store', async (req, res) => {
    try {
      const { page = 1, limit = 10, showAll = 'false', dateFrom, dateTo } = req.query;
      
      console.log('Store endpoint params:', { page, limit, showAll, dateFrom, dateTo });
      
      const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        showAll: showAll === 'true',
        dateFrom,
        dateTo
      };

      const result = await database.getAll(options);
      
      console.log('Returned records:', result.data.length);
      console.log('Total records:', result.pagination.total);
      
      res.json(result);
    } catch (error) {
      console.error('Store endpoint error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/store/search/:filter/:numRecords', async (req, res) => {
    try {
      const { filter, numRecords = 50 } = req.params;
      const { page = 1, showAll = 'false', dateFrom, dateTo } = req.query;

      console.log('Search endpoint params:', { filter, numRecords, page, showAll, dateFrom, dateTo });

      const options = {
        numRecords: parseInt(numRecords),
        page: parseInt(page),
        showAll: showAll === 'true',
        dateFrom,
        dateTo
      };

      const result = await database.search(filter, options);
      
      console.log('Search query completed');
      console.log('Returned filtered records:', result.data.length);
      console.log('Total filtered records:', result.pagination.total);
      
      res.json(result);
    } catch (error) {
      console.error('Search endpoint error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.put('/store/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const { value } = req.body;
      
      if (!key || !value) {
        res.status(400).json({ error: 'Key and value are required' });
        return;
      }

      const newEntry = await database.add(key, prepareString(value));
      console.log('Added new entry:', newEntry);
      
      res.json({ message: `Added ${key} : ${value}` });
    } catch (error) {
      console.error('Add entry error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/keys/count', async (req, res) => {
    try {
      const keyCounts = await database.getKeyCounts();
      
      const response = { keyCounts };
      res.json(response);
    } catch (error) {
      console.error('Keys count error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.delete('/store/:id', async (req, res) => {
    try {
      const { id } = req.params;
      console.log('DELETE request received for ID:', id);
      
      if (!id) {
        res.status(400).json({ error: 'ID is required' });
        return;
      }

      const deleted = await database.deleteById(id);
      
      if (deleted) {
        console.log('Successfully deleted record with ID:', id);
        res.json({ message: `Deleted record with ID: ${id}`, deletedId: parseInt(id) });
      } else {
        console.log('Record not found with ID:', id);
        res.status(404).json({ error: 'Record not found' });
      }
    } catch (error) {
      console.error('Delete error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  app.get('/store/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const results = await database.getByKey(key);
      res.json(results);
    } catch (error) {
      console.error('Get by key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Export/Import endpoints for data management
  app.get('/export/all', async (req, res) => {
    try {
      const allData = await database.exportAll();
      res.json(allData);
    } catch (error) {
      console.error('Export error:', error);
      res.status(500).json({ error: 'Export failed' });
    }
  });

  app.post('/import', async (req, res) => {
    try {
      const { data } = req.body;
      if (!data || !Array.isArray(data)) {
        res.status(400).json({ error: 'Invalid data format. Expected array.' });
        return;
      }

      const importedCount = await database.importData(data);
      res.json({ message: `Successfully imported ${importedCount} records` });
    } catch (error) {
      console.error('Import error:', error);
      res.status(500).json({ error: 'Import failed' });
    }
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      database: 'lowdb',
      timestamp: new Date().toISOString()
    });
  });

  app.get('*', function (req, res) {
    res.sendFile('index.html', { root: path.join(__dirname, '..', 'ui', 'build') });
  });

  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
    console.log(`Database: LowDB (JSON file-based)`);
    console.log(`Health check: http://localhost:${PORT}/health`);
  });
}

main().catch(console.error);

module.exports = app