import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConstraintProvider } from './context/ConstraintContext';
import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import TeamAdminPage from './pages/TeamAdminPage.jsx';
import TeamDashboardPage from './pages/TeamDashboardPage.jsx';
import MeetingDetailPage from './pages/MeetingDetailPage';


function App() {
  return (
    <ConstraintProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/admin" element={<AdminPanel />} />
            <Route path="/teams/:teamId/meetings/:meetingId" element={<MeetingDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/admin/teams/:teamId" element={<TeamAdminPage />} />
            <Route path="/teams/:teamId" element={<TeamDashboardPage />} />
        </Routes>
      </BrowserRouter>
    </ConstraintProvider>
  );
}

export default App;
