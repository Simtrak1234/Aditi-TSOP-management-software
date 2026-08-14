import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { enrichTeams, sortTeams } from '../utils/scoring';
import SummaryBar from '../components/SummaryBar';
import TeamCard from '../components/TeamCard';
import { useConstraints } from '../context/ConstraintContext';
import { useAuth, ROLE_LABELS, ROLE_COLORS } from '../context/AuthContext';
import ProfileModal from '../components/ProfileModal';

export default function Dashboard() {
    const { constraints } = useConstraints();
    const { user, logout, isAdmin, isTeamManager } = useAuth();
    const navigate = useNavigate();

    const [teams, setTeams] = useState([]);
    const [allParams, setAllParams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showProfileModal, setShowProfileModal] = useState(false);

    // If team manager, redirect to team panel directly
    useEffect(() => {
        if (user && user.role === 'team_manager') {
            navigate('/team-panel', { replace: true });
        }
    }, [user, navigate]);

    // Fetch parameters
    useEffect(() => {
        api.get('/api/parameters?enabled=true')
            .then(({ data }) => setAllParams(data))
            .catch(() => {});
    }, []);

    // Fetch teams once
    useEffect(() => {
        const fetchTeams = async () => {
            try {
                const { data } = await api.get('/api/teams');
                setTeams(data);
            } catch (err) {
                setError('Failed to load teams. Is the server running?');
            } finally {
                setLoading(false);
            }
        };
        fetchTeams();
    }, []);

    // Re-score and sort whenever teams or constraints change
    const scoredTeams = sortTeams(enrichTeams(teams, constraints));

    return (
        <div className="min-h-screen bg-surface-50">
            {/* Top Nav */}
            <header className="bg-white border-b border-surface-200 sticky top-0 z-30 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 min-h-[3.5rem] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <div className="px-2.5 py-1 bg-surface-800 rounded-lg flex items-center justify-center shrink-0">
                            <span className="text-white text-xs font-bold tracking-wider">Adore</span>
                        </div>
                        <span className="font-bold text-surface-900 text-sm shrink-0">Team Manager</span>
                        {user && (
                            <span className={`text-xs border px-2.5 py-0.5 rounded-full font-medium shrink-0 ${ROLE_COLORS[user.role] || 'bg-surface-100 text-surface-600 border-surface-200'}`}>
                {user.username} · {ROLE_LABELS[user.role] ?? user.role}
              </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {isAdmin ? (
                            <Link
                                to="/admin"
                                id="admin-link"
                                className="btn-secondary text-xs px-3 py-1.5"
                            >
                                ⚙ Admin Panel
                            </Link>
                        ) : isTeamManager ? (
                            <Link
                                to="/team-panel"
                                id="team-panel-link"
                                className="btn-secondary text-xs px-3 py-1.5"
                            >
                                ⚙ Team Panel
                            </Link>
                        ) : null}
                        {user && (
                            <>
                                <button
                                    onClick={() => setShowProfileModal(true)}
                                    id="edit-profile-btn"
                                    className="text-xs font-semibold text-surface-600 hover:text-surface-900 px-3 py-1.5 rounded-lg hover:bg-surface-100 transition-colors"
                                >
                                    Edit Profile
                                </button>
                                <button
                                    onClick={logout}
                                    id="logout-btn"
                                    className="text-xs font-semibold text-red-500 hover:text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-50/50 transition-colors"
                                >
                                    Sign Out
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {showProfileModal && (
                <ProfileModal onClose={() => setShowProfileModal(false)} />
            )}

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Page Title */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-surface-900">Team Overview</h1>
                    <p className="text-sm text-surface-500 mt-1">
                        Sorted by priority — Red → Amber → Green, then by completion % (lowest first).
                    </p>
                </div>

                {/* Loading / Error */}
                {loading && (
                    <div className="flex items-center justify-center py-24">
                        <div className="animate-spin w-8 h-8 border-4 border-surface-200 border-t-surface-700 rounded-full" />
                    </div>
                )}

                {error && (
                    <div className="card bg-red-50 border border-red-200 p-4 text-red-700 text-sm mb-6">
                        {error}
                    </div>
                )}

                {!loading && !error && (
                    <>
                        {/* Summary Bar */}
                        <SummaryBar teams={scoredTeams} />

                        {/* Team Accordion List */}
                        {scoredTeams.length === 0 ? (
                            <div className="card p-12 text-center text-surface-400">
                                <p className="text-lg font-medium">No teams found.</p>
                                <p className="text-sm mt-1">Go to the Admin Panel to add teams.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {scoredTeams.map((team) => (
                                    <TeamCard key={team._id} team={team} allParams={allParams} />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}