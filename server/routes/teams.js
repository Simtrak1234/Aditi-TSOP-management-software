const express = require('express');
const router = express.Router();
const Team = require('../models/Team');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

const ELEVATED_ROLES = ['superadmin', 'admin'];

// Helper: check if user has access to a specific team
// superadmin + admin → always allowed
// team_manager      → must be assigned to that team (checked live from DB)
const checkTeamAccess = async (req, res, next) => {
    if (ELEVATED_ROLES.includes(req.user.role)) {
        return next();
    }
    const teamId = req.params.id || req.params.teamId;
    try {
        const dbUser = await User.findById(req.user.id);
        if (!dbUser) return res.status(401).json({ message: 'User not found' });
        const userTeams = dbUser.teams.map(id => id.toString());
        if (dbUser.role === 'team_manager' && userTeams.includes(teamId)) {
            req.user.teams = userTeams; // keep in-sync for downstream handlers
            return next();
        }
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
    return res.status(403).json({ message: 'Forbidden: You do not have access to this team' });
};

// GET /api/teams — superadmin/admin: all; team_manager: assigned only
router.get('/', authenticate, async (req, res) => {
    try {
        let filter = {};
        if (!ELEVATED_ROLES.includes(req.user.role)) {
            const dbUser = await User.findById(req.user.id);
            if (!dbUser) return res.status(401).json({ message: 'User not found' });
            filter = { _id: { $in: dbUser.teams } };
        }
        const teams = await Team.find(filter).sort({ createdAt: 1 });
        res.json(teams);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/teams/:id
router.get('/:id', authenticate, checkTeamAccess, async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        res.json(team);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/teams — superadmin or admin only
router.post('/', authenticate, authorize(ELEVATED_ROLES), async (req, res) => {
    try {
        const team = new Team(req.body);
        const saved = await team.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/teams/:id — team_manager cannot change name/domain
router.put('/:id', authenticate, checkTeamAccess, async (req, res) => {
    try {
        if (req.user.role === 'team_manager') {
            delete req.body.name;
            delete req.body.domain;
        }
        const updated = await Team.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });
        if (!updated) return res.status(404).json({ message: 'Team not found' });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/teams/:id — superadmin only
router.delete('/:id', authenticate, authorize(['superadmin']), async (req, res) => {
    try {
        const deleted = await Team.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ message: 'Team not found' });
        res.json({ message: 'Team deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/teams/:id/meetings
router.post('/:id/meetings', authenticate, checkTeamAccess, async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        team.meetings.push(req.body);
        const saved = await team.save();
        res.status(201).json(saved);
    } catch (err) {
        console.error('POST /api/teams/:id/meetings error:', err);
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/teams/:id/meetings/:meetingId
router.put('/:id/meetings/:meetingId', authenticate, checkTeamAccess, async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        const meeting = team.meetings.id(req.params.meetingId);
        if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
        meeting.set(req.body);
        const saved = await team.save();
        res.json(saved);
    } catch (err) {
        console.error('Error in PUT meeting:', err);
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/teams/:id/meetings/:meetingId
router.delete('/:id/meetings/:meetingId', authenticate, checkTeamAccess, async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        team.meetings.pull(req.params.meetingId);
        const saved = await team.save();
        res.json(saved);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;