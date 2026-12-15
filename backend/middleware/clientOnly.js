// Runs after protect (middleware/auth.js), which has already put the logged-in user in req.user.
// Only clients may browse mechanics and request home visits.
function clientOnly(req, res, next) {
  if (req.user.role !== 'client') {
    return res.status(403).json({ message: 'Only clients can request home visits.' });
  }
  next();
}

module.exports = clientOnly;