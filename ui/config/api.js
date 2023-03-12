// eslint-disable-next-line import/no-extraneous-dependencies
const { argv } = require('yargs');

function getApiBaseUrl() {
  const { customUrl } = argv;
  // eslint-disable-next-line no-console
  console.log(`proxy url=${customUrl || 'http://localhost:3001'}`);
  if (customUrl) {
    return customUrl;
  }

  return 'http://localhost:3001';
}

module.exports = getApiBaseUrl;
