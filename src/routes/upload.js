const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '5') * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/csv'];
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error('File type not allowed. Accepted: jpeg, png, webp, pdf, csv'));
  },
});

// POST /api/upload/single
router.post('/single', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const checksum = crypto.createHash('md5').update(req.file.buffer).digest('hex');
  res.json({
    message: 'File uploaded successfully',
    file: {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: `${(req.file.size / 1024).toFixed(2)} KB`,
      checksum,
    },
  });
});

// POST /api/upload/multiple
router.post('/multiple', upload.array('files', 10), (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'No files uploaded' });
  const files = req.files.map(f => ({
    name: f.originalname,
    size: `${(f.size / 1024).toFixed(2)} KB`,
    type: f.mimetype,
    checksum: crypto.createHash('md5').update(f.buffer).digest('hex'),
  }));
  res.json({ message: `${files.length} files uploaded successfully`, files });
});

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) return res.status(400).json({ error: err.message });
  next();
});

module.exports = router;
