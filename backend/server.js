const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

/* ================= MIDDLEWARE ================= */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ================= DB ================= */
require("./db");

/* ================= ROUTES ================= */
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/user", require("./routes/user.routes"));
app.use("/api/product", require("./routes/product.routes"));
app.use("/api/order", require("./routes/order.routes"));
app.use("/api/payment", require("./routes/payment.routes"));
app.use("/api/support", require("./routes/support.routes"));


/* ================= HEALTH ================= */
app.get("/", (req, res) => {
  res.json({ status: "Backend running OK" });
});

/* ================= START ================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
