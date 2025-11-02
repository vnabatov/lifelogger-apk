const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql');
const path = require('path');
const fetch = require('node-fetch');

const app = express();

async function main() {
  require('dotenv').config();

  const prepareString = (str, replaceSymbol = '') => {
    return str.replace(/["']/g, '').replace(/[^A-ZА-Яa-zа-я0-9: ._,]/g, replaceSymbol)
  }


  console.log(`MYSQL_PASSWORD exists=${process.env.MYSQL_PASSWORD}`);

const pool = mysql.createPool({
  connectionLimit: 10,
  host: 'localhost',
  user: 'root',
  password: process.env.MYSQL_PASSWORD,
  database: 'keyvaluestore',
});

    app.use(express.static(path.join('..', 'ui', 'build')));
    app.use(bodyParser.json());

    app.post('/generateQuestions', async (req, res) => {
      try {
        console.log(req.body);


        //     var post_data = JSON.stringify(req.body)
        //     var post_options = {
        //       host: '77.51.213.160',
        //       port: '25625',
        //       path: '/questions',
        //       method: 'POST',
        //       headers: {
        //           'Content-Type': 'application/json',
        //           'Content-Length': Buffer.byteLength(post_data)
        //       }
        //   };
        //   var post_req = http.request(post_options, function(res) {
        //     res.setEncoding('utf8');
        //     res.on('data', function (chunk) {
        //         console.log('Response: ' + chunk);
        //     });
        //     post_req.write(post_data);
        //     post_req.end();
        // });

        const response = await fetch('http://77.51.213.160:25625/questions',
          {
            method: "POST",
            body: JSON.stringify(req.body),
            headers: {
              "Content-Type": "application/json",
              // 'Content-Type': 'application/x-www-form-urlencoded',
            },
          })
        const json = await response.json()

        console.log(json);
        res.json(json);
      } catch (error) {
        console.log(error);
      }
    });

app.get('/store', (req, res) => {
  const { page = 1, limit = 10, showAll = 'false', dateFrom, dateTo } = req.query;
  const offset = (page - 1) * parseInt(limit);
  const limitNum = parseInt(limit);
  
  console.log('Store endpoint params:', { page, limit, showAll, dateFrom, dateTo });
  
  let whereClause = '';
  let queryParams = [];
  
  if (showAll !== 'true') {
    // Show only last month's data
    whereClause = 'WHERE date >= DATE_SUB(NOW(), INTERVAL 1 MONTH)';
  } else if (dateFrom && dateTo) {
    // Custom date range
    console.log('Using date range filter:', dateFrom, 'to', dateTo);
    whereClause = 'WHERE DATE(date) >= ? AND DATE(date) <= ?';
    queryParams.push(dateFrom, dateTo);
  } else if (dateFrom) {
    // From date only
    whereClause = 'WHERE DATE(date) >= ?';
    queryParams.push(dateFrom);
  } else if (dateTo) {
    // To date only
    whereClause = 'WHERE DATE(date) <= ?';
    queryParams.push(dateTo);
  }
  
  const query = `SELECT \`id\`, \`date\`, \`key\`, \`value\` FROM keyValuePairs ${whereClause} ORDER BY DATE DESC LIMIT ? OFFSET ?`;
  const countQuery = `SELECT COUNT(*) as total FROM keyValuePairs ${whereClause}`;
  
  // Add pagination parameters
  queryParams.push(limitNum, offset);
  
  console.log('Store query:', query, 'params:', queryParams);
  console.log('Count query:', countQuery);
  
  // Get total count (without pagination params)
  const countParams = queryParams.slice(0, -2); // Remove limit and offset for count
  pool.query(countQuery, countParams, (countError, countResults) => {
    if (countError) {
      console.error('Count query error:', countError);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    
    const total = countResults[0].total;
    console.log('Total records:', total);
    
    // Get paginated data
    pool.query(query, queryParams, (error, results) => {
      if (error) {
        console.error('Data query error:', error);
        res.status(500).json({ error: 'Internal server error' });
      } else {
        console.log('Returned records:', results.length);
        res.json({
          data: results,
          pagination: {
            page: parseInt(page),
            limit: limitNum,
            total: total,
            totalPages: Math.ceil(total / limitNum)
          }
        });
      }
    });
  });
});

app.get('/store/search/:filter/:numRecords', (req, res) => {
  const { filter, numRecords = 50 } = req.params;
  const { page = 1, showAll = 'false', dateFrom, dateTo } = req.query;
  const limit = parseInt(numRecords);
  const offset = (page - 1) * limit;

  console.log('Search endpoint params:', { filter, numRecords, page, showAll, dateFrom, dateTo });

  let baseWhere = '';
  let dateWhere = '';
  let fullWhere = '';
  let queryParams = [];
  
  if(filter && filter.includes(":")) {
    baseWhere = '`key` LIKE ?';
  } else {
    baseWhere = '`key` LIKE ?';
  }
  
  const filterParam = filter && filter.includes(":") ? prepareString(filter) : `%${prepareString(filter)}%`;
  queryParams.push(filterParam);
  
  if (showAll !== 'true') {
    dateWhere = 'date >= DATE_SUB(NOW(), INTERVAL 1 MONTH)';
  } else if (dateFrom && dateTo) {
    // Custom date range
    console.log('Using date range filter in search:', dateFrom, 'to', dateTo);
    dateWhere = 'DATE(date) >= ? AND DATE(date) <= ?';
    queryParams.push(dateFrom, dateTo);
  } else if (dateFrom) {
    // From date only
    dateWhere = 'DATE(date) >= ?';
    queryParams.push(dateFrom);
  } else if (dateTo) {
    // To date only
    dateWhere = 'DATE(date) <= ?';
    queryParams.push(dateTo);
  }
  
  if (baseWhere && dateWhere) {
    fullWhere = `WHERE ${baseWhere} AND ${dateWhere}`;
  } else if (baseWhere) {
    fullWhere = `WHERE ${baseWhere}`;
  } else if (dateWhere) {
    fullWhere = `WHERE ${dateWhere}`;
  }
  
  const query = `SELECT \`id\`, \`date\`, \`key\`, \`value\` FROM keyValuePairs ${fullWhere} ORDER BY DATE DESC LIMIT ? OFFSET ?`;
  const countQuery = `SELECT COUNT(*) as total FROM keyValuePairs ${fullWhere}`;
  
  // Add pagination parameters
  queryParams.push(limit, offset);
  
  console.log('Search query:', query);
  console.log('Query params:', queryParams);
  console.log('Pagination:', { page, limit, offset });
  
  // Get total count (without pagination params)
  const countParams = queryParams.slice(0, -2); // Remove limit and offset for count
  pool.query(countQuery, countParams, (countError, countResults) => {
    if (countError) {
      console.error('Count query error:', countError);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    
    const total = countResults[0].total;
    console.log('Total filtered records:', total);
    
    // Get paginated data
    pool.query(query, queryParams, (error, results) => {
      if (error) {
        console.error('Search query error:', error);
        res.status(500).json({ error: 'Internal server error' });
      } else {
        console.log('Returned filtered records:', results.length);
        res.json({
          data: results,
          pagination: {
            page: parseInt(page),
            limit: limit,
            total: total,
            totalPages: Math.ceil(total / limit)
          }
        });
      }
    });
  });
});

    app.put('/store/:key', (req, res) => {
      const { key } = req.params;
      const { value } = req.body;
      if (!key || !value) {
        res.status(400).json({ error: 'Key and value are required' });
      } else {
        const query = 'INSERT INTO keyValuePairs (`key`, `value`) VALUES (?, ?)';
        const params = [key, prepareString(value)];
        pool.query(query, params, (error, results) => {
          if (error) {
            console.error(error);
            res.json({ message: `Error` });
          } else {
            res.json({ message: `Added ${key} : ${value}` });
          }
        });
      }
    });

    app.get('/keys/count', (req, res) => {
      const query = 'SELECT `key`, COUNT(*) AS count FROM keyValuePairs GROUP BY `key` ORDER BY count DESC';
      pool.query(query, (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ error: 'Internal server error' });
        } else {
          const keyCounts = results.map(row => ({
            key: row.key,
            count: row.count
          }));

          const response = { keyCounts };

          res.json(response);
        }
      });
    });

app.delete('/store/:id', (req, res) => {
  const { id } = req.params;
  console.log('DELETE request received for ID:', id);
  
  if (!id) {
    res.status(400).json({ error: 'ID is required' });
  } else {
    const query = 'DELETE FROM keyValuePairs WHERE `id` = ?';
    const params = [id];
    console.log('DELETE query:', query, 'params:', params);
    
    pool.query(query, params, (error, results) => {
      if (error) {
        console.error('DELETE error:', error);
        res.status(500).json({ error: 'Internal server error' });
      } else {
        console.log('DELETE results:', results);
        if (results.affectedRows > 0) {
          res.json({ message: `Deleted record with ID: ${id}`, deletedId: parseInt(id) });
        } else {
          res.status(404).json({ error: 'Record not found' });
        }
      }
    });
  }
});

    app.get('/store/:key', (req, res) => {
      const { key } = req.params;
      const query = 'SELECT `key`, `value` FROM keyValuePairs WHERE key=' + key;
      try {
        pool.query(query, (error, results) => {
          if (error) {
            console.error(error);
            res.status(500).json({ error: 'Internal server error' });
          } else {
            res.json(results);
          }
        });
      } catch (e) {
        console.error(e);
      }
    });

    app.get('*', function (req, res) {
      res.sendFile('index.html', { root: path.join(__dirname, '..', 'ui', 'build') });
    });

    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
}

main();

module.exports = app