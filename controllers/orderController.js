const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');

const badRequest = (res, message) => res.status(400).json({ success: false, message });

// POST /api/orders
// body: { userName, products: [{ productId, quantity }] }
exports.placeOrder = async (req, res, next) => {
  const reserved = []; // stock already deducted, used for rollback
  try {
    const { userName, products } = req.body;

    if (!userName || !String(userName).trim()) return badRequest(res, 'userName is required');
    if (!Array.isArray(products) || products.length === 0) {
      return badRequest(res, 'products must be a non-empty array');
    }

    // Merge duplicate product lines and validate input
    const merged = new Map();
    for (const p of products) {
      if (!p || !mongoose.isValidObjectId(p.productId)) return badRequest(res, 'Each item needs a valid productId');
      if (!Number.isInteger(p.quantity) || p.quantity < 1) {
        return badRequest(res, 'Each item needs a whole-number quantity >= 1');
      }
      const key = String(p.productId);
      merged.set(key, (merged.get(key) || 0) + p.quantity);
    }

    // 1) Verify availability (read-only pass)
    const docs = await Product.find({ _id: { $in: [...merged.keys()] } });
    const byId = new Map(docs.map((d) => [String(d._id), d]));

    for (const [id, qty] of merged) {
      const prod = byId.get(id);
      if (!prod) return res.status(404).json({ success: false, message: `Product not found: ${id}` });
      if (prod.stock < qty) {
        return badRequest(res, `Insufficient stock for "${prod.productName}". Available: ${prod.stock}, requested: ${qty}`);
      }
    }

    // 2) Atomically reduce stock (guards against concurrent orders)
    for (const [id, qty] of merged) {
      const updated = await Product.findOneAndUpdate(
        { _id: id, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );
      if (!updated) {
        // Someone else bought it in the meantime -> roll back what we reserved
        for (const r of reserved) await Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } });
        return badRequest(res, `Insufficient stock for "${byId.get(id).productName}"`);
      }
      reserved.push({ id, qty });
    }

    // 3) Build order with dynamic total
    const orderProducts = [...merged].map(([id, qty]) => {
      const prod = byId.get(id);
      return { productId: prod._id, productName: prod.productName, price: prod.price, quantity: qty };
    });
    const totalAmount = orderProducts.reduce((sum, p) => sum + p.price * p.quantity, 0);

    const order = await Order.create({
      userName: String(userName).trim(),
      products: orderProducts,
      totalAmount
      // orderStatus defaults to "Placed"
    });

    res.status(201).json({ success: true, message: 'Order placed successfully', data: order });
  } catch (err) {
    // roll back any stock reserved before the failure
    for (const r of reserved) {
      await Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } }).catch(() => {});
    }
    next(err);
  }
};

// GET /api/orders  (optional: ?userName=&status=)
exports.getOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.userName) filter.userName = req.query.userName;
    if (req.query.status) filter.orderStatus = req.query.status;
    const orders = await Order.find(filter).sort({ orderDate: -1 });
    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id
exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// PUT /api/orders/:id/status   body: { orderStatus: "Shipped" | "Delivered" }
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus } = req.body;
    const allowed = ['Shipped', 'Delivered'];
    if (!allowed.includes(orderStatus)) {
      return badRequest(res, `orderStatus must be one of: ${allowed.join(', ')}`);
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const flow = ['Placed', 'Shipped', 'Delivered'];
    if (flow.indexOf(orderStatus) <= flow.indexOf(order.orderStatus)) {
      return badRequest(res, `Cannot change status from ${order.orderStatus} to ${orderStatus}`);
    }

    order.orderStatus = orderStatus;
    await order.save();
    res.status(200).json({ success: true, message: 'Order status updated', data: order });
  } catch (err) {
    next(err);
  }
};
