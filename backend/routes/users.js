const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

// Middleware to ensure only auditors can access
const ensureAuditor = (req, res, next) => {
  if (req.user && req.user.role === 'auditor') {
    return next();
  }
  return res.status(403).json({ message: 'Access denied. Auditor role required.' });
};

// GET /api/users?role=client&includeInactive=true
router.get('/', authMiddleware, ensureAuditor, async (req, res) => {
  try {
    const { role, includeInactive } = req.query;

    // Validate role parameter
    if (role && role !== 'client') {
      return res.status(400).json({ message: 'Invalid role parameter. Only "client" is supported.' });
    }

    // Build query
    const query = { role: 'client' };
    if (includeInactive !== 'true') {
      query.isActive = true;
    }

    // Fetch clients, selecting only id, username, role
    const clients = await User.find(query, 'id username role isActive')
      .lean()
      .exec();

    // Log for debugging
    console.log('Fetched clients:', clients);

    // Map to match frontend User interface
    const response = clients.map(client => ({
      id: client._id.toString(),
      username: client.username,
      role: client.role,
      isActive: client.isActive
    }));

    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching clients:', error.message);
    res.status(500).json({ message: 'Server error while fetching clients.' });
  }
});

// GET /api/users/:id
router.get('/:id', authMiddleware, ensureAuditor, async (req, res) => {
  try {
    const user = await User.findById(req.params.id, 'id username role isActive')
      .lean()
      .exec();
    if (!user || user.role !== 'client') {
      return res.status(404).json({ message: 'Client not found' });
    }
    res.status(200).json({
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      isActive: user.isActive
    });
  } catch (error) {
    console.error('Error fetching client details:', error.message);
    res.status(500).json({ message: 'Server error while fetching client details.' });
  }
});

module.exports = router;