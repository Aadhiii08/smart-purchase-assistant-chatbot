const express = require("express");
const router = express.Router();

const {
  getTopLaptops,
  getProductDetails
} = require("../controllers/product.controller");

router.get("/top-laptops", getTopLaptops);
router.get("/:id/details", getProductDetails);

module.exports = router;
