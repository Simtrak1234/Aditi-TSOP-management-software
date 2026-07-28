import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      if (user.role === 'team_manager') {
        navigate('/team-panel', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [user, navigate]);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login(username, password);
      if (loggedUser && loggedUser.role === 'team_manager') {
        navigate('/team-panel');
      } else {
        navigate('/');
      }
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-slate-50 via-blue-50/20 to-indigo-50/30 p-4 relative overflow-hidden">
      {/* Background blobs for premium glassmorphic feel */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-400/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-400/10 rounded-full blur-3xl animate-pulse delay-1000" />

      <div className="w-full max-w-md bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-8 shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="px-6 py-2.5 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl mx-auto mb-4 inline-flex items-center justify-center shadow-lg transform hover:scale-105 transition-transform duration-300">
            <span className="text-white text-2xl font-extrabold tracking-wider">Adore</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Welcome to TeamTrak Portal</h1>
          <p className="text-sm text-slate-500 mt-1">Adore India Team Operations</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl px-4 py-3 mb-6 transition-all duration-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              required
              className="w-full bg-slate-50/80 border border-slate-200/80 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              className="w-full bg-slate-50/80 border border-slate-200/80 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2 transform active:scale-[0.98] mt-2"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200/60 text-center flex flex-col gap-2">
          <p className="text-xs text-slate-600 font-medium">
            New Team Manager?{' '}
            <Link to="/register" className="text-blue-600 hover:underline font-semibold ml-1">
              Create an Account
            </Link>
          </p>
          <p className="text-[11px] text-slate-400">
            For Administrator access, contact the system superadmin.
          </p>
        </div>
      </div>
    </div>
  );
}

