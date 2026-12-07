const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function sendSession(res, status, user) {
  const token = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });
  res.status(status).json({
    token,
    user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
}

exports.register = async (req, res) => {
  const { name, email, password, phone, role } = req.body || {};
  if (typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' || !password.length || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Enter a name, valid email, and password of up to 72 UTF-8 bytes.' });
  }
  if (phone !== undefined && (typeof phone !== 'string' || !phone.trim())) {
    return res.status(400).json({ message: 'Enter a phone number.' });
  }
  if (role !== undefined && !['client', 'mechanic'].includes(role)) {
    return res.status(400).json({ message: 'Choose client or mechanic.' });
  }
  try {
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: await bcrypt.hash(password, 12),
      phone: phone === undefined ? '' : phone.trim(),
      role: role === undefined ? 'client' : role,
    });
    sendSession(res, 201, user);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    throw error;
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' ||
      !email.trim() || !password.length || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }
  sendSession(res, 200, user);
};

exports.me = (req, res) => {
  const user = req.user;
  res.json({ user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role } });
};
