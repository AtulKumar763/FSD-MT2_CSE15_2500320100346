const express = require('express');
const c = require('../controllers/orderController');
const router = express.Router();

router.route('/').post(c.placeOrder).get(c.getOrders);
router.get('/:id', c.getOrderById);
router.put('/:id/status', c.updateOrderStatus);

module.exports = router;
