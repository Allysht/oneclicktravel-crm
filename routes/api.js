const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();

function hr(seed, min, max) {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  return min + (Math.abs(h) % (max - min + 1));
}

function pad(n) { return String(n).padStart(2, '0'); }
function fmtTime(h, m) { return `${pad(h % 24)}:${pad(m)}`; }

// ─── Flights ──────────────────────────────────────────────────────
router.post('/search/flights', auth, (req, res) => {
  const { origin = 'Origin', destination = 'Destination', date, adults = 1, platform = 'all' } = req.body;

  const catalog = {
    TBO: [
      { name: 'Emirates',        code: 'EK' },
      { name: 'British Airways', code: 'BA' },
      { name: 'Qatar Airways',   code: 'QR' },
      { name: 'Lufthansa',       code: 'LH' },
      { name: 'Air France',      code: 'AF' },
    ],
    Wizzair: [
      { name: 'Wizz Air',  code: 'W6' },
      { name: 'Ryanair',   code: 'FR' },
      { name: 'easyJet',   code: 'U2' },
      { name: 'Jet2',      code: 'LS' },
    ],
    Amadeus: [
      { name: 'Singapore Airlines', code: 'SQ' },
      { name: 'KLM',                code: 'KL' },
      { name: 'Swiss International', code: 'LX' },
      { name: 'Turkish Airlines',    code: 'TK' },
      { name: 'Etihad Airways',      code: 'EY' },
    ],
  };

  const pool = platform === 'all'
    ? [...catalog.TBO, ...catalog.Wizzair, ...catalog.Amadeus]
    : (catalog[platform] || catalog.TBO);

  const results = pool.slice(0, 5).map((airline, i) => {
    const s = `${origin}${destination}${airline.code}`;
    const depH = hr(s + 'd', 5, 19);
    const depM = [0, 15, 30, 45][hr(s + 'dm', 0, 3)];
    const durH = hr(s + 'h', 1, 10);
    const durM = [0, 20, 40][hr(s + 'm', 0, 2)];
    const stops = i < 2 ? 0 : hr(s + 'st', 0, 1);
    const cabin = i < 3 ? 'Economy' : 'Business';
    const ppp = hr(s + 'p', cabin === 'Business' ? 400 : 80, cabin === 'Business' ? 1800 : 620);
    const src = platform === 'all'
      ? (['TBO', 'TBO', 'Wizzair', 'Wizzair', 'Amadeus'][i] || 'TBO')
      : platform;

    return {
      id: `fl-${airline.code}-${i}`,
      type: 'flight',
      platform: src,
      airline: airline.name,
      flightNo: `${airline.code}${hr(s + 'n', 100, 9999)}`,
      from: origin,
      to: destination,
      dep: fmtTime(depH, depM),
      arr: fmtTime(depH + durH, (depM + durM) % 60),
      duration: `${durH}h${durM ? ' ' + durM + 'm' : ''}`,
      stops,
      stopsLabel: stops === 0 ? 'Direct' : `${stops} stop`,
      cabin,
      baggage: cabin === 'Business' ? '32kg + carry-on' : (stops === 0 ? '23kg included' : 'Carry-on only'),
      refundable: i < 2,
      ppp,
      total: ppp * parseInt(adults),
    };
  });

  res.json({ results });
});

// ─── Hotels ───────────────────────────────────────────────────────
router.post('/search/hotels', auth, (req, res) => {
  const { destination = 'Destination', checkin, checkout, adults = 2, platform = 'all' } = req.body;
  const city = destination.split(',')[0].trim();
  const nights = checkin && checkout
    ? Math.max(1, Math.round((new Date(checkout) - new Date(checkin)) / 86400000))
    : 3;

  const templates = [
    { suffix: 'Grand Hotel',      stars: 5, room: 'Deluxe Double Room',    area: 'City Centre'       },
    { suffix: 'Plaza Suites',     stars: 4, room: 'Superior Suite',        area: 'Old Town'           },
    { suffix: 'City Boutique',    stars: 4, room: 'Classic Double Room',   area: 'Arts District'      },
    { suffix: 'Airport Comfort',  stars: 3, room: 'Standard Twin Room',    area: 'Near Airport'       },
    { suffix: 'Luxury Waterfront',stars: 5, room: 'Junior Suite',          area: 'Waterfront'         },
  ];

  const amenityPools = [
    ['Free WiFi', 'Breakfast included', 'Rooftop pool', 'Spa & wellness'],
    ['Free WiFi', 'Restaurant', 'Fitness centre', 'Concierge service'],
    ['Free WiFi', 'Bar & lounge', 'Room service 24h', 'Airport shuttle'],
    ['Free WiFi', 'Free parking', 'Express check-in', 'Breakfast available'],
    ['Free WiFi', 'Private beach', 'Fine dining', 'Butler service', 'Spa'],
  ];

  const platMap = ['TBO', 'Amadeus', 'TBO', 'Wizzair', 'Amadeus'];

  const results = templates.map((t, i) => {
    const s = `${destination}ht${i}`;
    const ppn = hr(s + 'p', 55, 140) * t.stars;
    const plat = platform === 'all' ? platMap[i] : platform;
    return {
      id: `ht-${i}`,
      type: 'hotel',
      platform: plat,
      name: `${city} ${t.suffix}`,
      stars: t.stars,
      area: t.area,
      address: `${destination}`,
      room: t.room,
      amenities: amenityPools[i],
      checkin: checkin || 'TBD',
      checkout: checkout || 'TBD',
      nights,
      ppn,
      total: ppn * nights,
      currency: 'USD',
      rating: (3.4 + (t.stars - 2) * 0.35 + hr(s + 'r', 0, 5) * 0.1).toFixed(1),
      reviews: hr(s + 'rv', 80, 3200),
      cancellation: i < 2 ? 'Free cancellation' : 'Non-refundable',
    };
  });

  res.json({ results });
});

// ─── Restaurants ──────────────────────────────────────────────────
router.post('/search/restaurants', auth, (req, res) => {
  const { destination = 'Destination', cuisine = '' } = req.body;
  const city = destination.split(',')[0].trim();

  const templates = [
    { name: `${city} Grand Bistro`,      cuisine: 'French',         price: '$$',   ppp: 35  },
    { name: `La Trattoria ${city}`,      cuisine: 'Italian',        price: '$$',   ppp: 30  },
    { name: `${city} Spice Garden`,      cuisine: 'Asian Fusion',   price: '$$$',  ppp: 60  },
    { name: `The ${city} Grill`,         cuisine: 'Steakhouse',     price: '$$$',  ppp: 80  },
    { name: `${city} Rooftop Kitchen`,   cuisine: 'Mediterranean',  price: '$$$$', ppp: 105 },
  ];

  const descriptions = [
    'Classic cuisine in an elegant setting with a celebrated wine cellar and daily seasonal specials.',
    'Handmade pasta, wood-fired pizzas, and tiramisu made to a 100-year-old family recipe.',
    'Contemporary Asian flavours with inventive cocktails and an electric atmosphere.',
    'Prime dry-aged cuts over open flame, paired with an outstanding whisky collection.',
    'Panoramic city views with fresh Mediterranean sharing plates and sunset cocktails.',
  ];

  const filtered = cuisine
    ? templates
        .filter(t => t.cuisine.toLowerCase().includes(cuisine.toLowerCase()))
        .concat(templates)
        .slice(0, 5)
    : templates;

  const results = filtered.slice(0, 5).map((t, i) => {
    const s = `${destination}rs${i}`;
    return {
      id: `rs-${i}`,
      type: 'restaurant',
      platform: 'Manual',
      name: t.name,
      cuisine: t.cuisine,
      priceRange: t.price,
      description: descriptions[i],
      address: `${city} City Centre`,
      rating: (3.7 + hr(s + 'r', 0, 12) * 0.1).toFixed(1),
      reviews: hr(s + 'rv', 60, 3500),
      ppp: t.ppp,
      openHours: ['12:00 – 22:30', '11:30 – 23:00', '18:00 – 00:00', '12:00 – 22:00', '18:00 – 23:30'][i],
    };
  });

  res.json({ results });
});

// ─── Transfers ────────────────────────────────────────────────────
router.post('/search/transfers', auth, (req, res) => {
  const { from = 'Airport', to = 'Hotel', adults = 2 } = req.body;

  const vehicles = [
    { type: 'Economy Sedan',        model: 'Toyota Corolla or similar',    cap: 3, base: 30  },
    { type: 'Standard Saloon',      model: 'Mercedes C-Class or similar',  cap: 4, base: 55  },
    { type: 'Executive Saloon',     model: 'Mercedes E-Class or similar',  cap: 4, base: 90  },
    { type: 'MPV / People Carrier', model: 'Mercedes V-Class or similar',  cap: 7, base: 75  },
    { type: 'Luxury SUV',           model: 'BMW X5 or similar',            cap: 5, base: 130 },
  ];

  const results = vehicles.map((v, i) => {
    const s = `${from}${to}v${i}`;
    const price = v.base + hr(s + 'p', 0, 40);
    const inclusions = [
      'Meet & greet sign',
      'Flight monitoring',
      ...(i > 1 ? ['Complimentary water'] : []),
      ...(i > 3 ? ['Wi-Fi onboard', 'Newspaper'] : []),
    ];
    return {
      id: `tr-${i}`,
      type: 'transfer',
      platform: i < 3 ? 'TBO' : 'Amadeus',
      vehicle: v.type,
      model: v.model,
      capacity: v.cap,
      from,
      to,
      duration: `${hr(s + 'd', 20, 65)} min`,
      inclusions,
      price,
      cancellation: i < 3 ? 'Free cancellation up to 24h' : 'Non-refundable',
    };
  });

  res.json({ results });
});

// ─── Activities ───────────────────────────────────────────────────
router.post('/search/activities', auth, (req, res) => {
  const { destination = 'Destination', category = '' } = req.body;
  const city = destination.split(',')[0].trim();

  const activities = [
    {
      name: `${city} Highlights Walking Tour`,
      category: 'Guided Tour', duration: '3 hours',
      desc: `Explore ${city}'s most iconic landmarks and hidden gems with an expert local guide.`,
      includes: ['Professional guide', 'Headset device', 'City map'], ppp: 35,
    },
    {
      name: `${city} Food & Wine Trail`,
      category: 'Food & Drink', duration: '4 hours',
      desc: 'Sample the best local street food, artisan produce, and regional wines.',
      includes: ['5 food tastings', '3 wine tastings', 'Recipe booklet'], ppp: 75,
    },
    {
      name: `Skip-the-Line Museum Access`,
      category: 'Culture', duration: 'Full day',
      desc: 'Pre-booked priority tickets to the top museums and galleries, no queues.',
      includes: ['Fast-track entry', 'Audio guide app', 'Museum map'], ppp: 55,
    },
    {
      name: `Day Excursion from ${city}`,
      category: 'Day Trip', duration: 'Full day (10h)',
      desc: 'Discover stunning countryside and charming villages on a guided day out.',
      includes: ['Return transport', 'Local guide', 'Lunch', 'Entry fees'], ppp: 115,
    },
    {
      name: `${city} Sunset Sailing Cruise`,
      category: 'Leisure', duration: '2.5 hours',
      desc: 'Sail the coastline at golden hour with drinks, snacks, and panoramic views.',
      includes: ['Welcome drink', 'Snacks board', 'Skipper'], ppp: 65,
    },
  ];

  const filtered = category
    ? activities
        .filter(a => a.category.toLowerCase().includes(category.toLowerCase()))
        .concat(activities)
        .slice(0, 5)
    : activities;

  const results = filtered.slice(0, 5).map((a, i) => {
    const s = `${destination}ac${i}`;
    return {
      id: `ac-${i}`,
      type: 'activity',
      platform: 'Manual',
      name: a.name,
      category: a.category,
      duration: a.duration,
      description: a.desc,
      includes: a.includes,
      ppp: a.ppp,
      rating: (4.0 + hr(s + 'r', 0, 9) * 0.1).toFixed(1),
      reviews: hr(s + 'rv', 40, 2800),
      availability: 'Available daily',
    };
  });

  res.json({ results });
});

module.exports = router;
