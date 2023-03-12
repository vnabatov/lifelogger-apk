// eslint-disable-next-line import/no-extraneous-dependencies
const { createProxyMiddleware }  = require('http-proxy-middleware');
const getApi = require('../config/api');

module.exports = function(app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: getApi(),
      changeOrigin: true
    })
  );
};
