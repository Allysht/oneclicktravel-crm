const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, (req, res) => {
  res.render('dashboard', { user: res.locals.user });
});

module.exports = router;
