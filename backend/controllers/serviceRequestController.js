const ServiceRequest = require('../models/ServiceRequest');
const MechanicProfile = require('../models/MechanicProfile');
const Car = require('../models/car'); // Ahmed's model

const isId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

// POST /api/requests : a client asks a mechanic for a home visit.
// The client and the status are never taken from the form: the client is the
// logged-in user and a new request is always "pending".
exports.createRequest = async (req, res) => {
  const { mechanicId, vehicleId, service, problemDescription, address, area, preferredDate } = req.body || {};

  if (!isId(mechanicId)) {
    return res.status(400).json({ message: 'Choose a mechanic.' });
  }
  if (!isId(vehicleId)) {
    return res.status(400).json({ message: 'Choose one of your cars.' });
  }
  if (typeof problemDescription !== 'string' || !problemDescription.trim() || problemDescription.length > 1000) {
    return res.status(400).json({ message: 'Describe the problem in 1000 characters or less.' });
  }
  if (typeof address !== 'string' || !address.trim() || address.length > 200) {
    return res.status(400).json({ message: 'Enter your address in 200 characters or less.' });
  }
  const when = new Date(preferredDate);
  if (typeof preferredDate !== 'string' || Number.isNaN(when.getTime()) || when <= new Date()) {
    return res.status(400).json({ message: 'Choose a date and time in the future.' });
  }

  // The mechanic must have a profile, be available, and offer this service and area.
  const profile = await MechanicProfile.findOne({ user: mechanicId });
  if (!profile) {
    return res.status(404).json({ message: 'Mechanic not found.' });
  }
  if (!profile.isAvailable) {
    return res.status(400).json({ message: 'This mechanic is not available right now.' });
  }
  if (!profile.services.includes(service)) {
    return res.status(400).json({ message: 'This mechanic does not offer that service.' });
  }
  if (!profile.serviceAreas.includes(area)) {
    return res.status(400).json({ message: 'This mechanic does not serve that area.' });
  }

  // The car must belong to the logged-in client.
  const car = await Car.findOne({ _id: vehicleId, owner: req.user._id });
  if (!car) {
    return res.status(400).json({ message: 'Choose one of your cars.' });
  }

  const request = await ServiceRequest.create({
    client: req.user._id,
    mechanic: mechanicId,
    vehicle: vehicleId,
    service,
    problemDescription,
    address,
    area,
    preferredDate: when,
  });
  res.status(201).json({ request });
};

// GET /api/requests/mine : the logged-in client's requests, newest first.
exports.getMyRequests = async (req, res) => {
  const requests = await ServiceRequest.find({ client: req.user._id })
    .sort({ createdAt: -1 })
    .populate('mechanic', 'name')
    .populate('vehicle', 'brand carModel plateNumber');
  res.json({ requests });
};

// GET /api/requests/mechanic/mine : requests assigned to the logged-in mechanic.
exports.getMechanicRequests = async (req, res) => {
  const requests = await ServiceRequest.find({ mechanic: req.user._id })
    .sort({ createdAt: -1 })
    .populate('client', 'name phone email')
    .populate('vehicle', 'brand carModel year plateNumber color');
  res.json({ requests });
};

// PATCH /api/requests/:id/respond : accept or reject a pending request assigned to this mechanic.
exports.respondToRequest = async (req, res) => {
  const { decision, mechanicNote } = req.body || {};
  if (!isId(req.params.id)) {
    return res.status(404).json({ message: 'Request not found.' });
  }
  if (!['accepted', 'rejected'].includes(decision)) {
    return res.status(400).json({ message: 'Choose accept or reject.' });
  }
  if (mechanicNote !== undefined && (typeof mechanicNote !== 'string' || mechanicNote.length > 500)) {
    return res.status(400).json({ message: 'Keep your note under 500 characters.' });
  }

  const update = { status: decision };
  if (mechanicNote !== undefined) update.mechanicNote = mechanicNote.trim();

  const request = await ServiceRequest.findOneAndUpdate(
    { _id: req.params.id, mechanic: req.user._id, status: 'pending' },
    update,
    { returnDocument: 'after' },
  );
  if (request) {
    return res.json({ request });
  }

  const existing = await ServiceRequest.findOne({ _id: req.params.id, mechanic: req.user._id });
  if (!existing) {
    return res.status(404).json({ message: 'Request not found.' });
  }
  res.status(409).json({ message: 'Only a pending request can be accepted or rejected.' });
};

// PATCH /api/requests/:id/status : advance an accepted job through its work statuses.
exports.updateJobStatus = async (req, res) => {
  const { status, mechanicNote } = req.body || {};
  if (!isId(req.params.id)) {
    return res.status(404).json({ message: 'Request not found.' });
  }
  if (!['on_the_way', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Choose on the way or completed.' });
  }
  if (mechanicNote !== undefined && (typeof mechanicNote !== 'string' || mechanicNote.length > 500)) {
    return res.status(400).json({ message: 'Keep your note under 500 characters.' });
  }

  const previousStatus = status === 'on_the_way' ? 'accepted' : 'on_the_way';
  const update = { status };
  if (mechanicNote !== undefined) update.mechanicNote = mechanicNote.trim();

  const request = await ServiceRequest.findOneAndUpdate(
    { _id: req.params.id, mechanic: req.user._id, status: previousStatus },
    update,
    { returnDocument: 'after' },
  );
  if (request) {
    return res.json({ request });
  }

  const existing = await ServiceRequest.findOne({ _id: req.params.id, mechanic: req.user._id });
  if (!existing) {
    return res.status(404).json({ message: 'Request not found.' });
  }
  res.status(409).json({ message: `A job must be ${previousStatus === 'accepted' ? 'accepted' : 'on the way'} before it can be updated to ${status === 'on_the_way' ? 'on the way' : 'completed'}.` });
};

// PATCH /api/requests/:id/cancel : cancel one of my requests, only while it is pending.
exports.cancelRequest = async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ message: 'Request not found.' });
  }
  const cancelled = await ServiceRequest.findOneAndUpdate(
    { _id: req.params.id, client: req.user._id, status: 'pending' },
    { status: 'cancelled' },
    { returnDocument: 'after' },
  );
  if (cancelled) {
    return res.json({ request: cancelled });
  }
  const existing = await ServiceRequest.findOne({ _id: req.params.id, client: req.user._id });
  if (!existing) {
    return res.status(404).json({ message: 'Request not found.' });
  }
  res.status(409).json({ message: 'Only a pending request can be cancelled.' });
};
