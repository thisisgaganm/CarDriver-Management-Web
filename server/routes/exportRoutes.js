const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/backup', (_req, res) => {
  res.json({ message: 'Backup export endpoint ready' });
});
router.post('/restore', (_req, res) => {
  res.json({ message: 'Restore endpoint ready' });
});

module.exports = router;
