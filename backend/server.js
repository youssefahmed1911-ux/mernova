require('dotenv').config();

const express = require('express');
const connectDB = require('./db');
const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const mechanicProfileRoutes = require('./routes/mechanicProfileRoutes');
const browseMechanicsRoutes = require('./routes/browseMechanicsRoutes');
const serviceRequestRoutes = require('./routes/serviceRequestRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();
app.use(express.json({ limit: '16kb' }));
app.use('/api/auth', authRoutes);
app.use('/api/cars', require('./routes/carRoutes'));
app.use('/api/mechanic-profile', mechanicProfileRoutes);
app.use('/api/mechanics', browseMechanicsRoutes);
app.use('/api/requests', serviceRequestRoutes);
app.use('/api/reviews', reviewRoutes);

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Send valid JSON.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request is too large.' });
  }
  console.error('API request failed:', error.name);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

async function startServer() {
  if (!process.env.JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET is missing. Set it in backend/.env.');
  }
  await connectDB();
  await User.init(); // Ensure the unique email index exists before accepting requests.
  app.listen(3000, () => {
    console.log('Mernova backend listening on port 3000');
  });
}

startServer().catch((error) => {
  console.error('Backend startup failed:', error.message);
  process.exit(1);
});
