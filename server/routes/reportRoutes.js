const express = require('express');
const router = express.Router();
const { generateMonthlySettlement, getDrivers, generateMonthlyPdf } = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/monthly-settlement', generateMonthlySettlement);
router.get('/monthly-pdf', generateMonthlyPdf);
router.get('/drivers', getDrivers);

module.exports = router;
