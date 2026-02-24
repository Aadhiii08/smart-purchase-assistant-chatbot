const chat = document.getElementById("chat");
const input = document.getElementById("userInput");

/* ================= NAVIGATION ================= */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const target = document.getElementById(id);
  if (target) target.classList.add("active");
}

// Splash to Initial transition
setTimeout(() => showScreen("initialScreen"), 2500);

function startWithMode(mode) {
  showScreen("chatScreen");
  state.intent = "SHOP"; // Default intent
  userMessage(mode === "EXISTING" ? "Existing User 🔐" : "New User 📝");
  if (mode === "EXISTING") {
    existingUser();
  } else {
    newUser();
  }
}


function goToWelcome() {
  showScreen("welcomeScreen");
}

function goToInitial() {
  showScreen("initialScreen");
}

/* ================= NEW FLOWS ================= */
function startReturnFlow() {
  showScreen("chatScreen");
  state.intent = "RETURN";
  if (state.userId) {
    userMessage("I want to return an item ↩️");
    botMessage("To return an item, please select it from your orders below.");
    loadOrders();
  } else {
    // Not logged in
    userMessage("Return & Refund ↩️");
    botMessage(" To process a return, we need to find your order first.", [
      { label: "Login / Register 🔐", action: existingUser },
      { label: "Read Policy 📄", action: () => botMessage("<b>Return Policy:</b><br>Items can be returned within 7 days of delivery if damaged or incorrect.", [{ label: "🏠 Home", action: goToInitial }]) },
      { label: "🏠 Home", action: goToInitial }
    ]);
  }
}

function startServicesFlow() {
  showScreen("chatScreen");
  state.intent = "SERVICES";
  userMessage("Services & Warranty 🛠️");
  botMessage("How can we assist you with your device today? 🛠️", [
    { label: "Register Product Warranty 🆕", action: addProductWarrantyFlow },
    { label: "Claim Warranty 📜", action: claimWarrantyFlow },
    { label: "Request Repair 🔧", action: () => botMessage("We offer doorstep repair for select pincodes. Please login to check availability.", [{ label: "Login 🔐", action: existingUser }, { label: "🏠 Home", action: goToInitial }]) },
    { label: "Service Centers 📍", action: () => botMessage("<b>Authorized Service Centers:</b><br>• Chennai (T. Nagar)<br>• Bangalore (Indiranagar)<br>• Mumbai (Bandra)", [{ label: "🏠 Home", action: goToInitial }]) },
    { label: "🏠 Home", action: goToInitial }
  ]);
}

function addProductWarrantyFlow() {
  botMessage("Please enter the <b>Product Name</b> or <b>Model Number</b> you want to register 📝");
  state.step = "WARRANTY_PRODUCT_NAME";
}

function claimWarrantyFlow() {
  botMessage("To claim warranty, we need to verify your purchase. Please enter your <b>Invoice Number</b> or <b>Order ID</b> 🧾");
  state.step = "WARRANTY_CLAIM_ID";
}

function startSupportFlow() {
  showScreen("chatScreen");
  userMessage("Help & Support 🎧");
  showSupportOptions();
}


/* ================= HELPERS (WARRANTY) ================= */
function addProductWarrantyFlow() {
  botMessage("Please enter the <b>Product Name</b> or <b>Model Number</b> you want to register 📝");
  state.step = "WARRANTY_PRODUCT_NAME";
}

function claimWarrantyFlow() {
  botMessage("To claim warranty, we need to verify your purchase. Please enter your <b>Invoice Number</b> or <b>Order ID</b> 🧾");
  state.step = "WARRANTY_CLAIM_ID";
}


/* ================= STATE ================= */
let state = {
  step: "USER_TYPE",
  intent: "SHOP", // SHOP, RETURN, SERVICES
  busy: false,

  userId: null,
  customer: {
    name: "",
    phone: "",
    address: "",
    pincode: ""
  },

  products: [],
  selectedProduct: null,
  selectedVariant: null,
  quantity: 1,
  cart: [],
  compareList: [],
  lastOrder: null,
  paymentRef: null
};

/* ================= VALIDATION ================= */
const isValidPhone = p => /^[6-9]\d{9}$/.test(p);
const isValidName = n => /^[A-Za-z\s]{2,50}$/.test(n);
const isValidAddress = a => a.length >= 5;
const isValidPincode = p => /^\d{6}$/.test(p);

/* ================= TYPING ================= */
let typingEl = null;
function showTyping() {
  if (typingEl) return;
  typingEl = document.createElement("div");
  typingEl.className = "message-row bot";
  typingEl.innerHTML = `
    <div class="message-content">
      <div class="typing">
        Assistant is thinking
        <span class="dots"><span>.</span><span>.</span><span>.</span></span>
      </div>
    </div>`;
  chat.appendChild(typingEl);
  chat.scrollTop = chat.scrollHeight;
}
function hideTyping() {
  if (typingEl) typingEl.remove();
  typingEl = null;
}


/* ================= UI HELPERS ================= */
function userMessage(text) {
  const row = document.createElement("div");
  row.className = "message-row user";
  row.innerHTML = `<div class="message-content">${text}</div>`;
  chat.appendChild(row);
  chat.scrollTop = chat.scrollHeight;
}

function botMessage(html, buttons = []) {
  showTyping();
  setTimeout(() => {
    hideTyping();
    const row = document.createElement("div");
    row.className = "message-row bot";

    const content = document.createElement("div");
    content.className = "message-content";
    content.innerHTML = html;

    if (buttons.length) {
      const box = document.createElement("div");
      box.className = "buttons-group";
      buttons.forEach(b => {
        const btn = document.createElement("button");
        btn.innerText = b.label;
        btn.onclick = () => {
          userMessage(b.label); // Show user feedback
          b.action();
        };
        box.appendChild(btn);
      });
      content.appendChild(box);
    }

    row.appendChild(content);
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
  }, 600);
}


/* ================= START ================= */
// Initial state handled by startWithMode


function existingUser() {
  state.step = "EXISTING_PHONE";
  botMessage("Enter registered phone number 📱");
}

function newUser(phone = null) {
  state.customer = {};
  if (phone) state.customer.phone = phone;
  state.step = "NEW_NAME";
  botMessage("Enter your full name 📝");
}

/* ================= INPUT FSM ================= */
input.addEventListener("keydown", async e => {
  if (e.key !== "Enter" || state.busy) return;
  const text = input.value.trim();
  if (!text) return;

  userMessage(text);
  input.value = "";

  /* EXISTING USER */
  if (state.step === "EXISTING_PHONE") {
    if (!isValidPhone(text)) return botMessage("❌ Invalid phone");

    const res = await fetch("http://localhost:3000/api/user/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: text })
    });
    const data = await res.json();

    if (!data.exists) {
      return botMessage("❌ Number not registered", [
        { label: "New User 📝", action: () => newUser(text) }
      ]);
    }

    state.customer = { ...data.user, phone: text };
    state.userId = data.user.id;
    state.step = "ASK_PRODUCT";

    let msg = `👋 Welcome <b>${data.user.name}</b><br>
       🆔 Customer ID: <b>${state.userId}</b><br>
       📞 ${text}<br>
       🏠 ${data.user.address}<br>
       📍 ${data.user.pincode}<br><br>`;

    // REDIRECT BASED ON INTENT
    if (state.intent === "RETURN") {
      msg += `Loading your orders for return...`;
      botMessage(msg);
      loadOrders(); // Direct to orders
    } else if (state.intent === "SERVICES") {
      msg += `Resuming services menu...`;
      botMessage(msg);
      startServicesFlow(); // Direct to services menu (re-show options)
    } else {
      msg += `I am your Smart Purchase Assistant. What product would you like to buy today?`;
      botMessage(msg);
    }

    return;

  }

  /* ================= WARRANTY FLOWS ================= */
  if (state.step === "WARRANTY_PRODUCT_NAME") {
    state.warrantyProduct = text;
    state.step = "WARRANTY_DATE";
    return botMessage("Got it. Please enter the <b>Purchase Date</b> (DD-MM-YYYY) 📅");
  }

  if (state.step === "WARRANTY_DATE") {
    return botMessage(`✅ <b>Warranty Registered!</b><br>Product: ${state.warrantyProduct}<br>Date: ${text}<br><br>You will receive a confirmation email shortly.`, [
      { label: "Back to Services 🛠️", action: startServicesFlow },
      { label: "🏠 Home", action: goToInitial }
    ]);
  }

  if (state.step === "WARRANTY_CLAIM_ID") {
    return botMessage(`🔍 We found your invoice <b>#${text}</b>.<br>Please select the issue you are facing:`, [
      { label: "Screen Issue 📱", action: () => botMessage("Ticket Raised for Screen Issue. Agent will contact you.", [{ label: "Home", action: goToInitial }]) },
      { label: "Battery Issue 🔋", action: () => botMessage("Ticket Raised for Battery Issue. Agent will contact you.", [{ label: "Home", action: goToInitial }]) },
      { label: "Other ❓", action: () => botMessage("Please visit the nearest center for detailed diagnosis.", [{ label: "Find Centers 📍", action: () => startServicesFlow() }]) }
    ]);
  }

  /* NEW USER */
  if (state.step === "NEW_NAME") {
    if (!isValidName(text)) return botMessage("❌ Invalid name");
    state.customer.name = text;

    // If phone was already provided (passed from checks), skip asking again
    if (state.customer.phone) {
      // Send OTP directly
      await fetch("http://localhost:3000/api/user/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: state.customer.phone })
      });
      state.step = "VERIFY_OTP";
      return botMessage(`🔐 OTP sent to ${state.customer.phone} (demo). Enter OTP`);
    }

    state.step = "NEW_PHONE";
    return botMessage("Enter phone number 📱");
  }

  if (state.step === "NEW_PHONE") {
    if (!isValidPhone(text)) return botMessage("❌ Invalid phone");

    const check = await fetch("http://localhost:3000/api/user/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: text })
    });
    const exists = await check.json();

    if (exists.exists) {
      return botMessage("📌 Number already registered", [
        { label: "Login 🔐", action: existingUser }
      ]);
    }

    state.customer.phone = text;
    await fetch("http://localhost:3000/api/user/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: text })
    });

    state.step = "VERIFY_OTP";
    return botMessage("🔐 OTP sent (demo). Enter OTP");
  }

  if (state.step === "VERIFY_OTP") {
    const res = await fetch("http://localhost:3000/api/user/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: state.customer.phone, otp: text })
    });
    const data = await res.json();

    if (!data.success) return botMessage("❌ Invalid OTP");

    state.step = "NEW_ADDRESS";
    return botMessage("Enter address 🏠");
  }

  if (state.step === "NEW_ADDRESS") {
    if (!isValidAddress(text)) return botMessage("❌ Invalid address");
    state.customer.address = text;
    state.step = "NEW_PINCODE";
    return botMessage("Enter pincode 📍");
  }

  if (state.step === "NEW_PINCODE") {
    if (!isValidPincode(text)) return botMessage("❌ Invalid pincode");
    state.customer.pincode = text;

    const res = await fetch("http://localhost:3000/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state.customer)
    });
    const { user } = await res.json();

    state.customer = user;
    state.userId = user.id;
    state.step = "ASK_PRODUCT";

    let msg = `👋 Welcome <b>${user.name}</b><br>
       🆔 Customer ID: <b>${state.userId}</b><br>
       🏠 ${user.address}<br>
       📍 ${user.pincode}<br><br>`;

    // REDIRECT BASED ON INTENT
    if (state.intent === "RETURN") {
      msg += `Loading your orders for return...`;
      botMessage(msg);
      loadOrders();
    } else if (state.intent === "SERVICES") {
      msg += `Resuming services menu...`;
      botMessage(msg);
      startServicesFlow();
    } else {
      msg += `I am your Smart Purchase Assistant. What product would you like to buy today?`;
      botMessage(msg);
    }

    return;

  }

  /* ASK PRODUCT */
  if (state.step === "ASK_PRODUCT") {
    const lText = text.toLowerCase();
    if (lText.includes("order")) return loadOrders();
    if (lText.includes("support")) return showSupportOptions();
    if (lText.includes("cart")) return showCartSummary();

    if (!lText.includes("laptop") && !lText.includes("shop")) {
      return botMessage("👋 <b>Welcome! What would you like to do?</b>", [
        { label: "Buy 🛒", action: askUsageOptions },
        { label: "Services 🛠️", action: startServicesFlow },
        { label: "Help 🎧", action: showSupportOptions },
        { label: "Refund ↩️", action: startReturnFlow }
      ]);
    }
    return askUsageOptions(); // Instead of direct loadProducts
  }

  /* VERIFY PAYMENT (Demo) */
  if (state.step === "VERIFY_PAYMENT") {
    if (!text) return botMessage("❌ Please enter your Transaction ID.");

    // Validation logic requested by user
    const upiRegex = /^\d{12}$/;
    if (!upiRegex.test(text)) {
      return botMessage("❌ <b>Invalid Transaction ID</b>. Please enter a 12-digit numeric ID.");
    }

    if (text !== state.paymentRef) {
      return botMessage("❌ <b>Transaction Verification Failed</b>. The ID entered does not match our records.");
    }

    state.step = "ORDER_PLACING";
    return placeOrder(text.trim());
  }

  /* SUPPORT FLOW */
  if (await handleSupportInput(text)) return;
});

/* ================= PRODUCTS ================= */
function askUsageOptions() {
  botMessage("What will you use the laptop for? 🤔", [
    { label: "Gaming 🎮", action: () => askBrandOptions("Gaming Laptop") },
    { label: "Coding 💻", action: () => askBrandOptions("Coding Laptop") },
    { label: "Editing 🎬", action: () => askBrandOptions("Video Editing Laptop") },
    { label: "Office 📊", action: () => askBrandOptions("Office Laptop") },
    { label: "Show All 💻", action: () => loadProducts("Laptop") }
  ]);
}

function askBrandOptions(category) {
  state.step = "ASK_BRAND";
  const brands = ["HP", "Dell", "Lenovo", "Asus", "Apple", "Acer"];
  const actions = brands.map(b => ({
    label: b,
    action: () => loadProducts(`${b} ${category}`)
  }));
  actions.push({ label: "Any Brand 🤷‍♂️", action: () => loadProducts(category) });

  botMessage(`Any specific brand preference for <b>${category}</b>?`, actions);
}

async function loadProducts(query = "Laptop") {
  if (state.busy) return;
  state.busy = true;

  // Show specialized message
  if (query !== "Laptop") {
    botMessage(`🔍 Analyzing specs for <b>${query}</b>... please wait.`);
  } else {
    botMessage("🔍 analyzing top deals... please wait");
  }

  try {
    // Pass query to backend
    const res = await fetch(`http://localhost:3000/api/product/top-laptops?q=${encodeURIComponent(query)}`);
    const products = await res.json();
    state.busy = false;

    if (!products.length) return botMessage("No laptops found. Try a different category.");

    state.products = products;
    renderProducts(state.products);
  } catch (error) {
    console.error("Load Products Error:", error);
    botMessage("❌ Failed to load products. Please try again.");
  } finally {
    state.busy = false;
  }
}

function renderProducts(list) {
  let html = "<b>Top Laptops</b><br><br>";
  list.forEach(p => {
    html += `
      <b>${p.name}</b><br>
      ⭐ ${p.rating} ${p.rating_count ? `(${p.rating_count})` : ""} | ${p.bought_last_month > 0 ? `<b>${p.bought_last_month}+ bought</b> last month` : "Trending"} <br>
      💰 ₹${p.best_price}<br>
      <button onclick="userMessage('View Details - ${p.name.replace(/'/g, "\\'").replace(/"/g, "&quot;")}'); viewDetails(${p.id})">View Details 👀</button>
      <button onclick="userMessage('Add to Cart 🛒'); addToCart(${p.id})">Add to Cart 🛒</button>
      <button onclick="userMessage('Compare - ${p.name.replace(/'/g, "\\'").replace(/"/g, "&quot;")}'); addCompare(${p.id})">Compare 🔍</button><br><br>
    `;
  });

  botMessage(html, [
    { label: "View Cart 🛒", action: showCartSummary },
    { label: "Set Budget 💰", action: askBudget }
  ]);
}

/* ================= VIEW DETAILS ================= */
async function viewDetails(id) {
  try {
    const res = await fetch(`http://localhost:3000/api/product/${id}/details`);
    const p = await res.json();

    if (p.error || !p.variants || p.variants.length === 0) {
      return botMessage("❌ Product details are no longer available. Please refresh the product list.", [
        { label: "Refresh List 🔁", action: () => loadProducts() }
      ]);
    }

    const v = p.variants[0];

    let colors = "";
    p.variants.forEach(x => {
      colors += `• ${x.variant_name} – ₹${x.offer_price}<br>`;
    });

    let specsHtml = "";
    const specKeys = {
      screen_size: "Screen",
      cpu_model: "CPU",
      ram_size: "RAM",
      storage: "Storage",
      operating_system: "OS",
      graphics_card: "Graphics",
      model_name: "Model"
    };

    Object.entries(specKeys).forEach(([key, label]) => {
      if (p.specs[key]) {
        specsHtml += `• <b>${label}:</b> ${p.specs[key]}<br>`;
      }
    });

    botMessage(
      `<b>${p.name}</b><br><br>
     ${p.image_url ? `<img src="${p.image_url}" style="width:100%; max-width:250px; border-radius:8px; margin-bottom:10px; cursor:pointer;" onclick="openImageModal('${p.image_url}')"><br>` : ""}
     ⭐ ${p.rating} (${p.rating_count} ratings)<br>
      💰 ₹${v.offer_price} ${v.mrp > v.offer_price ? `<del style="color:red; font-size: 0.9em; margin-left:5px;">₹${v.mrp}</del>` : ""} <br>
      ${v.emi_start > 0 ? `EMI from ₹${v.emi_start}/month` : "No Cost EMI Available"}<br><br>
     <b>Available Colors</b><br>${colors}<br>
     <b>Technical Specs</b><br>
     ${specsHtml}
     ${p.specs.about_item ? `<br><b>About Item:</b><br>${p.specs.about_item.replace(/\n/g, '<br>')}` : ""}`,
      [
        { label: "Buy Now 🛒", action: () => startBuy(p.id) },
        { label: "Back 🔁", action: () => renderProducts(state.products) }
      ]
    );
  } catch (error) {
    console.error("View Details Error:", error);
    botMessage("❌ Failed to load details. Please try again.");
  }
}

/* ================= BUDGET ================= */
function askBudget() {
  botMessage("Choose your budget 💰", [
    { label: "₹55,000 – ₹65,000", action: () => filterBudget(55000, 65000) },
    { label: "₹65,000 – ₹75,000", action: () => filterBudget(65000, 75000) },
    { label: "₹75,000+", action: () => filterBudget(75000, 200000) }
  ]);
}
function filterBudget(min, max) {
  const filtered = state.products.filter(p => p.best_price >= min && p.best_price <= max);
  if (filtered.length) {
    botMessage(`✅ Showing laptops between ₹${min.toLocaleString()} and ₹${max.toLocaleString()}`);
    renderProducts(filtered);
  } else {
    botMessage(`❌ No laptops found in the ₹${min.toLocaleString()} - ₹${max.toLocaleString()} range.`, [
      { label: "View All Products 🔁", action: () => renderProducts(state.products) },
      { label: "Change Budget 💰", action: askBudget }
    ]);
  }
}

/* ================= RECOMMEND ================= */
function recommendBest() {
  let best = null;
  state.products.forEach(p => {
    const score = p.rating * 2 + p.bought_last_month / 10 + 100000 / p.best_price;
    if (!best || score > best.score) best = { ...p, score };
  });

  botMessage(
    `<b>⭐ Recommended</b><br>${best.name}<br>₹${best.best_price}`,
    [{ label: "Buy Recommended 🛒", action: () => startBuy(best.id) }]
  );
}

/* ================= COMPARE ================= */
function addCompare(id) {
  if (state.compareList.includes(id)) return;
  state.compareList.push(id);
  if (state.compareList.length === 2) showComparison();
}
async function showComparison() {
  const [a, b] = await Promise.all(
    state.compareList.map(id =>
      fetch(`http://localhost:3000/api/product/${id}/details`).then(r => r.json())
    )
  );
  state.compareList = [];

  const tableHtml = `
    <div class="comparison-container">
      <table class="comparison-table">
        <thead>
          <tr>
            <th class="spec-name">Features</th>
            <th>${a.name.split(' ').slice(0, 2).join(' ')}</th>
            <th>${b.name.split(' ').slice(0, 2).join(' ')}</th>
          </tr>
        </thead>
        <tbody>
          <tr><td class="spec-name">Brand</td><td>${a.brand}</td><td>${b.brand}</td></tr>
          <tr><td class="spec-name">Processor</td><td>${a.specs.cpu_model}</td><td>${b.specs.cpu_model}</td></tr>
          <tr><td class="spec-name">RAM</td><td>${a.specs.ram_size}</td><td>${b.specs.ram_size}</td></tr>
          <tr><td class="spec-name">Storage</td><td>${a.specs.storage}</td><td>${b.specs.storage}</td></tr>
          <tr><td class="spec-name">Display</td><td>${a.specs.screen_size}</td><td>${b.specs.screen_size}</td></tr>
          <tr><td class="spec-name">Rating</td><td>⭐ ${a.rating}</td><td>⭐ ${b.rating}</td></tr>
          <tr class="price-row"><td class="spec-name">Best Price</td><td>₹${a.variants[0].offer_price}</td><td>₹${b.variants[0].offer_price}</td></tr>
        </tbody>
      </table>
    </div>
  `;

  botMessage(
    `<b>📊 Side-by-Side Comparison</b><br>
     Here is a real-time comparison of your selected laptops:<br>
     ${tableHtml}`,
    [{ label: "Back to Products 🔁", action: () => renderProducts(state.products) }]
  );
}

/* ================= BUY FLOW ================= */
async function startBuy(id) {
  const res = await fetch(`http://localhost:3000/api/product/${id}/details`);
  state.selectedProduct = await res.json();

  botMessage(
    "Choose a color:",
    state.selectedProduct.variants.map(v => ({
      label: v.variant_name,
      action: () => {
        state.selectedVariant = v;
        chooseQty();
      }
    }))
  );
}

function chooseQty() {
  botMessage("Choose quantity:", [
    { label: "1", action: () => setQty(1) },
    { label: "2", action: () => setQty(2) }
  ]);
}

function setQty(q) {
  state.quantity = q;
  state.cart.push({
    product: state.selectedProduct,
    variant: state.selectedVariant,
    quantity: q
  });
  botMessage(`✅ Added to cart! You have ${state.cart.length} items.`, [
    { label: "View Cart 🛒", action: showCartSummary },
    { label: "Continue Shopping 📦", action: () => renderProducts(state.products) }
  ]);
}

/* ================= ORDER SUMMARY ================= */
async function addToCart(id) {
  const res = await fetch(`http://localhost:3000/api/product/${id}/details`);
  state.selectedProduct = await res.json();
  botMessage(
    "Choose a color:",
    state.selectedProduct.variants.map(v => ({
      label: v.variant_name,
      action: () => {
        state.selectedVariant = v;
        chooseQty();
      }
    }))
  );
}

function showCartSummary() {
  if (!state.cart.length) return botMessage("Your cart is empty 🛒");

  let html = "<b>🛒 Your Shopping Cart</b><br><br>";
  let total = 0;
  state.cart.forEach((i, idx) => {
    const sub = i.variant.offer_price * i.quantity;
    total += sub;
    html += `• ${i.product.name} (${i.variant.variant_name}) x${i.quantity} = ₹${sub} 
      <button onclick="removeFromCart(${idx})">❌</button><br>`;
  });
  html += `<br><b>Total: ₹${total}</b>`;

  botMessage(html, [
    { label: "Proceed to Checkout 💳", action: startRazorpayPayment },
    { label: "Clear Cart 🗑️", action: () => { state.cart = []; botMessage("Cart cleared."); } },
    { label: "Back 🔁", action: () => renderProducts(state.products) }
  ]);
}

function removeFromCart(idx) {
  state.cart.splice(idx, 1);
  showCartSummary();
}

/* ================= PLACE ORDER ================= */
async function placeOrder(trxId = "0000", method = "UPI") {
  const i = state.cart[0];
  state.busy = true;

  // Professional Verification State for Demo
  botMessage(`
    <div style="text-align:center;">
      <div class="dots" style="font-size: 24px;"><span>.</span><span>.</span><span>.</span></div>
      <b>Verifying Transaction ID: ${trxId}...</b><br>
      <span style="font-size:12px; color:var(--text-secondary);">Cross-referencing with banking partners.</span>
    </div>
  `);

  // Wait 2.5 seconds to simulate real-time banking verification
  setTimeout(async () => {
    try {
      const payload = {
        user_id: Number(state.userId),
        items: state.cart.map(i => ({
          product_id: i.product.id,
          variant_id: i.variant.variant_id,
          quantity: i.quantity,
          price: i.variant.offer_price
        })),
        payment_method: method,
        transaction_ref: trxId
      };

      console.log("PAYMENT PAYLOAD:", payload);

      const res = await fetch("http://localhost:3000/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      console.log("ORDER RESPONSE DATA:", data);

      if (!res.ok) {
        // Handle validation errors from backend
        state.busy = false;
        return botMessage(`❌ <b>Transaction Failed</b><br>${data.error || "Please check your Transaction ID and try again."}`, [
          { label: "Retry Payment 🔁", action: showUPI },
          { label: "Cancel ❌", action: () => renderProducts(state.products) }
        ]);
      }

      botMessage("✅ <b>Transaction Verified!</b><br>Finalizing your order...");

      state.lastOrder = { id: data.orderId || data.id };
      state.busy = false;

      botMessage(
        `🎉 <b>Payment Successful!</b><br>
         Your order has been placed successfully.<br><br>
         🆔 Order ID: <b>#${state.lastOrder.id}</b><br>
         <div class="status-badge success">Payment: Confirmed</div><br>
         Thank you for shopping with us!`,
        [
          { label: "📦 Track Order", action: trackOrder },
          { label: "📄 Invoice", action: downloadInvoice },
          { label: "❌ Cancel Order", action: () => cancelOrderFlow(state.lastOrder.id) },
          { label: "🎫 Raise Ticket", action: () => raiseTicketFlow(state.lastOrder.id) },
          { label: "🏠 Home", action: () => { window.location.reload(); } }
        ]
      );
    } catch (err) {
      botMessage("❌ <b>Something went wrong</b> while placing your order. Please try again later.");
    }
  }, 2500);
}

/* ================= RAZORPAY PAYMENT ================= */
async function startRazorpayPayment() {
  const i = state.cart[0];
  const totalAmount = i.variant.offer_price * i.quantity;

  botMessage("🔄 Initializing secure payment gateway...");

  try {
    // 1. Create order on backend (Fixed to ₹1 for demo purposes)
    const demoAmount = 1;

    const res = await fetch("http://localhost:3000/api/payment/razorpay-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: demoAmount,
        receipt: `order_rcpt_${Date.now()}`
      })
    });

    const orderData = await res.json();

    if (!res.ok) throw new Error(orderData.error || "Order creation failed");

    // 2. Fetch Key ID
    const keyRes = await fetch("http://localhost:3000/api/payment/razorpay-key");
    const keyData = await keyRes.json();
    const keyId = keyData.key;

    // 3. Open Razorpay Checkout
    const options = {
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "Smart Purchase Assistant",
      description: `Purchase: ${i.product.name} (${i.variant.variant_name})`,
      order_id: orderData.id,
      handler: function (response) {
        botMessage("✅ <b>Payment Successful!</b><br>Verifying transaction...");
        placeOrder(response.razorpay_payment_id, "CARD");
      },
      prefill: {
        name: state.customer.name,
        contact: state.customer.phone
      },
      theme: { color: "#0066cc" },
      modal: {
        ondismiss: function () {
          botMessage("❌ <b>Payment not completed</b>, please try again.", [
            { label: "Try Again 💳", action: startRazorpayPayment },
            { label: "Cancel ❌", action: showSummary }
          ]);
        }
      }
    };



    const rzp1 = new Razorpay(options);
    rzp1.open();

  } catch (error) {
    console.error("Razorpay Error:", error);
    botMessage(`❌ <b>Payment Initialization Failed</b><br>${error.message}`);
  }
}

/* ================= TRACK ================= */
/* ================= TRACK ================= */
function trackOrder() {
  showTyping();
  setTimeout(() => {
    hideTyping();

    // Create the message container once
    const row = document.createElement("div");
    row.className = "message-row bot";
    const content = document.createElement("div");
    content.className = "message-content";
    // Standard bot message style (dark theme)
    content.style.background = "#1e293b";
    content.style.color = "#e2e8f0";
    content.style.borderRadius = "12px";
    content.style.padding = "15px";
    content.style.minWidth = "250px";

    row.appendChild(content);
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;

    const steps = ["CREATED", "CONFIRMED", "SHIPPED", "DELIVERED"];
    let currentStep = 0; // Start at CREATED

    function renderStatus() {
      let html = `
        <div style="display:flex; align-items:center; margin-bottom:10px;">
           <span style="font-size:20px; margin-right:10px;">📦</span>
           <b>Order Status #${state.lastOrder.id}</b>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
      `;

      steps.forEach((s, i) => {
        let icon = "⏳";
        let style = "opacity: 0.6; font-size:14px;";

        if (i <= currentStep) {
          icon = "✔";
          style = "opacity: 1; font-weight:bold; font-size:15px;";
        }

        html += `<div style="${style}">${icon} ${s}</div>`;
      });
      html += `</div>`;

      content.innerHTML = html;
    }

    // RUN SIMULATION (0 -> 1 -> Stop)
    renderStatus(); // Show CREATED

    const interval = setInterval(() => {
      currentStep++;
      renderStatus(); // Update UI

      // Stop at CONFIRMED for demo
      if (currentStep >= 1) {
        clearInterval(interval);

        // Append actions
        const box = document.createElement("div");
        box.className = "buttons-group";
        box.style.marginTop = "15px";

        const btnFn = (lbl, act) => {
          const btn = document.createElement("button");
          btn.innerText = lbl;
          btn.style.background = "rgba(255,255,255,0.2)";
          btn.style.color = "white";
          btn.style.border = "1px solid rgba(255,255,255,0.4)";
          btn.onclick = () => { userMessage(lbl); act(); };
          return btn;
        };

        box.appendChild(btnFn("🏠 Home", () => window.location.reload()));
        content.appendChild(box);
        chat.scrollTop = chat.scrollHeight;
      }
    }, 1500);

  }, 600);
}

/* ================= INVOICE ================= */
function downloadInvoice() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.text(`Order ID: ${state.lastOrder.id}`, 20, 30);
  doc.text(`Customer ID: ${state.userId}`, 20, 40);
  doc.text(`Name: ${state.customer.name}`, 20, 50);
  doc.text(`Phone: ${state.customer.phone}`, 20, 60);
  doc.text(`Address: ${state.customer.address}`, 20, 70);
  doc.save(`invoice_${state.lastOrder.id}.pdf`);
}

function sendMessage() {
  const text = input.value.trim();
  if (!text) return;

  // Create a fake event or just manually trigger the logic
  const event = new KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true,
  });
  input.dispatchEvent(event);
}

/* ================= SPEECH RECOGNITION ================= */
let recognition;
let isListening = false;

function toggleSpeech() {
  const micBtn = document.getElementById("micBtn");

  if (!window.webkitSpeechRecognition && !window.SpeechRecognition) {
    return botMessage("❌ Speech recognition is not supported in this browser.");
  }

  if (!recognition) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = function () {
      isListening = true;
      micBtn.classList.add("listening");
      input.placeholder = "Listening...";
    };

    recognition.onend = function () {
      isListening = false;
      micBtn.classList.remove("listening");
      input.placeholder = "How can I help you today?";
    };

    recognition.onresult = function (event) {
      const transcript = event.results[0][0].transcript;
      input.value = transcript;
      // Optional: Auto-send or just let user review
      // sendMessage(); 
    };

    recognition.onerror = function (event) {
      console.error("Speech error", event.error);
      isListening = false;
      micBtn.classList.remove("listening");
      input.placeholder = "How can I help you today?";
      if (event.error === 'not-allowed') {
        botMessage("❌ Please allow microphone access to use voice commands.");
      }
    };
  }

  if (isListening) {
    recognition.stop();
  } else {
    recognition.start();
  }
}

/* ================= MY ORDERS ================= */
async function loadOrders() {
  if (!state.userId) return botMessage("Please login first 🔐");
  state.busy = true;
  botMessage("⌛ Fetching your orders...");

  try {
    const res = await fetch(`http://localhost:3000/api/order/my-orders?user_id=${state.userId}`);
    const orders = await res.json();
    state.busy = false;
    renderOrders(orders);
  } catch (error) {
    state.busy = false;
    botMessage("❌ Failed to load orders. Please try again.");
  }
}

function renderOrders(orders) {
  if (!orders.length) {
    return botMessage("You haven't placed any orders yet 🛍️", [
      { label: "Shop Now 🛒", action: () => { state.step = "ASK_PRODUCT"; botMessage("What are you looking for?"); } },
      { label: "🏠 Home", action: goToInitial }
    ]);
  }

  let html = "<b>Your Orders</b><br><br>";
  orders.forEach(o => {
    const date = new Date(o.created_at).toLocaleDateString();
    html += `
      <div class="order-card" style="border: 1px solid #ddd; padding: 10px; border-radius: 8px; margin-bottom: 10px;">
        <b>Order #${o.id}</b> (${date})<br>
        Product: ${o.product_name}<br>
        Amount: ₹${o.total_price}<br>
        Status: <span class="status-badge ${o.order_status.toLowerCase()}">${o.order_status}</span><br>
        Payment: <b>${o.payment_status}</b><br><br>
        ${o.order_status === 'CREATED' || o.order_status === 'CONFIRMED' ?
        `<button onclick="cancelOrderFlow(${o.id})">Cancel Order ❌</button>` : ''}
        <button onclick="raiseTicketFlow(${o.id})">Raise Ticket 🎫</button>
      </div>
    `;
  });

  botMessage(html, [
    { label: "Back to Shop 🛒", action: () => { state.step = "ASK_PRODUCT"; botMessage("What else would you like to find?"); } },
    { label: "🏠 Home", action: goToInitial }
  ]);
}

/* ================= CANCELLATION ================= */
async function cancelOrderFlow(orderId) {
  if (!confirm("Are you sure you want to cancel this order?")) return;

  botMessage("⌛ Processing cancellation...");
  try {
    const res = await fetch(`http://localhost:3000/api/order/cancel/${orderId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: state.userId })
    });
    const data = await res.json();

    if (data.success) {
      // Fetch updated order details to show just this one
      const ordersRes = await fetch(`http://localhost:3000/api/order/my-orders?user_id=${state.userId}`);
      const orders = await ordersRes.json();
      const o = orders.find(x => x.id === orderId);

      if (o) {
        const date = new Date(o.created_at).toLocaleDateString();
        const html = `
          ✅ <b>Order Cancelled Successfully</b><br>
          Refund has been initiated to your source <b>GPay / UPI ID</b>.<br><br>
          <div class="order-card" style="border: 1px solid #ddd; padding: 10px; border-radius: 8px;">
            <b>Order #${o.id}</b> (${date})<br>
            Product: ${o.product_name}<br>
            Amount: ₹${o.total_price}<br>
            Status: <span class="status-badge cancelled">CANCELLED</span><br>
            Payment: <b>REFUNDED</b><br><br>
            <button onclick="raiseTicketFlow(${o.id})">Raise Ticket 🎫</button>
          </div>
        `;
        botMessage(html, [
          { label: "My Orders 📦", action: loadOrders },
          { label: "Shop More 💻", action: loadProducts }
        ]);
      } else {
        botMessage("✅ Order cancelled. Refund initiated to source account.");
        loadOrders();
      }
    } else {
      botMessage(`❌ ${data.error || "Failed to cancel order"}`);
    }
  } catch (error) {
    botMessage("❌ Something went wrong while cancelling.");
  }
}

/* ================= SUPPORT TICKETS ================= */
function showSupportOptions() {
  botMessage("How can we help you today? 🎧", [
    { label: "Order Issue 📦", action: () => raiseTicketFlow() },
    { label: "General Query ❓", action: () => raiseTicketFlow(null, "General") },
    { label: "My Tickets 🎫", action: loadTickets },
    { label: "🏠 Home", action: goToInitial }
  ]);
}

// Redefined Global Variable for Ticket State
let ticketData = { orderId: null, type: "", description: "" };

function raiseTicketFlow(orderId = null, type = "Order Issue") {
  ticketData = { orderId, type, description: "" };
  state.step = "SUPPORT_CATEGORY"; // New intermediate step

  const options = [
    { label: "Wrong Item Received 🚫", action: () => submitTicketDesc("Wrong Product Received") },
    { label: "Item Damaged 💔", action: () => submitTicketDesc("Item Damaged") },
    { label: "Delivery Delayed 🚚", action: () => submitTicketDesc("Delivery Delayed") },
    { label: "Other 📝", action: () => { state.step = "SUPPORT_DESC"; botMessage("Please type your issue description:"); } }
  ];

  if (!orderId) {
    // General queries might have different preset options
    botMessage("What is your query about?", [
      { label: "Payment Issue 💳", action: () => submitTicketDesc("Payment Issue") },
      { label: "App Bug 🐞", action: () => submitTicketDesc("App Bug") },
      { label: "Other 📝", action: () => { state.step = "SUPPORT_DESC"; botMessage("Please type your query:"); } }
    ]);
  } else {
    botMessage(`Please select an issue for Order #${orderId}:`, options);
  }
}

async function submitTicketDesc(desc) {
  if (state.step === "SUPPORT_DESC") {
    if (desc.length < 5) return botMessage("Please describe in more detail.");
  }

  botMessage("⌛ Raising support ticket...");
  try {
    const res = await fetch("http://localhost:3000/api/support/raise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: state.userId,
        order_id: ticketData.orderId,
        issue_type: ticketData.type,
        description: desc
      })
    });
    const data = await res.json();
    if (data.success) {
      botMessage(`✅ <b>Ticket #${data.ticketId} Raised</b><br>Our team will contact you shortly.`, [
        { label: "🏠 Home", action: () => { window.location.reload(); } },
        { label: "Shop Laptops 💻", action: loadProducts }
      ]);
      state.step = "ASK_PRODUCT";
    } else {
      botMessage("❌ Failed to raise ticket.");
    }
  } catch (error) {
    botMessage("❌ Error connecting to support server.");
  }
}

// Add to input handler logic
async function handleSupportInput(text) {
  if (state.step === "SUPPORT_DESC") {
    // User typed manually because they selected "Other"
    await submitTicketDesc(text);
    return true;
  }
  return false;
}

async function loadTickets() {
  botMessage("⌛ Fetching your support tickets...");
  try {
    const res = await fetch(`http://localhost:3000/api/support/my-tickets?user_id=${state.userId}`);
    const tickets = await res.json();
    if (!tickets.length) return botMessage("No active tickets found.");

    let html = "<b>Your Support Tickets</b><br><br>";
    tickets.forEach(t => {
      html += `
        <div style="border:1px solid #eee; padding:8px; border-radius:8px; margin-bottom:8px;">
          <b>Ticket #${t.id}</b> [${t.status}]<br>
          Type: ${t.issue_type}<br>
          Desc: ${t.description.substring(0, 50)}...
        </div>
      `;
    });
    botMessage(html, [{ label: "Back 🔁", action: showSupportOptions }]);
  } catch (error) {
    botMessage("❌ Failed to load tickets.");
  }
}

/* ================= IMAGE MODAL ================= */
window.openImageModal = function (src) {
  // Check if modal exists
  let modal = document.getElementById("imgModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "imgModal";
    modal.className = "image-modal";
    modal.innerHTML = `
            <span class="image-modal-close" onclick="document.getElementById('imgModal').style.display='none'">&times;</span>
            <img class="image-modal-content" id="imgModalContent">
        `;
    document.body.appendChild(modal);

    // Close on click outside
    modal.onclick = function (event) {
      if (event.target === modal) {
        modal.style.display = "none";
      }
    };
  }

  const modalImg = document.getElementById("imgModalContent");
  modal.style.display = "flex";
  modalImg.src = src;
};
