// Runs after protect (middleware/auth.js), which has already put the logged-in user in req.user.
// Only mechanics may manage a mechanic profile.
function mechanicOnly(req, res, next) {
  if (req.user.role !== 'mechanic') {
    return res.status(403).json({ message: 'Only mechanics can manage a mechanic profile.' });
  }
  next();
}

module.exports = mechanicOnly;
