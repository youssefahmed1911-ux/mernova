const mongoose = require('mongoose');
const Review = require('../models/Review');
const ServiceRequest = require('../models/ServiceRequest');
const MechanicProfile = require('../models/MechanicProfile');

const isId = (value) => typeof value === 'string' && mongoose.isValidObjectId(value);

// Checks rating and comment from the form. Returns { error } or { data }.
function readReviewForm(body) {
  const { rating, comment } = body || {};
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'Choose a rating from 1 to 5 stars.' };
  }
  if (comment !== undefined && (typeof comment !== 'string' || comment.length > 1000)) {
    return { error: 'Keep your comment under 1000 characters.' };
  }
  return { data: { rating, comment: comment === undefined ? '' : comment.trim() } };
}

// Recalculates the mechanic's average rating and review count from all their reviews
// and saves them in their MechanicProfile. Runs after every create, edit and delete.
async function updateMechanicRating(mechanicId) {
  const [stats] = await Review.aggregate([
    { $match: { mechanic: new mongoose.Types.ObjectId(mechanicId) } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await MechanicProfile.updateOne(
    { user: mechanicId },
    {
      averageRating: stats ? Math.round(stats.average * 10) / 10 : 0, // one decimal, e.g. 4.3
      reviewCount: stats ? stats.count : 0,
    },
  );
}

// Finds a review and checks the logged-in client wrote it.
async function findOwnReview(req, res) {
  if (!isId(req.params.id)) {
    res.status(404).json({ message: 'Review not found.' });
    return null;
  }
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404).json({ message: 'Review not found.' });
    return null;
  }
  if (review.client.toString() !== req.user._id.toString()) {
    res.status(403).json({ message: 'You can only change your own reviews.' });
    return null;
  }
  return review;
}

// GET /api/reviews/my-jobs : the client's completed jobs, each with its review (or null).
exports.getMyCompletedJobs = async (req, res) => {
  const jobs = await ServiceRequest.find({ client: req.user._id, status: 'completed' })
    .sort({ updatedAt: -1 })
    .populate('mechanic', 'name')
    .lean();
  const reviews = await Review.find({ request: { $in: jobs.map((j) => j._id) } }).lean();
  const byRequest = new Map(reviews.map((r) => [r.request.toString(), r]));
  res.json({
    jobs: jobs.map((job) => ({
      id: job._id,
      mechanic: job.mechanic ? { id: job.mechanic._id, name: job.mechanic.name } : null,
      service: job.service,
      area: job.area,
      preferredDate: job.preferredDate,
      completedAt: job.updatedAt,
      review: byRequest.get(job._id.toString()) || null,
    })),
  });
};

// POST /api/reviews : { requestId, rating, comment } — review a completed job.
exports.createReview = async (req, res) => {
  const { requestId } = req.body || {};
  if (!isId(requestId)) {
    return res.status(400).json({ message: 'Choose the job you want to review.' });
  }
  const { error, data } = readReviewForm(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }
  const job = await ServiceRequest.findById(requestId);
  if (!job || job.client.toString() !== req.user._id.toString()) {
    return res.status(404).json({ message: 'Job not found.' });
  }
  if (job.status !== 'completed') {
    return res.status(400).json({ message: 'You can only review a job after it is completed.' });
  }
  try {
    const review = await Review.create({
      ...data,
      request: job._id,
      client: req.user._id,
      mechanic: job.mechanic,
    });
    await updateMechanicRating(job.mechanic);
    res.status(201).json({ review });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already reviewed this job. Edit your review instead.' });
    }
    throw err;
  }
};

// PUT /api/reviews/:id : edit the rating and comment of your own review.
exports.updateReview = async (req, res) => {
  const { error, data } = readReviewForm(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }
  const review = await findOwnReview(req, res);
  if (!review) return;
  review.rating = data.rating;
  review.comment = data.comment;
  await review.save();
  await updateMechanicRating(review.mechanic);
  res.json({ review });
};

// DELETE /api/reviews/:id : delete your own review.
exports.deleteReview = async (req, res) => {
  const review = await findOwnReview(req, res);
  if (!review) return;
  await review.deleteOne();
  await updateMechanicRating(review.mechanic);
  res.json({ message: 'Review deleted.' });
};

// GET /api/reviews/mechanic/:mechanicId : a mechanic's reviews with their average rating.
// Any logged-in user may read them (clients choosing a mechanic, the mechanic themselves).
exports.getMechanicReviews = async (req, res) => {
  const { mechanicId } = req.params;
  if (!isId(mechanicId)) {
    return res.status(404).json({ message: 'Mechanic not found.' });
  }
  const profile = await MechanicProfile.findOne({ user: mechanicId }).populate('user', 'name').lean();
  if (!profile) {
    return res.status(404).json({ message: 'Mechanic not found.' });
  }
  const reviews = await Review.find({ mechanic: mechanicId })
    .sort({ createdAt: -1 })
    .populate('client', 'name')
    .lean();
  res.json({
    mechanic: {
      id: mechanicId,
      name: profile.user ? profile.user.name : '',
      averageRating: profile.averageRating,
      reviewCount: profile.reviewCount,
    },
    reviews: reviews.map((r) => ({
      id: r._id,
      rating: r.rating,
      comment: r.comment,
      clientName: r.client ? r.client.name : 'Former client',
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
  });
};
