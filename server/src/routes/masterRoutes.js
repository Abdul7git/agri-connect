const express = require('express');
const masterController = require('../controllers/masterController');

const router = express.Router();

router.get('/bootstrap', masterController.getBootstrap);
router.get('/market-prices', masterController.getMarketPrices);
router.get('/districts', masterController.getDistricts);
router.get('/mandals', masterController.getMandals);
router.get('/villages', masterController.getVillages);
router.get('/categories', masterController.getCategories);
router.get('/products', masterController.getProducts);
router.get('/varieties', masterController.getVarieties);
router.get('/units', masterController.getUnits);
router.get('/grades', masterController.getGrades);

module.exports = router;
