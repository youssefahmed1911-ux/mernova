const express = require('express');
const protect = require('../middleware/auth');
const {
  getMyCompletedJobs,
  createReview,
  updateReview,
  deleteReview,
  getMechanicReviews,
} = require('../controllers/reviewController');

const router = express.Router();

// Only clients write, edit and delete reviews.
function clientsOnly(req, res, next) {
  if (req.user.role !== 'client') {
    return res.status(403).json({ message: 'Only clients can review mechanics.' });
  }
  next();
}

// Every route here needs a logged-in user.
router.use(protect);

router.get('/mechanic/:mechanicId', getMechanicReviews);
router.get('/my-jobs', clientsOnly, getMyCompletedJobs);
router.post('/', clientsOnly, createReview);
router.put('/:id', clientsOnly, updateReview);
router.delete('/:id', clientsOnly, deleteReview);

module.exports = router;
