const express = require("express");
const router = express.Router();

const { raiseTicket, getTickets } = require("../controllers/support.controller");

router.post("/raise", raiseTicket);
router.get("/my-tickets", getTickets);

module.exports = router;
