const mongoose = require('mongoose');

const serviceRequestSchema = new mongoose.Schema({
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mechanic: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
  service: { type: String, required: true }, // one of the mechanic's services
  problemDescription: { type: String, required: true, trim: true, maxlength: 1000 },
  address: { type: String, required: true, trim: true, maxlength: 200 },
  area: { type: String, required: true },
  preferredDate: { type: Date, required: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'on_the_way', 'completed', 'cancelled'],
    default: 'pending',
  },
  mechanicNote: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);