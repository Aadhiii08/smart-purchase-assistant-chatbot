try {
    console.log('Testing requires...');
    const express = require('express');
    console.log('✅ Express OK');
    const dotenv = require('dotenv');
    console.log('✅ Dotenv OK');
    dotenv.config();
    console.log('✅ Dotenv Config OK');
    const axios = require('axios');
    console.log('✅ Axios OK');
} catch (e) {
    console.error('❌ Error:', e);
}
