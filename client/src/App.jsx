import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { ConstraintProvider } from './context/ConstraintContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import TeamAdminPage from './pages/TeamAdminPage';
import TeamDashboardPage from './pages/TeamDashboardPage';
import Login from './pages/Login';
import Register from './pages/Register';
import MeetingDetailPage from './pages/MeetingDetailPage';


// ── Shared loading spinner ────────────────────────────────────────
function Spinner() {
    return (
        <div className="min-h-screen bg-surface-50 flex items-center justify-center">
            <div className="animate-spin w-6 h-6 border-4 border-surface-200 border-t-surface-700 rounded-full" />
        </div>
    );
}

// ── Any authenticated user ────────────────────────────────────────
function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <Spinner />;
    return user ? children : <Navigate to="/login" replace />;
}

// ── superadmin OR admin only ──────────────────────────────────────
function AdminRoute({ children }) {
    const { user, loading, isAdmin } = useAuth();
    if (loading) return <Spinner />;
    if (!user) return <Navigate to="/login" replace />;
    return isAdmin ? children : <Navigate to="/" replace />;
}

// ── superadmin, admin, or a team_manager assigned to that team ────
function TeamAccessRoute({ children }) {
    const { user, loading, isAdmin } = useAuth();
    const { teamId } = useParams();
    if (loading) return <Spinner />;
    if (!user) return <Navigate to="/login" replace />;
    const hasAccess =
        isAdmin ||
        (user.teams && user.teams.some(t => (t._id || t) === teamId));
    return hasAccess ? children : <Navigate to="/" replace />;
}

function App() {
    return (
        <AuthProvider>
            <ConstraintProvider>
                <BrowserRouter>
                    <Routes>
                        {/* Public */}
                        <Route path="/login"    element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        {/* Authenticated */}
                        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                        <Route path="/teams/:teamId/meetings/:meetingId" element={<MeetingDetailPage />} />

                        {/* Admin panel — superadmin + admin */}
                        <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />

                        {/* Team panel — team_manager / admin / superadmin */}
                        <Route path="/team-panel" element={<ProtectedRoute><AdminPanel isTeamPanel={true} /></ProtectedRoute>} />

                        {/* Team pages — team_manager (own teams) + superadmin/admin */}
                        <Route path="/admin/teams/:teamId" element={<TeamAccessRoute><TeamAdminPage /></TeamAccessRoute>} />
                        <Route path="/teams/:teamId"       element={<TeamAccessRoute><TeamDashboardPage /></TeamAccessRoute>} />

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </BrowserRouter>
            </ConstraintProvider>
        </AuthProvider>
    );
}

export default App;