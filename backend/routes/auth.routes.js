// backend/routes/auth.routes.js
const router = require("express").Router();
const db = require("../db");

/* ================= SIGNUP ================= */
router.post("/signup", (req, res) => {
  const { name, phone, address, pincode } = req.body;

  if (!name || !phone || !address || !pincode) {
    return res.status(400).json({ error: "Missing fields" });
  }

  db.query(
    "SELECT id FROM customers WHERE phone = ?",
    [phone],
    (err, rows) => {
      if (err) {
        console.error("Signup check error:", err);
        return res.status(500).json({ error: "DB error" });
      }

      // 🚫 Phone already registered
      if (rows.length > 0) {
        return res.status(409).json({
          message: "Phone already registered. Please login."
        });
      }

      // ✅ New signup
      db.query(
        "INSERT INTO customers (name, phone, address, pincode) VALUES (?, ?, ?, ?)",
        [name, phone, address, pincode],
        (err2, result) => {
          if (err2) {
            console.error("Signup insert error:", err2);
            return res.status(500).json({ error: "Signup failed" });
          }

          res.json({
            user: {
              id: result.insertId,
              name,
              phone,
              address,
              pincode
            }
          });
        }
      );
    }
  );
});

/* ================= LOGIN ================= */
router.post("/login", (req, res) => {
  const { phone, password } = req.body;

  db.query(
    "SELECT id, name, phone, address, pincode FROM customers WHERE phone = ?",
    [phone],
    (err, rows) => {
      if (err) {
        console.error("Login error:", err);
        return res.status(500).json({ error: "DB error" });
      }

      if (rows.length === 0) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // 🔐 (Password check skipped – keeping your existing logic)
      res.json({ user: rows[0] });
    }
  );
});

module.exports = router;
