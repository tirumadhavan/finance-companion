const express = require('express');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/me
 * Returns minimal safe user information for authenticated caller.
 */
router.get('/me', authenticateToken, async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.userId,
      email: req.userEmail,
      role: req.userRole,
    }
  });
});

module.exports = router;
