<<<<<<< HEAD
# E-Commerce Management System (Node.js + Express + MongoDB)

Course: FSD-MT2 | Section: CSE15 | Roll No: 2500320100346

## Setup
1. Install Node.js (v18+) and MongoDB (local or Atlas).
2. `npm install`
3. Edit `.env` (copy of `.env.example`): set `MONGO_URI` and `PORT`.
4. `npm start` (or `npm run dev`). Server runs at http://localhost:5000

## Structure
```
config/       db.js                 MongoDB connection
models/       Product, Cart, Order  Mongoose schemas + validation
controllers/  product, cart, order  Business logic
routes/       product, cart, order  Express routers
middleware/   errorHandler.js       404 + central error handling
postman/      Postman collection    Import to test all endpoints
server.js                           App entry point
```

## Endpoints
### Products
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/products | Add product |
| GET | /api/products | All products (`?category=`, `?search=`) |
| GET | /api/products/:id | Product by ID |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Delete product |

Rules: productName and category required; price > 0; stock >= 0.

### Cart (assumed design, as the cart spec was not visible)
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/cart | Add item `{userName, productId, quantity}` |
| GET | /api/cart/:userName | View cart with totals |
| PUT | /api/cart/:userName/items/:productId | Update quantity `{quantity}` |
| DELETE | /api/cart/:userName/items/:productId | Remove one item |
| DELETE | /api/cart/:userName | Clear cart |

### Orders
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/orders | Place order `{userName, products:[{productId, quantity}]}` |
| GET | /api/orders | All orders (`?userName=`, `?status=`) |
| GET | /api/orders/:id | Order by ID |
| PUT | /api/orders/:id/status | `{orderStatus: "Shipped" \| "Delivered"}` |

Rules: availability checked; total calculated from price x quantity; stock reduced
atomically (rolled back on failure); default status `Placed`; status moves forward only
(Placed -> Shipped -> Delivered).

## Status codes
200 OK, 201 Created, 400 Bad Request (validation / insufficient stock / bad ID),
404 Not Found, 500 Internal Server Error.

## Testing with Postman
Import `postman/EcommerceAPI.postman_collection.json`, create a product first, then paste
its `_id` into the collection variable `productId` (and the order `_id` into `orderId`).
=======
# FSD-MT2_CSE15_2500320100346
>>>>>>> daffd8c7b616cb9f5844b0365e8a7d557b8da261
