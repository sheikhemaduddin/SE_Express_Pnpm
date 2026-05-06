const CATEGORIES = ['Electronics', 'Clothing', 'Books', 'Food', 'Sports', 'Home', 'Beauty', 'Toys', 'Automotive', 'Garden'];
const ADJECTIVES = ['Premium', 'Classic', 'Modern', 'Vintage', 'Professional', 'Deluxe', 'Essential', 'Advanced', 'Ultra', 'Smart'];
const NOUNS = ['Widget', 'Gadget', 'Device', 'Tool', 'Product', 'Item', 'Component', 'Module', 'Unit', 'System'];

/**
 * Generates a large dataset of fake products
 */
const generateLargeDataset = (count = 500) => {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `${ADJECTIVES[i % ADJECTIVES.length]} ${NOUNS[i % NOUNS.length]} ${i + 1}`,
    description: `This is a detailed description for product ${i + 1}. It contains multiple sentences to simulate real-world data volume. The product has various features and specifications that make it unique.`,
    price: parseFloat((Math.random() * 500 + 10).toFixed(2)),
    category: CATEGORIES[i % CATEGORIES.length],
    stock: Math.floor(Math.random() * 1000),
    sold: Math.floor(Math.random() * 5000),
    rating: parseFloat((Math.random() * 2 + 3).toFixed(1)),
    reviews: Math.floor(Math.random() * 500),
    sku: `SKU-${String(i + 1).padStart(6, '0')}`,
    tags: [CATEGORIES[i % CATEGORIES.length].toLowerCase(), `tag-${i % 10}`, 'featured'],
    images: [`/images/product-${i + 1}-1.jpg`, `/images/product-${i + 1}-2.jpg`],
    weight: parseFloat((Math.random() * 5 + 0.1).toFixed(2)),
    dimensions: {
      length: Math.floor(Math.random() * 50 + 5),
      width: Math.floor(Math.random() * 30 + 3),
      height: Math.floor(Math.random() * 20 + 2),
    },
    createdAt: new Date(Date.now() - Math.random() * 365 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - Math.random() * 30 * 24 * 3600000).toISOString(),
  }));
};

/**
 * Simulates an async database query with realistic latency
 */
const simulateDBQuery = (ms = 50) => {
  return new Promise(resolve => setTimeout(resolve, ms + Math.random() * 20));
};

/**
 * Simulates CPU-intensive work (synchronous blocking)
 */
const simulateCPUWork = (ms = 100) => {
  const end = Date.now() + ms;
  let result = 0;
  while (Date.now() < end) {
    result += Math.sqrt(Math.random() * 1000);
  }
  return result;
};

module.exports = { generateLargeDataset, simulateDBQuery, simulateCPUWork };
