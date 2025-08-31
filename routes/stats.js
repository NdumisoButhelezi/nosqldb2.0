/**
 * Stats routes
 * Handles project analytics and statistics
 */

const express = require('express');
const router = express.Router();
const { validateApiKey } = require('../middleware/auth');

// Get project stats
router.get('/stats', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const db = req.app.locals.db;
    await db.read();
    
    // Get all stats for this project
    const stats = db.data.stats.filter(s => s.projectId === project.id);
    
    // Count registrations and logins
    const registrations = stats.filter(s => s.type === 'register').length;
    const logins = stats.filter(s => s.type === 'login').length;
    
    // Count unique users
    const users = db.data.users.filter(u => u.projectId === project.id).length;
    
    // Get stats by day for the last 30 days
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const dailyStats = stats
      .filter(s => new Date(s.timestamp) >= thirtyDaysAgo)
      .reduce((acc, stat) => {
        const date = new Date(stat.timestamp).toISOString().split('T')[0];
        
        if (!acc[date]) {
          acc[date] = { registrations: 0, logins: 0 };
        }
        
        if (stat.type === 'register') {
          acc[date].registrations += 1;
        } else if (stat.type === 'login') {
          acc[date].logins += 1;
        }
        
        return acc;
      }, {});
    
    // Convert to array for easier consumption
    const dailyStatsArray = Object.entries(dailyStats).map(([date, data]) => ({
      date,
      ...data
    }));
    
    res.json({
      overview: {
        totalUsers: users,
        totalRegistrations: registrations,
        totalLogins: logins
      },
      dailyStats: dailyStatsArray
    });
  } catch (error) {
    next(error);
  }
});

// Get detailed user activity
router.get('/activity', validateApiKey, async (req, res, next) => {
  try {
    const { project } = req;
    const { userId, limit = 100, offset = 0, type } = req.query;
    
    const db = req.app.locals.db;
    await db.read();
    
    // Filter stats for this project
    let stats = db.data.stats.filter(s => s.projectId === project.id);
    
    // Apply filters if provided
    if (userId) {
      stats = stats.filter(s => s.userId === userId);
    }
    
    if (type) {
      stats = stats.filter(s => s.type === type);
    }
    
    // Sort by timestamp (newest first)
    stats.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Apply pagination
    const paginatedStats = stats.slice(offset, offset + limit);
    
    res.json({
      total: stats.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
      activities: paginatedStats
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
