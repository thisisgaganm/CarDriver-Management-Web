const express = require('express');
const router = express.Router();
const { seedDemo, seedLite } = require('../controllers/devController');
const authMiddleware = require('../middleware/authMiddleware');

// allow seeding in development (no auth)
router.post('/seed', seedDemo);
router.post('/seed-lite', seedLite);

module.exports = router;
