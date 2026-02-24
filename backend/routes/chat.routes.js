
const router = require('express').Router();
router.post('/', (req,res)=>{
 res.json({reply:'Analyzing best product...', step:'SHOW_PRODUCT'});
});
module.exports = router;
