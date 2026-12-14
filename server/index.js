// index.js - starting point of the backend.
// It connects to MongoDB, sets up Express, and plugs in our routes.

require('dotenv').config();          // reads the .env file into process.env
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const groupRoutes = require('./routes/groups');

const app = express();

app.use(cors());                     // lets the React app (another port/domain) call this API
app.use(express.json());             // turns JSON request bodies into req.body

// A simple "is the server alive?" route. Open http://localhost:5000 to check.
app.get('/', (req, res) => {
  res.json({ message: 'SplitNest API is running' });
});

app.use('/api/auth', authRoutes);    // register, login, profile
app.use('/api/groups', groupRoutes); // groups, expenses, balances, settlements

// If any route throws an error, send a clean JSON message instead of crashing.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
