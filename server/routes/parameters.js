const express = require('express');
const router  = express.Router();
const Parameter = require('../models/Parameter');
const { authenticate, authorize } = require('../middleware/auth');

const ELEVATED_ROLES = ['superadmin', 'admin'];

// GET /api/parameters — list all (optionally filter enabled only)
router.get('/', authenticate, async (req, res) => {
    try {
        const filter = req.query.enabled === 'true' ? { enabled: true } : {};
        const params = await Parameter.find(filter).sort({ order: 1, createdAt: 1 });
        res.json(params);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/parameters — create
router.post('/', authenticate, async (req, res) => {
    try {
        const isElevated = ['superadmin', 'admin'].includes(req.user.role);
        const isManager = req.user.role === 'team_manager';

        if (!isElevated && !isManager) {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        if (isManager) {
            const teams = req.body.teams || [];
            if (teams.length === 0) {
                return res.status(403).json({ message: 'Team managers can only create team-specific parameters' });
            }
            const userTeams = req.user.teams || [];
            const hasUnauthorizedTeam = teams.some(t => !userTeams.includes(t.toString()));
            if (hasUnauthorizedTeam) {
                return res.status(403).json({ message: 'You can only assign parameters to teams you manage' });
            }
            req.body.domains = []; // Clear domains
        }

        const name = req.body.name?.trim();
        if (!name) {
            return res.status(400).json({ message: 'Name is required' });
        }
        const escapedName = name.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
        const existing = await Parameter.findOne({
            name: { $regex: new RegExp('^' + escapedName + '$', 'i') }
        });
        if (existing) {
            return res.status(400).json({ message: 'A parameter with this name already exists' });
        }

        const last = await Parameter.findOne().sort({ order: -1 });
        req.body.order = last ? last.order + 1 : 0;
        req.body.name = name;
        const param = await Parameter.create(req.body);
        res.status(201).json(param);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/parameters/reorder — bulk reorder (elevated roles only)
router.put('/reorder', authenticate, authorize(ELEVATED_ROLES), async (req, res) => {
    try {
        const ops = (req.body || []).map(({ _id, order }) =>
            Parameter.findByIdAndUpdate(_id, { order })
        );
        await Promise.all(ops);
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT /api/parameters/:id — update
router.put('/:id', authenticate, async (req, res) => {
    try {
        const isElevated = ['superadmin', 'admin'].includes(req.user.role);
        const isManager = req.user.role === 'team_manager';

        if (!isElevated && !isManager) {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        const param = await Parameter.findById(req.params.id);
        if (!param) return res.status(404).json({ message: 'Parameter not found' });

        if (isManager) {
            if (!param.teams || param.teams.length === 0) {
                return res.status(403).json({ message: 'You cannot modify global parameters' });
            }
            const userTeams = req.user.teams || [];
            const isParamManaged = param.teams.every(t => userTeams.includes(t.toString()));
            if (!isParamManaged) {
                return res.status(403).json({ message: 'You do not have permission to edit this parameter' });
            }

            if (req.body.teams) {
                if (req.body.teams.length === 0) {
                    return res.status(403).json({ message: 'Team managers cannot convert parameters to global' });
                }
                const hasUnauthorizedTeam = req.body.teams.some(t => !userTeams.includes(t.toString()));
                if (hasUnauthorizedTeam) {
                    return res.status(403).json({ message: 'You can only assign parameters to teams you manage' });
                }
            }
            req.body.domains = [];
        }

        const name = req.body.name?.trim();
        if (name) {
            const escapedName = name.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
            const existing = await Parameter.findOne({
                _id: { $ne: req.params.id },
                name: { $regex: new RegExp('^' + escapedName + '$', 'i') }
            });
            if (existing) {
                return res.status(400).json({ message: 'A parameter with this name already exists' });
            }
            req.body.name = name;
        }
        const updated = await Parameter.findByIdAndUpdate(req.params.id, req.body, {
            new: true, runValidators: true,
        });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE /api/parameters/:id
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const isElevated = ['superadmin', 'admin'].includes(req.user.role);
        const isManager = req.user.role === 'team_manager';

        if (!isElevated && !isManager) {
            return res.status(403).json({ message: 'Insufficient permissions' });
        }

        const param = await Parameter.findById(req.params.id);
        if (!param) return res.status(404).json({ message: 'Parameter not found' });

        if (isManager) {
            if (!param.teams || param.teams.length === 0) {
                return res.status(403).json({ message: 'You cannot delete global parameters' });
            }
            const userTeams = req.user.teams || [];
            const isParamManaged = param.teams.every(t => userTeams.includes(t.toString()));
            if (!isParamManaged) {
                return res.status(403).json({ message: 'You do not have permission to delete this parameter' });
            }
        }

        await Parameter.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;