import { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function ProfileModal({ onClose }) {
  const { user, setUser } = useAuth();
  const [username, setUsername] = useState(user ? user.username : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!username.trim()) {
      setError('Username is required');
      return;
    }
    if (password && password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        username: username.trim(),
      };
      if (password) {
        payload.password = password;
      }

      // Update current user account
      const { data } = await api.put(`/api/auth/users/${user.id || user._id}`, payload);
      
      // Update global context state (data contains populated user object without password)
      setUser(data);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="card w-full max-w-md p-6 bg-white shadow-xl rounded-xl border border-surface-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between mb-4 border-b border-surface-100 pb-3">
          <h2 className="text-base font-bold text-surface-900">Account Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-surface-400 hover:text-surface-600 transition-colors text-sm font-semibold p-1"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2.5 mb-4 font-semibold">
            ✓ Account updated successfully! Closing...
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-surface-600 mb-1">Username</label>
            <input
              type="text"
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={saving || success}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-600 mb-1">
              New Password <span className="text-surface-400 font-normal">(Leave blank to keep current)</span>
            </label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              disabled={saving || success}
            />
          </div>

          {password && (
            <div>
              <label className="block text-xs font-semibold text-surface-600 mb-1">Confirm New Password</label>
              <input
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={saving || success}
              />
            </div>
          )}

          <div className="flex gap-2 pt-2 border-t border-surface-100 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={saving || success}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || success}
              className="btn-primary flex-1"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
