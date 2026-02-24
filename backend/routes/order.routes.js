const express = require("express");
const router = express.Router();

const { placeOrder, getOrders, cancelOrder } = require("../controllers/order.controller");

router.post("/", placeOrder);
router.get("/my-orders", getOrders);
router.post("/cancel/:orderId", cancelOrder);

module.exports = router;
