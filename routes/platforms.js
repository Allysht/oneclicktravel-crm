const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();

const PLATFORM_DATA = {
  connected: [
    {
      id: 'tbo',
      name: 'TBO Holidays',
      abbr: 'TBO',
      tagline: 'Global B2B travel platform',
      description: 'TBO Holidays is a leading B2B travel distribution platform providing access to flights, hotels, holiday packages, transfers, and visa services worldwide.',
      status: 'live',
      color: '#1D4ED8',
      bg: '#DBEAFE',
      services: ['Flights', 'Hotels', 'Packages', 'Transfers', 'Visa', 'Activities'],
      apiKey: 'sk_live_tbo_••••••••••••••4f2a',
      endpoint: 'api.tboholidays.com/v3',
      environment: 'Production',
      lastSync: '2 min ago',
      uptime: 99.9,
      uptimeBars: [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      stats: { bookings: 68, revenue: 28374, calls: 1240 },
      webhook: 'https://crm.oneclicktravel.com/hooks/tbo',
      rateLimit: '500 req/min',
    },
    {
      id: 'wizzair',
      name: 'Wizzair',
      abbr: 'WZ',
      tagline: 'Low-cost European flights',
      description: 'Wizz Air is an ultra-low-cost carrier operating across Europe, the Middle East, and Central Asia with one of the youngest and most fuel-efficient fleets.',
      status: 'live',
      color: '#9D174D',
      bg: '#FCE7F3',
      services: ['Flights', 'Seat Selection', 'Ancillaries', 'Airport Lounges'],
      apiKey: 'wz_api_••••••••••••••2c9d',
      endpoint: 'api.wizzair.com/9.8',
      environment: 'Production',
      lastSync: '5 min ago',
      uptime: 98.7,
      uptimeBars: [1,1,1,1,1,1,1,1,1,1,1,1,0.5,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1],
      stats: { bookings: 42, revenue: 15654, calls: 872 },
      webhook: 'https://crm.oneclicktravel.com/hooks/wizzair',
      rateLimit: '200 req/min',
    },
  ],
  available: [
    {
      id: 'amadeus',
      name: 'Amadeus',
      abbr: 'AM',
      tagline: 'Global Distribution System',
      description: 'The world\'s leading GDS platform, providing access to global airline, hotel, car rental, and rail inventory with advanced pricing and booking APIs.',
      color: '#065F46',
      bg: '#D1FAE5',
      services: ['Flights', 'Hotels', 'Car Rental', 'Rail', 'Cruises', 'Visa'],
      popularity: 'Most popular',
    },
    {
      id: 'ryanair',
      name: 'Ryanair',
      abbr: 'RY',
      tagline: 'Europe\'s largest budget airline',
      description: 'Access Ryanair\'s full network of 200+ destinations across Europe, North Africa and the Middle East at ultra-competitive fares.',
      color: '#1C3F6E',
      bg: '#DBEAFE',
      services: ['Flights', 'Seat Selection', 'Priority Boarding', 'Hotel Partners'],
      popularity: null,
    },
    {
      id: 'booking',
      name: 'Booking.com',
      abbr: 'BK',
      tagline: 'World\'s largest accommodation platform',
      description: 'Connect to 28M+ accommodation listings worldwide — hotels, apartments, villas, resorts, and hostels via the Booking.com Affiliate API.',
      color: '#003580',
      bg: '#EEF2FF',
      services: ['Hotels', 'Apartments', 'Villas', 'Hostels', 'B&Bs'],
      popularity: null,
    },
    {
      id: 'expedia',
      name: 'Expedia Partner',
      abbr: 'EX',
      tagline: 'Full-service OTA network',
      description: 'Expedia\'s partner API opens up flights, hotels, car hire, activities, and package deals across their global marketplace.',
      color: '#1B2B4B',
      bg: '#F0F9FF',
      services: ['Flights', 'Hotels', 'Packages', 'Cars', 'Activities'],
      popularity: null,
    },
    {
      id: 'sabre',
      name: 'Sabre',
      abbr: 'SB',
      tagline: 'Enterprise travel technology',
      description: 'Sabre\'s SynXis and GDS platform serves airlines, hotels, and agencies with advanced inventory, pricing, and distribution tools.',
      color: '#7C3AED',
      bg: '#F3E8FF',
      services: ['Flights', 'Hotels', 'Corporate Travel', 'NDC'],
      popularity: null,
    },
    {
      id: 'viator',
      name: 'Viator / Tripadvisor',
      abbr: 'VI',
      tagline: 'Tours, activities & experiences',
      description: 'The world\'s largest experiences marketplace — tours, activities, day trips, cooking classes, skip-the-line tickets, and more.',
      color: '#00AF87',
      bg: '#D1FAE5',
      services: ['Activities', 'Tours', 'Transfers', 'Experiences'],
      popularity: null,
    },
  ],
};

router.get('/', auth, (req, res) => {
  const totalCalls = PLATFORM_DATA.connected.reduce((s, p) => s + p.stats.calls, 0);
  const totalRevenue = PLATFORM_DATA.connected.reduce((s, p) => s + p.stats.revenue, 0);
  const totalBookings = PLATFORM_DATA.connected.reduce((s, p) => s + p.stats.bookings, 0);
  res.render('platforms', {
    user: res.locals.user,
    platforms: PLATFORM_DATA,
    summary: { totalCalls, totalRevenue, totalBookings },
  });
});

module.exports = router;
