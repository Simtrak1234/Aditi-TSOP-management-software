import { useState, useEffect } from 'react';
import api from '../api';
import ParameterConfigModal from './ParameterConfigModal';
import { exportParametersConfigCSV } from '../utils/csvExporter';

export default function TeamParametersModal({ teamId, teamName, teamDomain, onClose }) {
  const [params, setParams] = useState([]);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeParamModal, setActiveParamModal] = useState(null); // null | 'add' | param object

  const fetchParamsAndTeam = async () => {
    setLoading(true);
    try {
      const [{ data: paramsData }, { data: teamData }] = await Promise.all([
        api.get('/api/parameters'),
        api.get(`/api/teams/${teamId}`)
      ]);
      setParams(paramsData);
      setTeam(teamData);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || 'Failed to load team parameters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParamsAndTeam();
  }, [teamId]);

  // Filter params applicable to this team
  const teamParams = params.filter(p => {
    const isGlobal = (!p.teams || p.teams.length === 0) && (!p.domains || p.domains.length === 0);
    const isThisTeam = p.teams && p.teams.some(tid => String(tid) === String(teamId));
    const isThisDomain = teamDomain && p.domains && p.domains.includes(teamDomain);
    return isGlobal || isThisTeam || isThisDomain;
  });

  const handleDelete = async (paramId) => {
    if (!confirm('Are you sure you want to delete this parameter?')) return;
    try {
      await api.delete(`/api/parameters/${paramId}`);
      fetchParamsAndTeam();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to delete parameter');
    }
  };

  const handleToggleEnabled = async (param) => {
    try {
      await api.put(`/api/parameters/${param._id}`, { enabled: !param.enabled });
      fetchParamsAndTeam();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to toggle parameter status');
    }
  };

  const handleTogglePaused = async (paramId) => {
    if (!team) return;
    try {
      const paused = team.pausedParameters || [];
      let nextPaused;
      if (paused.some(id => String(id) === String(paramId))) {
        nextPaused = paused.filter(id => String(id) !== String(paramId));
      } else {
        nextPaused = [...paused, paramId];
      }
      await api.put(`/api/teams/${teamId}`, { pausedParameters: nextPaused });
      fetchParamsAndTeam();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to toggle parameter pause status');
    }
  };

  const handleSaveParam = async (form) => {
    try {
      if (activeParamModal && activeParamModal._id) {
        await api.put(`/api/parameters/${activeParamModal._id}`, form);
      } else {
        await api.post('/api/parameters', form);
      }
      fetchParamsAndTeam();
      setActiveParamModal(null);
    } catch (err) {
      throw err;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 py-6">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-200">
          <div>
            <h2 className="text-base font-bold text-surface-900">Manage Team Parameters</h2>
            <p className="text-xs text-surface-500 mt-0.5">Configure custom metrics for <strong>{teamName}</strong></p>
          </div>
          <button onClick={onClose} className="text-surface-400 hover:text-surface-600 p-1.5 rounded-full hover:bg-surface-100">✕</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
          {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-surface-500">Applicable Parameters</span>
            <div className="flex gap-2">
              <button
                onClick={() => exportParametersConfigCSV(teamParams, `${teamName}_Parameters`)}
                className="btn-secondary text-xs py-1 px-3 flex items-center gap-1"
                title="Export Parameter Config CSV"
              >
                📥 Export CSV
              </button>
              <button
                onClick={() => setActiveParamModal('add')}
                className="btn-primary text-xs py-1 px-3"
              >
                + Add Team Parameter
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-surface-400 gap-2">
              <div className="w-4 h-4 border-2 border-surface-200 border-t-surface-600 rounded-full animate-spin" />
              Loading team parameters...
            </div>
          ) : teamParams.length === 0 ? (
            <div className="text-center py-12 text-sm text-surface-400 border border-dashed border-surface-200 rounded-xl">
              No parameters configured yet.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {teamParams.map((p) => {
                const isTeamSpecific = p.teams && p.teams.some(tid => String(tid) === String(teamId));
                return (
                  <div key={p._id} className="flex items-center justify-between p-3 border border-surface-150 rounded-xl bg-surface-50/50 hover:bg-surface-50 transition-colors">
                    <div className="min-w-0 flex-1 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-surface-800 truncate">{p.name}</span>
                        {!isTeamSpecific ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-surface-100 text-surface-500 border border-surface-250">
                            Global
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 border border-purple-200">
                            Team specific
                          </span>
                        )}
                        {p.required && (
                          <span className="text-[9px] font-semibold px-1 py-0.25 rounded bg-red-50 text-red-600 border border-red-200/50">Required</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-surface-400 italic">
                        <span>Category: {p.category}</span>
                        {p.hint && <span>• Hint: {p.hint}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      {/* Active toggle */}
                      {isTeamSpecific ? (
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <span className="text-[10px] text-surface-500 font-medium">
                            {p.enabled ? 'Active' : 'Inactive'}
                          </span>
                          <input
                            type="checkbox"
                            checked={p.enabled}
                            onChange={() => handleToggleEnabled(p)}
                            className="rounded border-surface-300 text-blue-600 focus:ring-blue-500"
                          />
                        </label>
                      ) : (
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <span className="text-[10px] text-surface-500 font-medium">
                            {team && team.pausedParameters && team.pausedParameters.some(id => String(id) === String(p._id)) ? 'Paused' : 'Active'}
                          </span>
                          <input
                            type="checkbox"
                            checked={!team || !team.pausedParameters || !team.pausedParameters.some(id => String(id) === String(p._id))}
                            onChange={() => handleTogglePaused(p._id)}
                            className="rounded border-surface-300 text-blue-600 focus:ring-blue-500"
                          />
                        </label>
                      )}

                      {isTeamSpecific ? (
                        <div className="flex gap-1">
                          <button
                            onClick={() => setActiveParamModal(p)}
                            className="btn-secondary text-[11px] py-1 px-2.5"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(p._id)}
                            className="btn-danger text-[11px] py-1 px-2.5"
                          >
                            Delete
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-surface-400 font-medium select-none bg-surface-100 py-1 px-2 rounded">
                          Read-Only
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-surface-200 flex justify-end">
          <button onClick={onClose} className="btn-secondary text-sm px-5 py-2">
            Close
          </button>
        </div>
      </div>

      {activeParamModal && (
        <ParameterConfigModal
          param={activeParamModal === 'add' ? null : activeParamModal}
          teams={[{ _id: teamId, name: teamName }]}
          allParams={params}
          fixedTeamId={teamId}
          onClose={() => setActiveParamModal(null)}
          onSave={handleSaveParam}
        />
      )}
    </div>
  );
}
