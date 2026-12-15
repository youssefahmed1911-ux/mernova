const express = require('express');
const protect = require('../middleware/auth');
const clientOnly = require('../middleware/clientOnly');
const mechanicOnly = require('../middleware/mechanicOnly');
const {
  createRequest,
  getMyRequests,
  cancelRequest,
  getMechanicRequests,
  respondToRequest,
  updateJobStatus,
} = require('../controllers/serviceRequestController');

const router = express.Router();

// Client routes.
router.post('/', protect, clientOnly, createRequest);
router.get('/mine', protect, clientOnly, getMyRequests);
router.patch('/:id/cancel', protect, clientOnly, cancelRequest);

// Mechanic routes.
router.get('/mechanic/mine', protect, mechanicOnly, getMechanicRequests);
router.patch('/:id/respond', protect, mechanicOnly, respondToRequest);
router.patch('/:id/status', protect, mechanicOnly, updateJobStatus);

module.exports = router;
