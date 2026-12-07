const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  const authorization = req.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please log in.' });
  }
  let payload;
  try {
    payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Your session expired. Please log in again.' });
  }
  if (typeof payload.id !== 'string' || !/^[a-f\d]{24}$/i.test(payload.id)) {
    return res.status(401).json({ message: 'Please log in again.' });
  }
  const user = await User.findById(payload.id);
  if (!user) {
    return res.status(401).json({ message: 'Please log in again.' });
  }
  req.user = user;
  next();
}

module.exports = protect;
