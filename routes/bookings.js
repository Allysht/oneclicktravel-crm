const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, (req, res) => {
  res.render('bookings', { user: res.locals.user });
});

module.exports = router;
