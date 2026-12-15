const MechanicProfile = require('../models/MechanicProfile');
const { SERVICES, AREAS } = require('../models/MechanicProfile');

// GET /api/mechanics?area=Maadi&service=Brakes : available mechanics, optionally filtered.
exports.listMechanics = async (req, res) => {
  const { area, service } = req.query;
  const filter = { isAvailable: true };

  if (area !== undefined) {
    if (!AREAS.includes(area)) {
      return res.status(400).json({ message: 'Choose an area from the list.' });
    }
    filter.serviceAreas = area;
  }
  if (service !== undefined) {
    if (!SERVICES.includes(service)) {
      return res.status(400).json({ message: 'Choose a service from the list.' });
    }
    filter.services = service;
  }

  // Only the mechanic's name is taken from the User (no email, no phone).
  const mechanics = await MechanicProfile.find(filter)
    .populate('user', 'name')
    .sort({ averageRating: -1 });
  res.json({ mechanics });
};

// GET /api/mechanics/:id : one mechanic's public profile (:id is the profile's id).
exports.getMechanic = async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(404).json({ message: 'Mechanic not found.' });
  }
  const mechanic = await MechanicProfile.findById(req.params.id).populate('user', 'name');
  if (!mechanic) {
    return res.status(404).json({ message: 'Mechanic not found.' });
  }
  res.json({ mechanic });
};