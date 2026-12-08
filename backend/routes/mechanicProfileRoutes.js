const express = require('express');
const protect = require('../middleware/auth');
const mechanicOnly = require('../middleware/mechanicOnly');
const {
  getMyProfile,
  createProfile,
  updateMyProfile,
  setAvailability,
} = require('../controllers/mechanicProfileController');

const router = express.Router();

// Every route here needs a logged-in mechanic.
router.use(protect, mechanicOnly);

router.get('/me', getMyProfile);
router.post('/', createProfile);
router.put('/me', updateMyProfile);
router.patch('/me/availability', setAvailability);

module.exports = router;
