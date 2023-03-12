const path = require('path');
const express = require('express');
const db = require('./src/db/index');
const DBDefaultData = require('./src/db/database.default.json');
const dataGenerator = require('./src/db/dataGenerators');
const endpoints = require('./src/endpoints');

db.setState(DBDefaultData).write();
dataGenerator(db);

const appExpress = express();
const port = process.env.PORT || 3001;

appExpress.use(express.static(path.join(__dirname, '../ui/build')));

appExpress.use('/api/v1', endpoints);

appExpress.get('/*', (req, res) => {
  res.sendFile(path.join(__dirname, '../ui/build/index.html'));
});

// eslint-disable-next-line no-console
appExpress.listen(port, () => console.log(`Mock server started on port ${port}`));
