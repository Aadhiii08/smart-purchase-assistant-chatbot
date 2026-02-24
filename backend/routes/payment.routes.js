const express = require("express");
const router = express.Router();
const db = require("../db");
const crypto = require("crypto");
const paymentController = require("../controllers/payment.controller");
const razorpayController = require("../controllers/razorpay.controller");

/* ================= RAZORPAY ================= */
router.post("/razorpay-order", razorpayController.createRazorpayOrder);

/* ================= PUBLIC KEY ================= */
router.get("/razorpay-key", (req, res) => {
  res.json({ key: process.env.RAZORPAY_KEY_ID });
});

/* ================= SIMULATE BANK SUCCESS ================= */
router.post("/simulate-success", paymentController.simulatePayment);

/* ================= CREATE PAYMENT SESSION ================= */
router.post("/create", (req, res) => {
  const { user_id, amount } = req.body;

  if (!user_id || !amount) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const token = crypto.randomUUID();

  db.query(
    "INSERT INTO payment_sessions (user_id, amount, token) VALUES (?, ?, ?)",
    [user_id, amount, token],
    err => {
      if (err) return res.status(500).json({ error: "Payment init failed" });
      res.json({ token });
    }
  );
});

/* ================= CONFIRM PAYMENT ================= */
router.post("/confirm", (req, res) => {
  const { token } = req.body;

  db.query(
    "UPDATE payment_sessions SET status='PAID' WHERE token=? AND status='PENDING'",
    [token],
    (err, result) => {
      if (err || result.affectedRows === 0) {
        return res.json({ success: false });
      }
      res.json({ success: true });
    }
  );
});

module.exports = router;
