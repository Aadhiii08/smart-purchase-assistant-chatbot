const router = require("express").Router();
const db = require("../db");

const otpStore = {};

router.post("/check", (req, res) => {
  db.query(
    "SELECT * FROM customers WHERE phone = ?",
    [req.body.phone],
    (err, rows) => {
      if (rows.length) return res.json({ exists: true, user: rows[0] });
      res.json({ exists: false });
    }
  );
});

router.post("/send-otp", (req, res) => {
  const otp = "123456";
  otpStore[req.body.phone] = otp;
  console.log("OTP:", otp);
  res.json({ success: true });
});

router.post("/verify-otp", (req, res) => {
  res.json({ success: otpStore[req.body.phone] === req.body.otp });
});

module.exports = router;
