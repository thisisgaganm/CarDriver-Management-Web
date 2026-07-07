const express = require('express');
const router = express.Router();
const { list, create, update, remove } = require('../controllers/accountHolderController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
