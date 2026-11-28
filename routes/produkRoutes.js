const router = require('express').Router();
const controller = require('../controllers/produkController');
const { requireOwner } = require('../middlewares/session');

router.get('/', controller.getProduk);
router.get('/:id', controller.getProdukById);
router.post('/', requireOwner, controller.createProduk);
router.put('/:id', requireOwner, controller.updateProduk);
router.delete('/:id', requireOwner, controller.deleteProduk);

module.exports = router;
