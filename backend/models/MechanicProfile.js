const mongoose = require('mongoose');

// The fixed choices a mechanic can pick from. Keeping them fixed means clients
// can later filter mechanics by service and area (use case 4).
// The same lists are in frontend/src/mechanic/options.js.
const SERVICES = ['Oil change', 'Battery', 'Brakes', 'Diagnostics', 'Tyres', 'Air conditioning', 'Electrical', 'General repair'];
const AREAS = ['Nasr City', 'New Cairo', 'Heliopolis', 'Maadi', 'Zamalek', 'Dokki', 'Mohandessin', 'Downtown', '6th of October', 'Sheikh Zayed'];

const mechanicProfileSchema = new mongoose.Schema({
  // One profile per mechanic: the link to their User account.
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  bio: { type: String, trim: true, maxlength: 500, default: '' },
  services: [{ type: String, enum: SERVICES }],
  serviceAreas: [{ type: String, enum: AREAS }],
  hourlyRate: { type: Number, required: true, min: 0 }, // in EGP
  yearsOfExperience: { type: Number, min: 0, default: 0 },
  isAvailable: { type: Boolean, default: true },
  // Filled in later by reviews (use case 6), never by the mechanic.
  averageRating: { type: Number, min: 0, max: 5, default: 0 },
  reviewCount: { type: Number, min: 0, default: 0 },
}, { timestamps: true });

const MechanicProfile = mongoose.model('MechanicProfile', mechanicProfileSchema);

module.exports = MechanicProfile;
module.exports.SERVICES = SERVICES;
module.exports.AREAS = AREAS;
