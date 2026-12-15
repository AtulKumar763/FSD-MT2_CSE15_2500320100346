const express = require('express');
const c = require('../controllers/productController');
const router = express.Router();

router.route('/').post(c.createProduct).get(c.getProducts);
router.route('/:id').get(c.getProductById).put(c.updateProduct).delete(c.deleteProduct);

module.exports = router;
