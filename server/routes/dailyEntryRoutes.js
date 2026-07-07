const express = require('express');
const router = express.Router();
const { list, create, getSummary, getRecent } = require('../controllers/dailyEntryController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', list);
router.post('/', create);
router.get('/summary', getSummary);
router.get('/recent', getRecent);

module.exports = router;
