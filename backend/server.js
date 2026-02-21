const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database');

const app = express();

const prepareString = (str, replaceSymbol = '') => {
  return str.replace(/["']/g, '').replace(/[^A-ZА-Яa-zа-я0-9: ._,]/g, replaceSymbol);
};

app.use(express.static(path.join('..', 'ui', 'build')));
app.use(bodyParser.json());

// List all entries with pagination
app.get('/store', async (req, res) => {
  try {
    const { page = 1, limit = 10, showAll = 'false', dateFrom, dateTo } = req.query;
    const result = await db.getAll({
      page: parseInt(page),
      limit: parseInt(limit),
      showAll: showAll === 'true',
      dateFrom,
      dateTo,
    });
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search entries (must be before /store/:key to avoid conflict)
app.get('/store/search/:filter/:numRecords', async (req, res) => {
  try {
    const { filter, numRecords = 50 } = req.params;
    const { page = 1, showAll = 'false', dateFrom, dateTo } = req.query;
    const result = await db.search(filter, {
      numRecords: parseInt(numRecords),
      page: parseInt(page),
      showAll: showAll === 'true',
      dateFrom,
      dateTo,
    });
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Key counts
app.get('/keys/count', async (req, res) => {
  try {
    const keyCounts = await db.getKeyCounts();
    res.json({ keyCounts });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Store a new key-value pair
app.post('/store/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    if (!key || !value) {
      return res.status(400).json({ error: 'Key and value are required' });
    }
    await db.add(key, value);
    res.json({ message: 'Key-value pair stored successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update/add a value for a key
app.put('/store/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    if (!key || !value) {
      return res.status(400).json({ error: 'Key and value are required' });
    }
    await db.add(key, prepareString(value));
    res.json({ message: `Value for key '${key}' set to '${value}'` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get value by key
app.get('/store/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const results = await db.getByKey(key);
    if (results.length === 0) {
      return res.status(404).json({ error: 'Key not found' });
    }
    // Return the latest value for this key
    res.json({ value: results[results.length - 1].value });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete by key name or numeric ID
app.delete('/store/:keyOrId', async (req, res) => {
  try {
    const { keyOrId } = req.params;

    // Check if it's a numeric ID
    if (/^\d+$/.test(keyOrId)) {
      const deleted = await db.deleteById(parseInt(keyOrId));
      if (deleted) {
        res.json({ message: `Deleted record with ID: ${keyOrId}`, deletedId: parseInt(keyOrId) });
      } else {
        res.status(404).json({ error: 'Record not found' });
      }
    } else {
      // Delete by key name
      const results = await db.getByKey(keyOrId);
      if (results.length === 0) {
        return res.status(404).json({ error: 'Key not found' });
      }
      for (const entry of results) {
        await db.deleteById(entry.id);
      }
      res.json({ message: 'Key-value pair deleted successfully' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Catch-all for SPA
app.get('*', function (req, res) {
  res.sendFile('index.html', { root: path.join(__dirname, '..', 'ui', 'build') });
});

// Only start server when run directly (not when imported for tests)
if (require.main === module) {
  require('dotenv').config();
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;