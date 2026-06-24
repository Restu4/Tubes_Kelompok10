const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const teamRoutes = require('./routes/teams');
const groupRoutes = require('./routes/groups');
const matchRoutes = require('./routes/matches');
const standingRoutes = require('./routes/standings');
const tournamentRoutes = require('./routes/tournament');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api', authRoutes);
app.use('/api', teamRoutes);
app.use('/api', groupRoutes);
app.use('/api', matchRoutes);
app.use('/api', standingRoutes);
app.use('/api', tournamentRoutes);

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`World Cup Simulator running on http://localhost:${PORT}`);
});
