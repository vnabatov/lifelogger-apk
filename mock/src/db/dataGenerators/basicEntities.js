const { times } =  require('lodash');

const COUNT = 10;

module.exports = (db) => {
  db.set('basicEntities', times(COUNT).map(i => `Entity ${i}`)).write();
};
