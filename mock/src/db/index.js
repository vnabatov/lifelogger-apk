const path =  require('path');
const low =  require('lowdb');
const FileSync =  require('lowdb/adapters/FileSync');

const index = new FileSync(path.resolve(__dirname, 'database.json'));
const db = low(index);

module.exports = db;
