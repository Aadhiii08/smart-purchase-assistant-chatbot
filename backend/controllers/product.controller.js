const { exec } = require("child_process");
const path = require("path");
const db = require("../db");

/* =====================================================
   HELPER: Run Python Scraper
   ===================================================== */
/* =====================================================
   HELPER: Run Python Scraper
   ===================================================== */
const runScraper = (query = 'laptop') => {
  return new Promise((resolve, reject) => {
    console.log(`🔄 Starting Amazon Scraper (Node.js) for '${query}'...`);
    const scriptPath = path.join(__dirname, "..", "scrape_amazon_search.js");

    // Command to run node script with query
    exec(`node "${scriptPath}" "${query}"`, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Scraper Error: ${error.message}`);
        return reject(error);
      }
      if (stderr) {
        console.error(`⚠️ Scraper Stderr: ${stderr}`);
      }
      console.log(`✅ Scraper Output: ${stdout}`);
      resolve(stdout);
    });
  });
};

/* =====================================================
   GET /api/product/top-laptops
   Query: ?refresh=true & q=search_term
   ===================================================== */
const getTopLaptops = async (req, res) => {
  console.log("🔥 GET /api/product/top-laptops HIT");

  const forceRefresh = req.query.refresh === "true";
  const query = req.query.q || "laptop"; // Default to laptop

  // check counts first
  const checkCount = () => {
    return new Promise((resolve) => {
      // If specific query, checking count is tricky, simpler to just always scrape if forced or maybe check if we have recent matches?
      // For now, let's trust the logic: if forceRefresh OR (count=0 and no query), scrape. 
      // Actually, if user asks for "Gaming", we SHOULD scrape if we haven't recently? 
      // Let's simplified: Always scraper if forceRefresh is true OR if we find 0 results for this query.
      let sql = "SELECT COUNT(*) as count FROM products WHERE is_active=1";
      let params = [];

      if (query !== 'laptop') {
        // Use matching logic similar to main query (first word) to ensure we find existing data
        const key = query.split(' ')[0];
        sql += " AND (name LIKE ? OR description LIKE ?)";
        params = [`%${key}%`, `%${key}%`];
      }

      db.query(sql, params, (err, rows) => {
        if (err) return resolve(0);
        resolve(rows[0].count);
      });
    });
  };

  try {
    const count = await checkCount();

    // PERFORMANCE FIX: Only scrape if we have ZERO results or forced. 
    // If we have even 1 result for "HP Gaming", show it immediately. User wants speed.
    // We can trigger a background scrape if needed, but for now:
    // IF results < 3 (very low) OR forceRefresh -> Scrape (blocking)
    // ELSE -> Return DB results (fast)

    if (count < 1 || forceRefresh) {
      console.log(`⚠️ No data found for '${query}' (Count: ${count}). Triggering scrape...`);
      await runScraper(query);
    } else {
      console.log(`⚡ Data exists for '${query}' (Count: ${count}). Serving from DB immediately.`);
    }

    let sql = `
      SELECT
        p.id,
        p.name,
        p.brand,
        p.image_url,
        MIN(v.offer_price) AS best_price,
        p.rating,
        m.rating_count,
        m.bought_last_month
      FROM products p
      JOIN product_variants v ON p.id = v.product_id
      LEFT JOIN product_metrics m ON p.id = m.product_id
      WHERE p.is_active = 1 AND v.offer_price > 10000 
    `;

    const params = [];
    if (query !== 'laptop') {
      // Split query words for better matching? key: 'gaming laptop' -> 'gaming'
      // For simplicity, just use the full string or key part
      const key = query.split(' ')[0]; // 'Gaming' from 'Gaming Laptop'
      sql += ` AND (p.name LIKE ? OR p.description LIKE ?)`;
      params.push(`%${key}%`, `%${key}%`);
    }

    sql += `
      GROUP BY p.id
      ORDER BY m.rating_count DESC, p.rating DESC
      LIMIT 10
    `;

    db.query(sql, params, (err, rows) => {
      if (err) {
        console.error("❌ getTopLaptops error:", err);
        return res.status(500).json({ error: "Failed to fetch laptops" });
      }

      console.log(`✅ Laptops returned for '${query}':`, rows.length);
      res.json(rows);
    });

  } catch (error) {
    console.error("Scrape/Db Error:", error);
    res.status(500).json({ error: "Internal Server Error during scraping" });
  }
};

/* =====================================================
   GET /api/product/:id/details
   ===================================================== */
const getProductDetails = (req, res) => {
  const productId = req.params.id;

  const sql = `
    SELECT
      p.id,
      p.name,
      p.brand,
      p.rating,
      p.image_url,

      d.model_name,
      d.screen_size,
      d.cpu_model,
      d.ram_size,
      d.storage,
      d.operating_system,
      d.graphics_card,
      d.special_feature,
      d.about_item,

      v.id AS variant_id,
      v.color AS variant_name,
      v.mrp,
      v.offer_price,
      v.emi_start,
      v.stock,

      m.rating_count,
      m.bought_last_month
    FROM products p
    LEFT JOIN product_details d ON p.id = d.product_id
    JOIN product_variants v ON p.id = v.product_id
    LEFT JOIN product_metrics m ON p.id = m.product_id
    WHERE p.id = ?
    ORDER BY v.offer_price ASC
  `;

  db.query(sql, [productId], (err, rows) => {
    if (err) {
      console.error("❌ getProductDetails error:", err);
      return res.status(500).json({ error: "Failed to fetch product details" });
    }

    if (!rows.length) {
      return res.status(404).json({ error: "Product not found" });
    }

    const product = {
      id: rows[0].id,
      name: rows[0].name,
      brand: rows[0].brand,
      rating: rows[0].rating,
      image_url: rows[0].image_url,
      rating_count: rows[0].rating_count,
      bought_last_month: rows[0].bought_last_month,

      specs: {
        model_name: rows[0].model_name,
        screen_size: rows[0].screen_size,
        cpu_model: rows[0].cpu_model,
        ram_size: rows[0].ram_size,
        storage: rows[0].storage,
        operating_system: rows[0].operating_system,
        graphics_card: rows[0].graphics_card,
        special_feature: rows[0].special_feature,
        about_item: rows[0].about_item
      },

      variants: rows.map(r => ({
        variant_id: r.variant_id,
        variant_name: r.variant_name,
        mrp: r.mrp,
        offer_price: r.offer_price,
        emi_start: r.emi_start,
        stock: r.stock
      }))
    };

    res.json(product);
  });
};

module.exports = {
  getTopLaptops,
  getProductDetails
};
