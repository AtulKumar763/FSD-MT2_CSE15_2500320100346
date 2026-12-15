const express = require('express');
const c = require('../controllers/cartController');
const router = express.Router();

router.post('/', c.addToCart);
router.get('/:userName', c.getCart);
router.delete('/:userName', c.clearCart);
router.put('/:userName/items/:productId', c.updateCartItem);
router.delete('/:userName/items/:productId', c.removeCartItem);

module.exports = router;
