const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  type:        { type: String, enum: ['flight', 'hotel', 'transfer', 'activity'], required: true },
  description: { type: String, required: true, trim: true },
  date:        { type: Date },
  price:       { type: Number, default: 0 },
  currency:    { type: String, default: 'USD' },
  notes:       { type: String, trim: true },
}, { _id: true });

const itinerarySchema = new mongoose.Schema({
  customer:    { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  origin:      { type: String, required: true, trim: true },
  destination: { type: String, required: true, trim: true },
  travelDate:  { type: Date, required: true },
  returnDate:  { type: Date },
  adults:      { type: Number, default: 1, min: 1 },
  children:    { type: Number, default: 0, min: 0 },
  platform:    { type: String, enum: ['TBO', 'Wizzair', 'Amadeus', 'Other'], default: 'TBO' },
  status:      { type: String, enum: ['draft', 'pending', 'confirmed', 'cancelled'], default: 'draft' },
  budget:      { type: Number },
  notes:       { type: String, trim: true },
  items:       [itemSchema],
}, { timestamps: true });

itinerarySchema.virtual('totalCost').get(function () {
  return this.items.reduce((sum, item) => sum + (item.price || 0), 0);
});

itinerarySchema.virtual('pax').get(function () {
  return this.adults + this.children;
});

itinerarySchema.set('toObject', { virtuals: true });
itinerarySchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Itinerary', itinerarySchema);
