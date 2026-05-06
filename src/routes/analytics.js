const express = require('express');
const router = express.Router();
const { simulateDBQuery, simulateCPUWork, generateLargeDataset } = require('../services/simulator');

// GET /api/analytics/stats — aggregation across large dataset
router.get('/stats', async (req, res, next) => {
  try {
    await simulateDBQuery(200); // Heavy aggregation query
    const data = generateLargeDataset(1000);

    // Simulate real aggregation
    const stats = {
      totalProducts: data.length,
      totalRevenue: data.reduce((sum, p) => sum + p.price * p.sold, 0).toFixed(2),
      avgPrice: (data.reduce((sum, p) => sum + p.price, 0) / data.length).toFixed(2),
      avgRating: (data.reduce((sum, p) => sum + p.rating, 0) / data.length).toFixed(2),
      totalStock: data.reduce((sum, p) => sum + p.stock, 0),
      byCategory: data.reduce((acc, p) => {
        acc[p.category] = acc[p.category] || { count: 0, revenue: 0 };
        acc[p.category].count++;
        acc[p.category].revenue += p.price * p.sold;
        return acc;
      }, {}),
      topSellers: [...data]
        .sort((a, b) => b.sold - a.sold)
        .slice(0, 10)
        .map(p => ({ id: p.id, name: p.name, sold: p.sold, revenue: (p.price * p.sold).toFixed(2) })),
      lowStock: data.filter(p => p.stock < 10).length,
      outOfStock: data.filter(p => p.stock === 0).length,
    };

    res.json({ data: stats, generatedAt: new Date().toISOString() });
  } catch (err) { next(err); }
});

// GET /api/analytics/heavy — intentionally CPU-heavy for stress testing
router.get('/heavy', async (req, res, next) => {
  try {
    const iterations = parseInt(req.query.iterations || '1000000');
    const start = Date.now();

    // CPU intensive — prime number calculation
    simulateCPUWork(parseInt(req.query.ms || '500'));

    // Memory intensive — large array operations
    const largeArray = Array.from({ length: 10000 }, (_, i) => ({
      index: i,
      value: Math.random() * 1000,
      squared: Math.pow(Math.random() * 100, 2),
      label: `item-${i}-${Math.random().toString(36).substring(7)}`,
    }));

    const processed = largeArray
      .filter(item => item.value > 500)
      .map(item => ({ ...item, processed: true }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 100);

    await simulateDBQuery(300); // Heavy DB query

    res.json({
      message: 'Heavy operation completed',
      duration: `${Date.now() - start}ms`,
      iterations,
      resultCount: processed.length,
      memoryUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
    });
  } catch (err) { next(err); }
});

// GET /api/analytics/concurrent — test concurrent operations
router.get('/concurrent', async (req, res, next) => {
  try {
    const start = Date.now();

    // Simulate multiple concurrent DB queries
    const results = await Promise.all([
      simulateDBQuery(100).then(() => ({ query: 'users_count', result: 200 })),
      simulateDBQuery(150).then(() => ({ query: 'products_count', result: 500 })),
      simulateDBQuery(80).then(() => ({ query: 'orders_today', result: 47 })),
      simulateDBQuery(200).then(() => ({ query: 'revenue_month', result: 128450.75 })),
      simulateDBQuery(120).then(() => ({ query: 'active_sessions', result: 23 })),
    ]);

    res.json({
      data: results,
      duration: `${Date.now() - start}ms`,
      note: 'All 5 queries ran concurrently',
    });
  } catch (err) { next(err); }
});

// GET /api/analytics/memory — memory stress test
router.get('/memory', async (req, res, next) => {
  try {
    const sizeMB = parseInt(req.query.mb || '50');
    const start = Date.now();

    // Allocate memory temporarily
    const chunks = [];
    for (let i = 0; i < sizeMB; i++) {
      chunks.push(Buffer.alloc(1024 * 1024)); // 1MB chunks
    }

    const memAfter = process.memoryUsage();

    // Free memory
    chunks.length = 0;

    res.json({
      message: `Allocated and freed ${sizeMB}MB`,
      duration: `${Date.now() - start}ms`,
      currentMemory: `${Math.round(memAfter.heapUsed / 1024 / 1024)}MB`,
    });
  } catch (err) { next(err); }
});

module.exports = router;
