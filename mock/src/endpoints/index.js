const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/entities', (req, res) => {
  const items = db.get('basicEntities').value()
  res.send({ totalAmount: items.length, items }).status(200).end();
});

router.get('/users', (req, res) => {
  const items = db.get('users').value()
  res.send({ totalAmount: items.length, items }).status(200).end();
});

module.exports = router;
