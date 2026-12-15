const express = require('express');
const protect = require('../middleware/auth');
const clientOnly = require('../middleware/clientOnly');
const { createRequest, getMyRequests, cancelRequest } = require('../controllers/serviceRequestController');

const router = express.Router();

// Every route here needs a logged-in client.
router.use(protect, clientOnly);

router.post('/', createRequest);
router.get('/mine', getMyRequests);
router.patch('/:id/cancel', cancelRequest);

module.exports = router;
