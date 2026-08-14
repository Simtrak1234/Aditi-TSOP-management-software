require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Team = require('./models/Team');
const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tsop';

async function seedUsers() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        const teams = await Team.find();
        if (teams.length === 0) {
            console.log('⚠️  No teams found. Run seed.js first.');
            process.exit(1);
        }

        const aurora  = teams.find(t => t.name === 'Aurora');
        const jupiter = teams.find(t => t.name === 'Jupiter');
        const rays    = teams.find(t => t.name === 'Rays');
        const saturn  = teams.find(t => t.name === 'Saturn');
        const venus   = teams.find(t => t.name === 'Venus');

        // Wipe existing users
        try {
            await mongoose.connection.db.dropCollection('users');
            console.log('🗑️  Dropped legacy users collection');
        } catch {
            await User.deleteMany({});
            console.log('🗑️  Cleared existing users');
        }

        const superPwd   = await bcrypt.hash('superadmin123', 10);
        const adminPwd   = await bcrypt.hash('admin123', 10);
        const managerPwd = await bcrypt.hash('manager123', 10);

        // ── Superadmin ────────────────────────────────────────────────
        await User.create({ username: 'superadmin', password: superPwd, role: 'superadmin', teams: [] });
        console.log('👑 Created superadmin  → superadmin / superadmin123');

        // ── Admin ─────────────────────────────────────────────────────
        await User.create({ username: 'admin', password: adminPwd, role: 'admin', teams: [] });
        console.log('🔑 Created admin       → admin / admin123');

        // ── Team Managers ─────────────────────────────────────────────
        const m1Teams = [aurora?._id, jupiter?._id].filter(Boolean);
        await User.create({ username: 'manager1', password: managerPwd, role: 'team_manager', teams: m1Teams });
        console.log(`👤 Created manager1    → manager1 / manager123  (${[aurora?.name, jupiter?.name].filter(Boolean).join(', ')})`);

        const m2Teams = [rays?._id, saturn?._id, venus?._id].filter(Boolean);
        await User.create({ username: 'manager2', password: managerPwd, role: 'team_manager', teams: m2Teams });
        console.log(`👤 Created manager2    → manager2 / manager123  (${[rays?.name, saturn?.name, venus?.name].filter(Boolean).join(', ')})`);

        console.log('\n🎉 User seeding complete!');
    } catch (err) {
        console.error('❌ Seeding failed:', err.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected');
    }
}

seedUsers();