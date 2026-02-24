exports.handleMessage = (req, res) => {
  const { message } = req.body;

  if (message.toLowerCase().includes("laptop")) {
    return res.json({
      reply: 'Analyzing top brands and current market prices for "laptop"...',
      step: "ANALYZE"
    });
  }

  res.json({
    reply: "Please select an option below.",
    step: "IDLE"
  });
};
