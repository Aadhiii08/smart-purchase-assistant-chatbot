const axios = require('axios');

async function test() {
    const baseURL = 'http://localhost:3000/api';
    const utr = '987654321012';

    try {
        console.log('1. Registering UTR...');
        const reg = await axios.post(`${baseURL}/payment/simulate-success`, {
            transaction_ref: utr,
            amount: 1
        });
        console.log('Success:', reg.data);

        console.log('\n2. Testing Order with CORRECT UTR...');
        const res1 = await axios.post(`${baseURL}/order`, {
            user_id: 52, // From my previous DB check
            product_id: 1,
            variant_id: 1,
            quantity: 1,
            payment_method: 'UPI',
            transaction_ref: utr
        });
        console.log('Success (Expected):', res1.data);

        console.log('\n3. Testing Order with INCORRECT UTR...');
        try {
            await axios.post(`${baseURL}/order`, {
                user_id: 52,
                product_id: 1,
                variant_id: 1,
                quantity: 1,
                payment_method: 'UPI',
                transaction_ref: '000000000000'
            });
            console.log('Error: This should have failed!');
        } catch (err) {
            console.log('Failure (Expected):', err.response.data);
        }

    } catch (err) {
        console.error('Test Failed:', err.response ? err.response.data : err.message);
    }
}

test();
