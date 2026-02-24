console.log('Paths:', module.paths);
try {
    require('express');
    console.log('Express found');
} catch (e) {
    console.error('Express NOT found', e.message);
}
