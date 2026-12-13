// middleware/auth.js - protects routes so only logged-in users can use them.
// The React app sends the token in a header:  Authorization: Bearer <token>
const jwt = require('jsonwebtoken');

module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in first' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET); // throws if fake or expired
    req.userId = payload.userId; // now every protected route knows who is calling
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
};
