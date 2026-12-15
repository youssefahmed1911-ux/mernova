const mongoose = require('mongoose');

// Use case 6: a client rates a mechanic after a completed job.
const reviewSchema = new mongoose.Schema({
  // One review per job: the unique index stops a second review for the same request.
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', required: true, unique: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mechanic: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);
