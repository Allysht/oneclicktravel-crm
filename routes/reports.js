const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, (req, res) => {
  res.render('reports', { user: res.locals.user });
});

module.exports = router;
