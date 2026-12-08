const MechanicProfile = require('../models/MechanicProfile');
const { SERVICES, AREAS } = require('../models/MechanicProfile');

// Checks the form data and returns { error } or { data } with only the fields a mechanic may set.
// averageRating and reviewCount are left out on purpose: only reviews may change them.
function readProfileForm(body) {
  const { bio, services, serviceAreas, hourlyRate, yearsOfExperience } = body || {};

  if (!Array.isArray(services) || services.length === 0 || !services.every((s) => SERVICES.includes(s))) {
    return { error: 'Choose at least one service from the list.' };
  }
  if (!Array.isArray(serviceAreas) || serviceAreas.length === 0 || !serviceAreas.every((a) => AREAS.includes(a))) {
    return { error: 'Choose at least one area from the list.' };
  }
  if (typeof hourlyRate !== 'number' || !Number.isFinite(hourlyRate) || hourlyRate < 0) {
    return { error: 'Enter an hourly rate of 0 or more.' };
  }
  if (typeof yearsOfExperience !== 'number' || !Number.isInteger(yearsOfExperience) || yearsOfExperience < 0) {
    return { error: 'Enter your years of experience as a whole number of 0 or more.' };
  }
  if (bio !== undefined && (typeof bio !== 'string' || bio.length > 500)) {
    return { error: 'Keep your bio under 500 characters.' };
  }

  return {
    data: {
      bio: bio === undefined ? '' : bio.trim(),
      services: [...new Set(services)], // remove duplicates
      serviceAreas: [...new Set(serviceAreas)],
      hourlyRate,
      yearsOfExperience,
    },
  };
}

// GET /api/mechanic-profile/me : the logged-in mechanic's own profile.
// profile is null when the mechanic has not created one yet.
exports.getMyProfile = async (req, res) => {
  const profile = await MechanicProfile.findOne({ user: req.user._id });
  res.json({ profile });
};

// POST /api/mechanic-profile : create the profile (once per mechanic).
exports.createProfile = async (req, res) => {
  const { error, data } = readProfileForm(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }
  const existing = await MechanicProfile.findOne({ user: req.user._id });
  if (existing) {
    return res.status(409).json({ message: 'You already have a profile. Edit it instead.' });
  }
  try {
    const profile = await MechanicProfile.create({ ...data, user: req.user._id });
    res.status(201).json({ profile });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already have a profile. Edit it instead.' });
    }
    throw err;
  }
};

// PUT /api/mechanic-profile/me : edit the profile.
exports.updateMyProfile = async (req, res) => {
  const { error, data } = readProfileForm(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }
  const profile = await MechanicProfile.findOneAndUpdate(
    { user: req.user._id },
    data,
    { returnDocument: 'after', runValidators: true },
  );
  if (!profile) {
    return res.status(404).json({ message: 'You have not created your profile yet.' });
  }
  res.json({ profile });
};

// PATCH /api/mechanic-profile/me/availability : switch availability on or off.
exports.setAvailability = async (req, res) => {
  const { isAvailable } = req.body || {};
  if (typeof isAvailable !== 'boolean') {
    return res.status(400).json({ message: 'Send isAvailable as true or false.' });
  }
  const profile = await MechanicProfile.findOneAndUpdate(
    { user: req.user._id },
    { isAvailable },
    { returnDocument: 'after' },
  );
  if (!profile) {
    return res.status(404).json({ message: 'You have not created your profile yet.' });
  }
  res.json({ profile });
};
