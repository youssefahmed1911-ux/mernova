const express = require('express');
const protect = require('../middleware/auth');
const clientOnly = require('../middleware/clientOnly');
const { listMechanics, getMechanic } = require('../controllers/browseMechanicsController');

const router = express.Router();

// Every route here needs a logged-in client.
router.use(protect, clientOnly);

router.get('/', listMechanics);
router.get('/:id', getMechanic);

module.exports = router;