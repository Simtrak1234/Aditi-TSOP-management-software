const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate, authorize, JWT_SECRET } = require('../middleware/auth');

// Roles that can manage other users
const MANAGER_ROLES = ['superadmin', 'admin'];
// Roles that have full system access (same as admin panel access)
const ELEVATED_ROLES = ['superadmin', 'admin'];

// ─── POST /api/auth/login ─────────────────────────────────────────
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        const user = await User.findOne({ username: username.toLowerCase().trim() }).populate('teams');
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const payload = {
            id: user._id,
            username: user.username,
            role: user.role,
            teams: user.teams.map(t => t._id.toString()),
        };

        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            token,
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                teams: user.teams,
            }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── POST /api/auth/register — public self-registration ───────────
// New accounts always get role = 'team_manager' (pending team assignment by admin)
router.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        const cleanUsername = username.toLowerCase().trim();
        if (cleanUsername.length < 3) {
            return res.status(400).json({ message: 'Username must be at least 3 characters' });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const existing = await User.findOne({ username: cleanUsername });
        if (existing) {
            return res.status(400).json({ message: 'Username is already taken' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            username: cleanUsername,
            password: hashedPassword,
            role: 'team_manager',
            teams: [],
        });

        const payload = {
            id: user._id,
            username: user.username,
            role: user.role,
            teams: [],
        };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

        res.status(201).json({
            token,
            user: { id: user._id, username: user.username, role: user.role, teams: [] }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── GET /api/auth/me ─────────────────────────────────────────────
router.get('/me', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password').populate('teams');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── GET /api/auth/users — list users ────────────────────────────
// superadmin sees everyone; admin sees only admin + team_manager (not superadmin)
router.get('/users', authenticate, authorize(MANAGER_ROLES), async (req, res) => {
    try {
        let filter = {};
        if (req.user.role === 'admin') {
            // Admins cannot see superadmin accounts
            filter = { role: { $in: ['admin', 'team_manager'] } };
        }
        const users = await User.find(filter).select('-password').populate('teams');
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── POST /api/auth/users — create user ──────────────────────────
router.post('/users', authenticate, authorize(MANAGER_ROLES), async (req, res) => {
    try {
        const { username, password, role, teams } = req.body;
        if (!username || !password || !role) {
            return res.status(400).json({ message: 'Username, password and role are required' });
        }

        // Only superadmin can create another superadmin
        if (role === 'superadmin' && req.user.role !== 'superadmin') {
            return res.status(403).json({ message: 'Only a superadmin can create another superadmin' });
        }

        const cleanUsername = username.toLowerCase().trim();
        const existing = await User.findOne({ username: cleanUsername });
        if (existing) {
            return res.status(400).json({ message: 'Username is already taken' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            username: cleanUsername,
            password: hashedPassword,
            role,
            teams: role === 'team_manager' ? (teams || []) : [],
        });

        const populated = await User.findById(user._id).select('-password').populate('teams');
        res.status(201).json(populated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// ─── PUT /api/auth/users/:id — update user ───────────────────────
router.put('/users/:id', authenticate, async (req, res) => {
    try {
        const { username, password, role, teams } = req.body;

        // Check self-edit vs manager privilege
        const isSelf = req.user.id === req.params.id;
        const isElevated = MANAGER_ROLES.includes(req.user.role);

        if (!isSelf && !isElevated) {
            return res.status(403).json({ message: 'Insufficient permissions to edit this user' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        // Restrictions for editing other users
        if (!isSelf) {
            // Admin cannot edit superadmin accounts
            if (user.role === 'superadmin' && req.user.role !== 'superadmin') {
                return res.status(403).json({ message: 'Insufficient permissions to edit this user' });
            }

            // Admin cannot assign superadmin role
            if (role === 'superadmin' && req.user.role !== 'superadmin') {
                return res.status(403).json({ message: 'Only a superadmin can assign the superadmin role' });
            }
        }

        // Self editing restriction: cannot change own role or assigned teams
        if (isSelf) {
            if (role && role !== user.role) {
                return res.status(403).json({ message: 'You cannot change your own role' });
            }
            if (teams) {
                return res.status(403).json({ message: 'You cannot modify your own assigned teams' });
            }
        }

        if (username) {
            const cleanUsername = username.toLowerCase().trim();
            const existing = await User.findOne({ username: cleanUsername });
            if (existing && existing._id.toString() !== req.params.id) {
                return res.status(400).json({ message: 'Username is already taken' });
            }
            user.username = cleanUsername;
        }

        if (password) {
            user.password = await bcrypt.hash(password, 10);
        }

        // Role & teams updates only allowed for managers editing others
        if (!isSelf) {
            if (role) {
                user.role = role;
            }
            // Teams only applicable to team_manager
            if (role === 'team_manager' || (!role && user.role === 'team_manager')) {
                user.teams = teams || user.teams;
            } else if (role && role !== 'team_manager') {
                user.teams = [];
            }
        }

        await user.save();
        const populated = await User.findById(user._id).select('-password').populate('teams');
        res.json(populated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// ─── DELETE /api/auth/users/:id — delete user ────────────────────
router.delete('/users/:id', authenticate, authorize(MANAGER_ROLES), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        // Admin cannot delete superadmin accounts
        if (user.role === 'superadmin' && req.user.role !== 'superadmin') {
            return res.status(403).json({ message: 'Insufficient permissions to delete this user' });
        }

        // Cannot delete the last superadmin
        if (user.role === 'superadmin') {
            const superAdminCount = await User.countDocuments({ role: 'superadmin' });
            if (superAdminCount <= 1) {
                return res.status(400).json({ message: 'Cannot delete the last superadmin account' });
            }
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─── POST /api/auth/init — bootstrap first superadmin ────────────
// Only works when database has zero users
router.post('/init', async (req, res) => {
    try {
        const count = await User.countDocuments();
        if (count > 0) {
            return res.status(400).json({ message: 'Database already has users' });
        }

        const hashedPassword = await bcrypt.hash('superadmin123', 10);
        const admin = await User.create({
            username: 'superadmin',
            password: hashedPassword,
            role: 'superadmin',
            teams: [],
        });

        res.status(201).json({
            message: 'Superadmin created. Login with superadmin / superadmin123',
            user: { username: admin.username, role: admin.role },
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;