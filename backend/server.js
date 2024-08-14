const express = require('express');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const path = require('path');
const fetch = require('node-fetch');

const app = express();

async function main() {
  require('dotenv').config();

  const prepareString = (str, replaceSymbol = '') => {
    return str.replace(/["']/g, '').replace(/[^A-ZА-Яa-zа-я0-9: ._,]/g, replaceSymbol)
  }


  console.log(`MYSQL_PASSWORD exists=${process.env.MYSQL_PASSWORD}`);

  const pool = mysql.createConnection({
    host: 'localhost',
    user: 'lifelogger',
    password: process.env.MYSQL_PASSWORD,
    database: 'lifelogger'
  });
  pool.connect((err) => {
    if (err) {
      console.error('Error connecting to MySQL:', err);
      return;
    }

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
      const query = 'SELECT `date`, `key`, `value` FROM keyValuePairs ORDER BY DATE DESC LIMIT 10';
      pool.query(query, (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ error: 'Internal server error' });
        } else {
          res.json(results);
        }
      });
    });

    app.get('/store/search/:filter/:numRecords', (req, res) => {
      const { filter, numRecords = 50 } = req.params;

      let query = 'SELECT `date`, `key`, `value` FROM keyValuePairs WHERE `key` LIKE "%' + prepareString(filter) + '%" ORDER BY DATE DESC LIMIT ' + numRecords.replace(/[^0-9]/g, '');
      if (filter && filter.includes(":")) {
        query = 'SELECT `date`, `key`, `value` FROM keyValuePairs WHERE `key` LIKE "' + prepareString(filter) + '" ORDER BY DATE DESC LIMIT ' + numRecords.replace(/[^0-9]/g, '');
      }
      pool.query(query, (error, results) => {
        if (error) {
          console.error(error);
          res.status(500).json({ error: 'Internal server error' });
        } else {
          res.json(results);
        }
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
  });


}
module.exports = app
main()
