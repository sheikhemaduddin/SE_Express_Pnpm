const express = require('express');
const router = express.Router();
const { generateLargeDataset, simulateDBQuery, simulateCPUWork } = require('../services/simulator');
const { validateProduct } = require('../utils/validators');

// In-memory store simulating a real DB
let products = generateLargeDataset(500);

// GET /api/products — paginated list with filtering and sorting
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = 'id',
      order = 'asc',
      category,
      minPrice,
      maxPrice,
      search,
    } = req.query;

    await simulateDBQuery(50); // Simulate 50ms DB query

    let filtered = [...products];

    // Filter by category
    if (category) {
      filtered = filtered.filter(p => p.category === category);
    }

    // Filter by price range
    if (minPrice) filtered = filtered.filter(p => p.price >= parseFloat(minPrice));
    if (maxPrice) filtered = filtered.filter(p => p.price <= parseFloat(maxPrice));

    // Search by name
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }

    // Sort
    filtered.sort((a, b) => {
      if (order === 'desc') return b[sort] > a[sort] ? 1 : -1;
      return a[sort] > b[sort] ? 1 : -1;
    });

    // Paginate
    const start = (parseInt(page) - 1) * parseInt(limit);
    const paginated = filtered.slice(start, start + parseInt(limit));

    res.json({
      data: paginated,
      meta: {
        total: filtered.length,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(filtered.length / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id — single product with related items
router.get('/:id', async (req, res, next) => {
  try {
    await simulateDBQuery(30);
    const product = products.find(p => p.id === parseInt(req.params.id));
    if (!product) return res.status(404).json({ error: 'Product not found' });

    // Simulate fetching related products
    const related = products
      .filter(p => p.category === product.category && p.id !== product.id)
      .slice(0, 5);

    res.json({ data: product, related });
  } catch (err) {
    next(err);
  }
});

// POST /api/products — create with validation
router.post('/', async (req, res, next) => {
  try {
    const { error, value } = validateProduct(req.body);
    if (error) return res.status(400).json({ error: error.message });

    await simulateDBQuery(80); // Write is slower

    const newProduct = {
      id: products.length + 1,
      ...value,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    products.push(newProduct);

    res.status(201).json({ data: newProduct, message: 'Product created' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/products/:id — update
router.put('/:id', async (req, res, next) => {
  try {
    await simulateDBQuery(60);
    const idx = products.findIndex(p => p.id === parseInt(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });

    products[idx] = {
      ...products[idx],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };

    res.json({ data: products[idx], message: 'Product updated' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/products/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await simulateDBQuery(40);
    const idx = products.findIndex(p => p.id === parseInt(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });

    products.splice(idx, 1);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/bulk/export — heavy CPU operation
router.get('/bulk/export', async (req, res, next) => {
  try {
    simulateCPUWork(200); // 200ms CPU intensive work
    await simulateDBQuery(100);

    // Simulate CSV generation from large dataset
    const csv = [
      'id,name,price,category,stock,rating',
      ...products.map(p =>
        `${p.id},"${p.name}",${p.price},${p.category},${p.stock},${p.rating}`
      ),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=products.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
