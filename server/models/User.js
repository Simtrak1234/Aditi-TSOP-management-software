const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, unique: true, trim: true, lowercase: true },
        password: { type: String, required: true },
        // superadmin — full system control
        // admin      — manage teams, meetings, parameters, users (cannot touch superadmins)
        // team_manager — can only view/edit their assigned teams
        role: { type: String, enum: ['superadmin', 'admin', 'team_manager'], required: true },
        // Only populated for 'team_manager' role
        teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
    },
    { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);