const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

// Get logged-in auditors (active within the last hour and isActive = true)
router.get('/logged-in', authMiddleware, async (req, res) => {
  try {
    const auditors = await User.find({
      role: 'auditor',
      isActive: true
    }).select('username _id');
    res.json(auditors.map(user => ({ id: user._id.toString(), username: user.username })));
  } catch (error) {
    console.error('Error fetching auditors:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get logged-in contractors
router.get('/logged-in-contractors', authMiddleware, async (req, res) => {
  try {
    const loggedInContractors = await User.find({ role: 'contractor', isActive: true });
    const contractors = loggedInContractors.map(user => ({
      id: user._id.toString(),
      name: user.username,
      expertise: user.expertise || 'N/A',
      rating: user.rating || 0,
      status: 'available',
      proposal: null
    }));
    res.json(contractors);
  } catch (error) {
    console.error('Error fetching contractors:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;