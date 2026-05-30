const express = require('express');
const auth = require('../middleware/auth');
const Itinerary = require('../models/Itinerary');
const Customer = require('../models/Customer');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const itineraries = await Itinerary.find({ createdBy: res.locals.user.id })
      .populate('customer', 'name email')
      .sort({ createdAt: -1 });
    res.render('itineraries', { user: res.locals.user, itineraries });
  } catch {
    res.render('itineraries', { user: res.locals.user, itineraries: [] });
  }
});

router.get('/new', auth, async (req, res) => {
  try {
    const customers = await Customer.find({ createdBy: res.locals.user.id, status: 'active' }).sort({ name: 1 });
    const selectedCustomer = req.query.customer
      ? await Customer.findOne({ _id: req.query.customer, createdBy: res.locals.user.id })
      : null;
    res.render('itinerary-new', { user: res.locals.user, customers, selectedCustomer, error: null });
  } catch {
    res.redirect('/itineraries');
  }
});

router.post('/', auth, async (req, res) => {
  const { customerId, origin, destination, travelDate, returnDate, adults, children, platform, budget, notes } = req.body;
  try {
    const itinerary = await Itinerary.create({
      customer: customerId,
      origin, destination, travelDate,
      returnDate: returnDate || undefined,
      adults: parseInt(adults) || 1,
      children: parseInt(children) || 0,
      platform, notes,
      budget: budget ? parseFloat(budget) : undefined,
      createdBy: res.locals.user.id,
    });
    res.redirect(`/itineraries/${itinerary._id}`);
  } catch (err) {
    const customers = await Customer.find({ createdBy: res.locals.user.id, status: 'active' }).sort({ name: 1 });
    res.render('itinerary-new', { user: res.locals.user, customers, selectedCustomer: null, error: 'Could not create itinerary. Check all required fields.' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const itinerary = await Itinerary.findOne({ _id: req.params.id, createdBy: res.locals.user.id }).populate('customer');
    if (!itinerary) return res.redirect('/itineraries');
    res.render('itinerary-show', { user: res.locals.user, itinerary });
  } catch {
    res.redirect('/itineraries');
  }
});

router.get('/:id/brochure', auth, async (req, res) => {
  try {
    const itinerary = await Itinerary.findOne({ _id: req.params.id, createdBy: res.locals.user.id }).populate('customer');
    if (!itinerary) return res.redirect('/itineraries');

    // Group items by type for the brochure sections
    const grouped = {
      flight:   itinerary.items.filter(i => i.type === 'flight'),
      hotel:    itinerary.items.filter(i => i.type === 'hotel'),
      transfer: itinerary.items.filter(i => i.type === 'transfer'),
      activity: itinerary.items.filter(i => i.type === 'activity'),
    };

    // Cost breakdown per group
    const costByType = {};
    for (const [type, items] of Object.entries(grouped)) {
      costByType[type] = items.reduce((s, i) => s + (i.price || 0), 0);
    }

    res.render('itinerary-brochure', {
      user: res.locals.user,
      itinerary,
      grouped,
      costByType,
      autoprint: req.query.print === '1',
    });
  } catch {
    res.redirect('/itineraries');
  }
});

router.post('/:id/items', auth, async (req, res) => {
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const { type, description, date, price, notes } = req.body;
  try {
    const updated = await Itinerary.findOneAndUpdate(
      { _id: req.params.id, createdBy: res.locals.user.id },
      { $push: { items: { type, description, date: date || undefined, price: parseFloat(price) || 0, notes } } },
      { new: true }
    );
    if (!updated) throw new Error('Not found');
    const newItem = updated.items[updated.items.length - 1];
    if (isAjax) return res.json({ success: true, item: newItem.toObject(), totalCost: updated.totalCost });
    res.redirect(`/itineraries/${req.params.id}`);
  } catch (err) {
    if (isAjax) return res.status(400).json({ error: 'Failed to add item' });
    res.redirect(`/itineraries/${req.params.id}`);
  }
});

router.post('/:id/items/:itemId/delete', auth, async (req, res) => {
  try {
    await Itinerary.findOneAndUpdate(
      { _id: req.params.id, createdBy: res.locals.user.id },
      { $pull: { items: { _id: req.params.itemId } } }
    );
  } catch { /* ignore */ }
  res.redirect(`/itineraries/${req.params.id}`);
});

router.post('/:id/status', auth, async (req, res) => {
  try {
    await Itinerary.findOneAndUpdate(
      { _id: req.params.id, createdBy: res.locals.user.id },
      { status: req.body.status }
    );
  } catch { /* ignore */ }
  res.redirect(`/itineraries/${req.params.id}`);
});

module.exports = router;
