const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const badRequest = (res, message) => res.status(400).json({ success: false, message });

const populateCart = (cart) =>
  cart.populate('items.product', 'productName category price stock');

// Build a response with line totals and cart total
const formatCart = (cart) => {
  const items = cart.items.map((i) => ({
    product: i.product,
    quantity: i.quantity,
    lineTotal: i.product ? i.product.price * i.quantity : 0
  }));
  return {
    _id: cart._id,
    userName: cart.userName,
    items,
    cartTotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
    updatedAt: cart.updatedAt
  };
};

// POST /api/cart   body: { userName, productId, quantity }
exports.addToCart = async (req, res, next) => {
  try {
    const { userName, productId, quantity = 1 } = req.body;
    if (!userName || !userName.trim()) return badRequest(res, 'userName is required');
    if (!mongoose.isValidObjectId(productId)) return badRequest(res, 'A valid productId is required');
    if (!Number.isInteger(quantity) || quantity < 1) return badRequest(res, 'quantity must be a whole number >= 1');

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    let cart = await Cart.findOne({ userName: userName.trim() });
    if (!cart) cart = new Cart({ userName: userName.trim(), items: [] });

    const existing = cart.items.find((i) => i.product.equals(productId));
    const newQty = (existing ? existing.quantity : 0) + quantity;
    if (newQty > product.stock) {
      return badRequest(res, `Only ${product.stock} unit(s) of "${product.productName}" in stock`);
    }

    if (existing) existing.quantity = newQty;
    else cart.items.push({ product: productId, quantity });

    cart.updatedAt = Date.now();
    await cart.save();
    await populateCart(cart);
    res.status(201).json({ success: true, message: 'Item added to cart', data: formatCart(cart) });
  } catch (err) {
    next(err);
  }
};

// GET /api/cart/:userName
exports.getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userName: req.params.userName });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    await populateCart(cart);
    res.status(200).json({ success: true, data: formatCart(cart) });
  } catch (err) {
    next(err);
  }
};

// PUT /api/cart/:userName/items/:productId   body: { quantity }
exports.updateCartItem = async (req, res, next) => {
  try {
    const { userName, productId } = req.params;
    const { quantity } = req.body;
    if (!Number.isInteger(quantity) || quantity < 1) return badRequest(res, 'quantity must be a whole number >= 1');

    const cart = await Cart.findOne({ userName });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    const item = cart.items.find((i) => i.product.equals(productId));
    if (!item) return res.status(404).json({ success: false, message: 'Item not found in cart' });

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product no longer exists' });
    if (quantity > product.stock) {
      return badRequest(res, `Only ${product.stock} unit(s) of "${product.productName}" in stock`);
    }

    item.quantity = quantity;
    cart.updatedAt = Date.now();
    await cart.save();
    await populateCart(cart);
    res.status(200).json({ success: true, message: 'Cart item updated', data: formatCart(cart) });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart/:userName/items/:productId
exports.removeCartItem = async (req, res, next) => {
  try {
    const { userName, productId } = req.params;
    const cart = await Cart.findOne({ userName });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    const before = cart.items.length;
    cart.items = cart.items.filter((i) => !i.product.equals(productId));
    if (cart.items.length === before) {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }

    cart.updatedAt = Date.now();
    await cart.save();
    await populateCart(cart);
    res.status(200).json({ success: true, message: 'Item removed from cart', data: formatCart(cart) });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart/:userName   (clear cart)
exports.clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOneAndDelete({ userName: req.params.userName });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });
    res.status(200).json({ success: true, message: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
};
