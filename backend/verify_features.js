const axios = require('axios');

const API_URL = 'http://localhost:3000/api';
let userId = null;
let orderId = null;

async function runTest() {
    console.log("🚀 Starting Feature Verification...");

    try {
        // 1. Signup / Login
        const phone = "9998887776";
        // Check if exists
        let res = await axios.post(`${API_URL}/user/check`, { phone });
        if (res.data.exists) {
            userId = res.data.user.id;
            console.log(`✅ User exists. ID: ${userId}`);
        } else {
            // Signup
            console.log("ℹ️ Creating new user...");
            res = await axios.post(`${API_URL}/auth/signup`, {
                name: "Test User",
                phone: phone,
                address: "123 Test St",
                pincode: "123456"
            });
            userId = res.data.user.id;
            console.log(`✅ User created. ID: ${userId}`);
        }

        // 2. Place Order
        console.log("ℹ️ Placing test order...");
        res = await axios.post(`${API_URL}/order`, {
            user_id: userId,
            items: [{ product_id: 1, variant_id: 1, quantity: 1, price: 50000 }],
            payment_method: "UPI",
            transaction_ref: "TEST_TX_123"
        });
        orderId = res.data.orderId;
        console.log(`✅ Order placed. Order ID: ${orderId}`);

        // 3. Get My Orders
        console.log("ℹ️ Fetching My Orders...");
        res = await axios.get(`${API_URL}/order/my-orders?user_id=${userId}`);
        const myOrders = res.data;
        const order = myOrders.find(o => o.id === orderId);
        if (!order) throw new Error("Order not found in My Orders list");
        console.log(`✅ Order found in history. Status: ${order.order_status}`);

        // 4. Cancel Order
        console.log("ℹ️ Cancelling Order...");
        res = await axios.post(`${API_URL}/order/cancel/${orderId}`, { user_id: userId });
        if (res.data.success) {
            console.log("✅ Order cancelled successfully");
        } else {
            throw new Error("Cancellation failed");
        }

        // 5. Verify Refund Status
        console.log("ℹ️ Verifying Refund Status...");
        res = await axios.get(`${API_URL}/order/my-orders?user_id=${userId}`);
        const cancelledOrder = res.data.find(o => o.id === orderId);
        if (cancelledOrder.order_status === 'CANCELLED' && cancelledOrder.payment_status === 'REFUNDED') {
            console.log("✅ Order status is CANCELLED and Payment is REFUNDED");
        } else {
            throw new Error(`Invalid status: ${cancelledOrder.order_status} / ${cancelledOrder.payment_status}`);
        }

        // 6. Raise Ticket
        console.log("ℹ️ Raising a Ticket...");
        res = await axios.post(`${API_URL}/support/raise`, {
            user_id: userId,
            order_id: orderId,
            issue_type: "Order Issue",
            description: "I cancelled this but want to know when refund comes."
        });
        const ticketId = res.data.ticketId;
        console.log(`✅ Ticket raised. Ticket ID: ${ticketId}`);

        // 7. Get My Tickets
        console.log("ℹ️ Fetching My Tickets...");
        res = await axios.get(`${API_URL}/support/my-tickets?user_id=${userId}`);
        const ticket = res.data.find(t => t.id === ticketId);
        if (ticket) {
            console.log(`✅ Ticket found. Status: ${ticket.status}`);
        } else {
            throw new Error("Ticket not found in My Tickets list");
        }

        console.log("🎉 ALL TESTS PASSED!");

    } catch (error) {
        console.error("❌ Test Failed:", error.response ? error.response.data : error.message);
        process.exit(1);
    }
}

// Wait for server to be ready
setTimeout(runTest, 2000);
