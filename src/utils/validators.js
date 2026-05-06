// validators.js
const validateProduct = (data) => {
  const { name, price, category, stock } = data;
  if (!name || typeof name !== 'string' || name.trim().length < 2)
    return { error: new Error('name must be at least 2 characters') };
  if (!price || isNaN(price) || parseFloat(price) <= 0)
    return { error: new Error('price must be a positive number') };
  if (!category || typeof category !== 'string')
    return { error: new Error('category is required') };
  if (stock === undefined || isNaN(stock) || parseInt(stock) < 0)
    return { error: new Error('stock must be a non-negative integer') };

  return {
    value: {
      name: name.trim(),
      price: parseFloat(price),
      category: category.trim(),
      stock: parseInt(stock),
      description: data.description || '',
      rating: 0,
      sold: 0,
      reviews: 0,
    }
  };
};

module.exports = { validateProduct };
