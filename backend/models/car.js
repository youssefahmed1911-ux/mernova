const mongoose = require('mongoose');

const carSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    brand: { type: String, required: true, trim: true },
    carModel: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    plateNumber: { type: String, required: true, trim: true },
    color: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Car', carSchema);