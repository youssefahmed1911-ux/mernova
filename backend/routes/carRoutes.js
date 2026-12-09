const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Car = require('../models/car');

// Every route needs login and the client role
router.use(auth, (req, res, next) => {
  if (req.user.role !== 'client') {
    return res.status(403).json({ message: 'Only clients can manage cars' });
  }
  next();
});

const FIELDS = ['brand', 'carModel', 'year', 'plateNumber', 'color'];

// Finds the car and checks the logged-in user owns it
async function getOwnedCar(req, res) {
  const car = await Car.findById(req.params.id);
  if (!car) { res.status(404).json({ message: 'Car not found' }); return null; }
  if (car.owner.toString() !== req.user._id.toString()) {
    res.status(403).json({ message: 'This car does not belong to you' });
    return null;
  }
  return car;
}

function fail(err, res) {
  if (err.name === 'CastError') return res.status(404).json({ message: 'Car not found' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
}

router.post('/', async (req, res) => {
  try {
    const data = { owner: req.user._id };
    FIELDS.forEach((f) => { if (req.body[f] !== undefined) data[f] = req.body[f]; });
    res.status(201).json(await Car.create(data));
  } catch (err) { fail(err, res); }
});

router.get('/', async (req, res) => {
  try { res.json(await Car.find({ owner: req.user._id })); }
  catch (err) { fail(err, res); }
});

router.get('/:id', async (req, res) => {
  try {
    const car = await getOwnedCar(req, res);
    if (car) res.json(car);
  } catch (err) { fail(err, res); }
});

router.put('/:id', async (req, res) => {
  try {
    const car = await getOwnedCar(req, res);
    if (!car) return;
    FIELDS.forEach((f) => { if (req.body[f] !== undefined) car[f] = req.body[f]; });
    res.json(await car.save());
  } catch (err) { fail(err, res); }
});

router.delete('/:id', async (req, res) => {
  try {
    const car = await getOwnedCar(req, res);
    if (!car) return;
    await car.deleteOne();
    res.json({ message: 'Car deleted' });
  } catch (err) { fail(err, res); }
});

module.exports = router;