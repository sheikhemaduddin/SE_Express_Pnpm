const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { simulateDBQuery } = require('../services/simulator');

let users = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  name: `User ${i + 1}`,
  email: `user${i + 1}@example.com`,
  role: i % 10 === 0 ? 'admin' : 'user',
  createdAt: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
  lastLogin: new Date(Date.now() - Math.random() * 1000000000).toISOString(),
  preferences: {
    theme: i % 2 === 0 ? 'dark' : 'light',
    notifications: i % 3 !== 0,
    language: ['en', 'ar', 'fr', 'de'][i % 4],
  },
}));

// GET /api/users
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 10, role } = req.query;
    await simulateDBQuery(40);

    let filtered = role ? users.filter(u => u.role === role) : [...users];
    const start = (parseInt(page) - 1) * parseInt(limit);

    res.json({
      data: filtered.slice(start, start + parseInt(limit)).map(u => ({
        ...u,
        email: u.email.replace(/(.{2}).*@/, '$1****@'), // mask email
      })),
      meta: { total: filtered.length, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (err) { next(err); }
});

// POST /api/users
router.post('/', async (req, res, next) => {
  try {
    const { name, email, password, role = 'user' } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'name, email and password are required' });

    await simulateDBQuery(100);

    // Simulate password hashing
    const hash = crypto.createHash('sha256').update(password).digest('hex');

    const newUser = {
      id: users.length + 1,
      name, email, role,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
      lastLogin: null,
      preferences: { theme: 'light', notifications: true, language: 'en' },
    };
    users.push(newUser);

    const { passwordHash, ...safeUser } = newUser;
    res.status(201).json({ data: safeUser, message: 'User created' });
  } catch (err) { next(err); }
});

// GET /api/users/:id/activity — simulates heavy aggregation query
router.get('/:id/activity', async (req, res, next) => {
  try {
    await simulateDBQuery(150); // Heavy aggregation
    const user = users.find(u => u.id === parseInt(req.params.id));
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Simulate activity log generation
    const activity = Array.from({ length: 50 }, (_, i) => ({
      id: i + 1,
      action: ['login', 'view_product', 'add_to_cart', 'purchase', 'logout'][i % 5],
      timestamp: new Date(Date.now() - i * 3600000).toISOString(),
      ip: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      userAgent: 'Mozilla/5.0 (compatible; Cloudways-Test)',
    }));

    res.json({ userId: user.id, userName: user.name, activity });
  } catch (err) { next(err); }
});

module.exports = router;
