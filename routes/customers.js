const express = require('express');
const auth = require('../middleware/auth');
const Customer = require('../models/Customer');
const Itinerary = require('../models/Itinerary');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const customers = await Customer.find({ createdBy: res.locals.user.id }).sort({ createdAt: -1 });
    res.render('customers', { user: res.locals.user, customers });
  } catch {
    res.render('customers', { user: res.locals.user, customers: [] });
  }
});

router.get('/new', auth, (req, res) => {
  res.render('customer-new', { user: res.locals.user, error: null });
});

router.post('/', auth, async (req, res) => {
  const { name, email, phone, country, city, notes } = req.body;
  try {
    const customer = await Customer.create({ name, email, phone, country, city, notes, createdBy: res.locals.user.id });
    res.redirect(`/customers/${customer._id}`);
  } catch (err) {
    const error = err.code === 11000 ? 'A customer with that email already exists.' : 'Could not create customer. Please try again.';
    res.render('customer-new', { user: res.locals.user, error });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, createdBy: res.locals.user.id });
    if (!customer) return res.redirect('/customers');
    const itineraries = await Itinerary.find({ customer: customer._id }).sort({ createdAt: -1 });
    res.render('customer-show', { user: res.locals.user, customer, itineraries });
  } catch {
    res.redirect('/customers');
  }
});

router.post('/:id/status', auth, async (req, res) => {
  try {
    await Customer.findOneAndUpdate({ _id: req.params.id, createdBy: res.locals.user.id }, { status: req.body.status });
  } catch { /* ignore */ }
  res.redirect(`/customers/${req.params.id}`);
});

module.exports = router;
