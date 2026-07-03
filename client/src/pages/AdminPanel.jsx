import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import MeetingDetailsModal from '../components/MeetingDetailsModal';
import ParameterFormSection from '../components/ParameterFormSection';
import ParameterConfigModal from '../components/ParameterConfigModal';

const ADMIN_PASSWORD = 'adore2024';

// ─── Reusable Input ───────────────────────────────────────────────
function Field({ label, id, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-surface-600 mb-1">{label}</label>
      <input id={id} className="input" {...props} />
    </div>
  );
}

function SelectField({ label, id, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-surface-600 mb-1">{label}</label>
      <select
        id={id}
        value={value}
        onChange={onChange}
        className="input"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

const STATUS_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'in progress', label: 'In Progress' },
];
const TAC_OPTIONS = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
];
const DOMAIN_OPTIONS = [
  '', 'Sunshine', 'HR', 'GM', 'Tech', 'GD', 'SMM',
];

const todayISO = () => new Date().toISOString().slice(0, 10);
const currentTimeISO = () => {
  const d = new Date();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const EMPTY_TEAM = { name: '', domain: '' };
const getFreshMeeting = () => ({
  date: todayISO(), time: currentTimeISO(), tm: 'no', tmName: '', dm: 'no', dmName: '', adm: 'no', admName: '',
  tac: 'no', tacName: '',
  members: 1, totalMembers: 1, memberNames: [''], totalMemberNames: [''],
  totalGoal: '', sessionsDone: '', centerFeedbackMeetings: '',
});

// ─── Password Gate ────────────────────────────────────────────────
function PasswordGate({ onUnlock }) {
  const [pwd, setPwd] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (pwd === ADMIN_PASSWORD) {
      onUnlock();
    } else {
      setError('Incorrect password. Try again.');
      setPwd('');
    }
  };

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8 text-center">
        <div className="w-12 h-12 bg-surface-800 rounded-xl mx-auto mb-4 flex items-center justify-center">
          <span className="text-white text-xl">🔒</span>
        </div>
        <h1 className="text-xl font-bold text-surface-900 mb-1">Admin Panel</h1>
        <p className="text-sm text-surface-500 mb-6">TSoP Dashboard — Adore India</p>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <input
            id="admin-password"
            type="password"
            className="input text-center"
            placeholder="Enter admin password"
            value={pwd}
            onChange={(e) => { setPwd(e.target.value); setError(''); }}
            autoFocus
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button type="submit" className="btn-primary py-2.5">Unlock</button>
        </form>
        <Link to="/" className="inline-block mt-4 text-xs text-surface-400 hover:text-surface-600">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

// ─── Team Category Manager ────────────────────────────────────────
// Inline widget rendered inside the expanded team panel
function TeamCategoryManager({ team, onCategoriesUpdated }) {
  const [categories, setCategories] = useState(team.customCategories || []);
  const [newCat, setNewCat] = useState('');
  const [editIdx, setEditIdx] = useState(null); // index being edited
  const [editVal, setEditVal] = useState('');
  const [saving, setSaving] = useState(false);

  const persist = async (cats) => {
    setSaving(true);
    try {
      await api.put(`/api/teams/${team._id}`, { customCategories: cats });
      setCategories(cats);
      onCategoriesUpdated(team._id, cats);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const addCategory = async () => {
    const trimmed = newCat.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    await persist([...categories, trimmed]);
    setNewCat('');
  };

  const deleteCategory = async (idx) => {
    const updated = categories.filter((_, i) => i !== idx);
    await persist(updated);
  };

  const startEdit = (idx) => {
    setEditIdx(idx);
    setEditVal(categories[idx]);
  };

  const commitEdit = async () => {
    const trimmed = editVal.trim();
    if (!trimmed) { setEditIdx(null); return; }
    const updated = categories.map((c, i) => (i === editIdx ? trimmed : c));
    await persist(updated);
    setEditIdx(null);
  };

  return (
    <div className="mt-4 border-t border-surface-100 pt-4">
      <p className="text-xs font-bold text-surface-500 uppercase tracking-wide mb-2">Custom Categories</p>

      {/* Category list */}
      <div className="flex flex-col gap-1.5 mb-3">
        {categories.length === 0 && (
          <p className="text-xs text-surface-400 italic">No custom categories yet.</p>
        )}
        {categories.map((cat, idx) => (
          <div key={idx} className="flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-lg px-3 py-1.5">
            {editIdx === idx ? (
              <>
                <input
                  id={`edit-cat-${team._id}-${idx}`}
                  value={editVal}
                  onChange={e => setEditVal(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditIdx(null); }}
                  className="flex-1 text-xs border border-surface-300 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-surface-400"
                  autoFocus
                />
                <button
                  id={`save-cat-${team._id}-${idx}`}
                  onClick={commitEdit}
                  disabled={saving}
                  className="text-xs font-semibold text-green-700 hover:text-green-900 px-1"
                >Save</button>
                <button onClick={() => setEditIdx(null)} className="text-xs text-surface-400 hover:text-surface-700 px-1">✕</button>
              </>
            ) : (
              <>
                <span className="flex-1 text-xs text-surface-700 font-medium">{cat}</span>
                <button
                  id={`edit-cat-btn-${team._id}-${idx}`}
                  onClick={() => startEdit(idx)}
                  className="text-[10px] text-surface-400 hover:text-surface-700 font-semibold px-1.5 py-0.5 rounded hover:bg-surface-200 transition-colors"
                >Edit</button>
                <button
                  id={`del-cat-${team._id}-${idx}`}
                  onClick={() => deleteCategory(idx)}
                  disabled={saving}
                  className="text-[10px] text-red-400 hover:text-red-600 font-semibold px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors"
                >Del</button>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Add new category */}
      <div className="flex gap-2">
        <input
          id={`new-cat-${team._id}`}
          type="text"
          value={newCat}
          onChange={e => setNewCat(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCategory(); } }}
          placeholder="New category name…"
          className="flex-1 text-xs border border-surface-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-surface-400"
        />
        <button
          id={`add-cat-${team._id}`}
          type="button"
          onClick={addCategory}
          disabled={saving || !newCat.trim()}
          className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-50"
        >+ Add</button>
      </div>
    </div>
  );
}

// ─── Team Meetings Table ──────────────────────────────────────────
function TeamMeetingsTable({ team, onEdit }) {
  const [showAll, setShowAll] = useState(false);
  const DEFAULT_VISIBLE = 3;

  const sortedMeetings = useMemo(() => {
    return [...(team.meetings || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [team.meetings]);

  const visibleMeetings = showAll ? sortedMeetings : sortedMeetings.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = sortedMeetings.length - DEFAULT_VISIBLE;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-lg border border-surface-200">
        <table className="w-full text-sm">
          <thead className="bg-surface-50">
            <tr>
              {['Date', 'TM', 'DM', 'ADM', 'TAC', 'Members', 'Done', 'Goal', ''].map((h) => (
                <th key={h} className="text-left px-3 py-2 text-xs font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {visibleMeetings.map((m) => (
              <tr key={m._id} className="hover:bg-surface-50">
                <td className="px-3 py-2 text-xs whitespace-nowrap">
                  <div>{m.date ? (() => { const dt = new Date(m.date); return `${String(dt.getDate()).padStart(2,'0')}-${String(dt.getMonth()+1).padStart(2,'0')}-${dt.getFullYear()}`; })() : '—'}</div>
                  {m.time && (
                    <div className="text-[10px] text-surface-400 font-normal mt-0.5">{m.time}</div>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {m.tm}
                  {m.tm === 'yes' && m.tmName && (
                    <span className="block text-[10px] text-surface-400 font-normal">{m.tmName}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {m.dm}
                  {m.dm === 'yes' && m.dmName && (
                    <span className="block text-[10px] text-surface-400 font-normal">{m.dmName}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {m.adm}
                  {m.adm === 'yes' && m.admName && (
                    <span className="block text-[10px] text-surface-400 font-normal">{m.admName}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {m.tac === 'yes' ? `✓ ${m.tacName || ''}` : '✗'}
                </td>
                <td className="px-3 py-2 text-xs">
                  <div className="font-semibold text-center">{m.members ?? '—'} / {m.totalMembers ?? '—'}</div>
                  {m.memberNames?.length > 0 && (
                    <span className="block text-[10px] text-surface-400 font-normal max-w-[120px] truncate" title={`Present: ${m.memberNames.filter(Boolean).join(', ')}`}>
                      Pres: {m.memberNames.filter(Boolean).join(', ')}
                    </span>
                  )}
                  {m.totalMemberNames?.length > 0 && (
                    <span className="block text-[10px] text-surface-400 font-normal max-w-[120px] truncate" title={`All: ${m.totalMemberNames.filter(Boolean).join(', ')}`}>
                      All: {m.totalMemberNames.filter(Boolean).join(', ')}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs text-center font-semibold">{m.sessionsDone}</td>
                <td className="px-3 py-2 text-xs text-center">{m.totalGoal}</td>
                <td className="px-3 py-2">
                  <div className="flex gap-1">
                    <button
                      id={`edit-m-${m._id}`}
                      onClick={() => onEdit(m)}
                      className="btn-ghost text-xs px-2 py-0.5"
                    >
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sortedMeetings.length > DEFAULT_VISIBLE && (
        <div className="flex justify-center mt-2">
          <button
            type="button"
            onClick={() => setShowAll(v => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-surface-500 hover:text-surface-800 border border-surface-200 bg-white hover:bg-surface-50 px-4 py-1.5 rounded-full transition-all"
          >
            {showAll ? (
              <>▲ Show Less</>
            ) : (
              <>▼ Show More <span className="text-surface-400 font-normal">({hiddenCount} more)</span></>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Team Form Modal ──────────────────────────────────────────────
function TeamModal({ team, onClose, onSave }) {
  const [form, setForm] = useState(
    team ? { name: team.name, domain: team.domain || '' } : { ...EMPTY_TEAM }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-bold text-surface-900 mb-4">
          {team ? 'Edit Team' : 'Add New Team'}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field id="team-name" label="Team Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          {/* Domain — dropdown */}
          <div>
            <label htmlFor="team-domain" className="block text-xs font-semibold text-surface-600 mb-1">Domain</label>
            <select
              id="team-domain"
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
              className="input"
            >
              {DOMAIN_OPTIONS.map((d) => (
                <option key={d} value={d}>{d || '— Select domain —'}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Meeting Form Modal ───────────────────────────────────────────
export function MeetingModal({ meeting, team, teamName, onClose, onSave }) {
  // If creating a new meeting, grab the previous meeting for autofill
  const previousMeeting = !meeting && team?.meetings?.length > 0
    ? team.meetings[team.meetings.length - 1]
    : null;

  const [form, setForm] = useState(() => {
    if (meeting) {
      return {
        ...getFreshMeeting(),
        ...meeting,
        memberNames: meeting.memberNames || [],
        totalMemberNames: meeting.totalMemberNames || [],
      };
    }
    // Auto-fill parameters from previous meeting if it's a new meeting
    const fresh = getFreshMeeting();
    if (previousMeeting) {
      return {
        ...fresh,
        tm: previousMeeting.tm, tmName: previousMeeting.tmName,
        dm: previousMeeting.dm, dmName: previousMeeting.dmName,
        adm: previousMeeting.adm, admName: previousMeeting.admName,
        tac: previousMeeting.tac, tacName: previousMeeting.tacName,
        members: previousMeeting.members ?? '',
        totalMembers: previousMeeting.totalMembers ?? '',
        memberNames: previousMeeting.memberNames || [],
        totalMemberNames: previousMeeting.totalMemberNames || [],
        totalGoal: previousMeeting.totalGoal ?? '',
        sessionsDone: previousMeeting.sessionsDone ?? '',
        centerFeedbackMeetings: previousMeeting.centerFeedbackMeetings ?? '',
      };
    }
    return fresh;
  });

  const [saving, setSaving] = useState(false);

  // paramValues: { [parameterId]: value }
  const [paramValues, setParamValues] = useState(() => {
    const map = {};
    const sourceParams = meeting?.parameters || previousMeeting?.parameters || [];
    sourceParams.forEach(({ parameterId, value, status }) => {
      map[String(parameterId)] = { value, status: status || 'empty' };
    });
    return map;
  });
  const handleParamChange = useCallback((id, val) => {
    setParamValues(prev => ({ ...prev, [id]: val }));
  }, []);

  const f = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Present Member count/name helpers
  const setPresentMembersCount = (count) => {
    const n = Math.max(0, Number(count));
    const names = [...(form.memberNames || [])];
    while (names.length < n) names.push('');
    setForm({ ...form, members: count, memberNames: names.slice(0, n) });
  };
  const setPresentMemberName = (i, val) => {
    const names = [...(form.memberNames || [])];
    names[i] = val;
    setForm({ ...form, memberNames: names });
  };

  // Total Team Member count/name helpers
  const setTotalMembersCount = (count) => {
    const n = Math.max(0, Number(count));
    const names = [...(form.totalMemberNames || [])];
    while (names.length < n) names.push('');
    setForm({ ...form, totalMembers: count, totalMemberNames: names.slice(0, n) });
  };
  const setTotalMemberName = (i, val) => {
    const names = [...(form.totalMemberNames || [])];
    names[i] = val;
    setForm({ ...form, totalMemberNames: names });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Convert paramValues map → array for MongoDB
      const parameters = Object.entries(paramValues)
        .filter(([, v]) => v !== '' && v !== null && v !== undefined && v.value !== undefined && v.value !== null)
        .map(([parameterId, v]) => ({ parameterId, value: v.value, status: v.status || 'empty' }));
      await onSave({
        ...form,
        members: form.members ? Number(form.members) : 0,
        totalMembers: form.totalMembers ? Number(form.totalMembers) : 0,
        totalGoal: form.totalGoal ? Number(form.totalGoal) : 0,
        sessionsDone: form.sessionsDone ? Number(form.sessionsDone) : 0,
        centerFeedbackMeetings: form.centerFeedbackMeetings ? Number(form.centerFeedbackMeetings) : 0,
        parameters,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4 py-6">
      <div className="card w-full max-w-lg p-6 max-h-[90vh] flex flex-col">
        <h2 className="text-lg font-bold text-surface-900 mb-1">
          {meeting ? 'Edit Meeting' : 'Add Meeting'}
        </h2>
        <p className="text-sm text-surface-500 mb-3">Team: <strong>{teamName}</strong></p>
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4 mb-4">

            {/* Date and Time */}
            <div className="grid grid-cols-2 gap-3">
              <Field id="m-date" label="Date" type="date" value={form.date?.slice(0, 10) || ''} onChange={f('date')} required />
              <Field id="m-time" label="Time" type="time" value={form.time || ''} onChange={f('time')} required />
            </div>

            {/* Attendance and Names */}
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <SelectField id="m-tm" label="TM Status" value={form.tm} onChange={f('tm')} options={STATUS_OPTIONS} />
                {form.tm === 'yes' && (
                  <Field id="m-tm-name" label="TM Name" placeholder="Enter TM name" value={form.tmName} onChange={f('tmName')} />
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <SelectField id="m-dm" label="DM Status" value={form.dm} onChange={f('dm')} options={STATUS_OPTIONS} />
                {form.dm === 'yes' && (
                  <Field id="m-dm-name" label="DM Name" placeholder="Enter DM name" value={form.dmName} onChange={f('dmName')} />
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <SelectField id="m-adm" label="ADM Status" value={form.adm} onChange={f('adm')} options={STATUS_OPTIONS} />
                {form.adm === 'yes' && (
                  <Field id="m-adm-name" label="ADM Name" placeholder="Enter ADM name" value={form.admName} onChange={f('admName')} />
                )}
              </div>
            </div>

            {/* TAC yes/no + name */}
            <div className="flex flex-col gap-2">
              <SelectField id="m-tac" label="TAC Present" value={form.tac} onChange={f('tac')} options={TAC_OPTIONS} />
              {form.tac === 'yes' && (
                <Field id="m-tac-name" label="TAC Name" placeholder="Enter TAC name" value={form.tacName} onChange={f('tacName')} />
              )}
            </div>

            {/* Members Present & Total Team Members */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="m-members" className="block text-xs font-semibold text-surface-600 mb-1">
                  Members Present
                </label>
                <input
                  id="m-members"
                  type="number" min={1}
                  value={form.members}
                  onChange={(e) => setPresentMembersCount(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="m-total-members" className="block text-xs font-semibold text-surface-600 mb-1">
                  Total Team Members
                </label>
                <input
                  id="m-total-members"
                  type="number" min={1}
                  value={form.totalMembers}
                  onChange={(e) => setTotalMembersCount(e.target.value)}
                  className="input"
                  required
                />
              </div>
            </div>

            {/* Present Member Names */}
            {Number(form.members) > 0 && (
              <div className="flex flex-col gap-2 border border-green-100 bg-green-50/20 p-3 rounded-lg">
                <p className="text-xs font-semibold text-green-700">Present Member Names</p>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: Number(form.members) }).map((_, i) => (
                    <input
                      key={i}
                      id={`m-present-name-${i}`}
                      type="text"
                      placeholder={`Present Member ${i + 1}`}
                      value={form.memberNames?.[i] || ''}
                      onChange={(e) => setPresentMemberName(i, e.target.value)}
                      className="input text-sm bg-white"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Total Member Names */}
            {Number(form.totalMembers) > 0 && (
              <div className="flex flex-col gap-2 border border-surface-200 bg-surface-50/30 p-3 rounded-lg">
                <p className="text-xs font-semibold text-surface-700">All Team Member Names</p>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: Number(form.totalMembers) }).map((_, i) => (
                    <input
                      key={i}
                      id={`m-total-name-${i}`}
                      type="text"
                      placeholder={`Team Member ${i + 1}`}
                      value={form.totalMemberNames?.[i] || ''}
                      onChange={(e) => setTotalMemberName(i, e.target.value)}
                      className="input text-sm bg-white"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              <Field id="m-goal" label="Total Goal" type="number" min={0} value={form.totalGoal} onChange={f('totalGoal')} required />
              <Field id="m-done" label="Sessions Done" type="number" min={0} value={form.sessionsDone} onChange={f('sessionsDone')} />
              <Field id="m-cfm" label="Center Feedback Meetings" type="number" min={0} value={form.centerFeedbackMeetings} onChange={f('centerFeedbackMeetings')} />
            </div>

            {/* ── Global Parameters ── */}
            <div className="border-t border-surface-200 pt-4">
              <ParameterFormSection values={paramValues} onChange={handleParamChange} team={team} />
            </div>

          </div>
          <div className="flex gap-2 pt-3 border-t border-surface-150">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Admin Panel ─────────────────────────────────────────────
export default function AdminPanel() {
  const [unlocked, setUnlocked] = useState(false);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedTeam, setExpandedTeam] = useState(null);
  const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'parameters'

  // Parameters state
  const [params, setParams] = useState([]);
  const [paramsLoading, setParamsLoading] = useState(false);
  const [paramModal, setParamModal] = useState(null); // null | 'add' | param object
  const [paramSearch, setParamSearch] = useState('');
  const [paramCategoryFilter, setParamCategoryFilter] = useState('All');

  // Modals
  const [teamModal, setTeamModal] = useState(null);
  const [meetingModal, setMeetingModal] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState(null);

  const fetchTeams = async () => {
    try {
      const { data } = await api.get('/api/teams');
      setTeams(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (unlocked) fetchTeams();
  }, [unlocked]);

  // ── Team CRUD ──
  const saveTeam = async (form) => {
    if (teamModal && teamModal._id) {
      await api.put(`/api/teams/${teamModal._id}`, form);
    } else {
      await api.post('/api/teams', form);
    }
    fetchTeams();
  };

  const deleteTeam = async (id) => {
    if (!confirm('Delete this team? This cannot be undone.')) return;
    await api.delete(`/api/teams/${id}`);
    fetchTeams();
  };

  // ── Category updates handler (in-place update of local teams array) ──
  const handleCategoriesUpdated = (teamId, cats) => {
    setTeams(prev => prev.map(t => t._id === teamId ? { ...t, customCategories: cats } : t));
  };

  // ── Meeting CRUD ──
  const saveMeeting = async (form) => {
    const { team, meeting } = meetingModal;
    if (meeting?._id) {
      await api.put(`/api/teams/${team._id}/meetings/${meeting._id}`, form);
    } else {
      await api.post(`/api/teams/${team._id}/meetings`, form);
    }
    fetchTeams();
  };

  const deleteMeeting = async (teamId, meetingId) => {
    if (!confirm('Delete this meeting?')) return;
    await api.delete(`/api/teams/${teamId}/meetings/${meetingId}`);
    fetchTeams();
  };

  // ── Parameter CRUD ──
  const fetchParams = async () => {
    setParamsLoading(true);
    try {
      const { data } = await api.get('/api/parameters');
      setParams(data);
    } catch (err) { console.error(err); }
    finally { setParamsLoading(false); }
  };

  useEffect(() => {
    if (unlocked && activeTab === 'parameters') fetchParams();
  }, [unlocked, activeTab]);

  const saveParam = async (form) => {
    if (paramModal && paramModal._id) {
      await api.put(`/api/parameters/${paramModal._id}`, form);
    } else {
      await api.post('/api/parameters', form);
    }
    fetchParams();
  };

  const toggleParam = async (p) => {
    await api.put(`/api/parameters/${p._id}`, { enabled: !p.enabled });
    fetchParams();
  };

  const deleteParam = async (id) => {
    if (!confirm('Delete this parameter? This cannot be undone.')) return;
    await api.delete(`/api/parameters/${id}`);
    fetchParams();
  };

  if (!unlocked) return <PasswordGate onUnlock={() => setUnlocked(true)} />;

  // ── Parameters tab filtered list ──
  const categories = ['All', ...new Set(params.map(p => p.category))];
  const filteredParams = params.filter(p => {
    const matchCat = paramCategoryFilter === 'All' || p.category === paramCategoryFilter;
    const matchSearch = !paramSearch.trim() || p.name.toLowerCase().includes(paramSearch.toLowerCase());
    return matchCat && matchSearch;
  });



  return (
    <div className="min-h-screen bg-surface-50">
      {/* Nav */}
      <header className="bg-white border-b border-surface-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-surface-800 rounded-lg flex items-center justify-center">
              <span className="text-white text-xs font-bold">AI</span>
            </div>
            <span className="font-bold text-surface-900 text-sm">Admin Panel</span>
            <span className="text-xs bg-surface-100 text-surface-500 px-2 py-0.5 rounded-full">adore2024</span>
          </div>
          <Link to="/" className="btn-secondary text-xs px-3 py-1.5">
            ← Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-surface-900">Admin Panel</h1>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 p-1 bg-surface-100 rounded-xl w-fit">
          {[['teams', '🏃 Teams'], ['parameters', '⚙️ Parameters']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${activeTab === key ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700'
                }`}
            >{label}</button>
          ))}
        </div>

        {/* ══ PARAMETERS TAB ══ */}
        {activeTab === 'parameters' && (
          <div className="card p-6 flex flex-col gap-4">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-surface-900">Global Parameters ({params.length})</h2>
                <p className="text-xs text-surface-500 mt-0.5">Configure parameters that appear in every meeting form</p>
              </div>
              <button id="add-param-btn" onClick={() => setParamModal('add')} className="btn-primary text-sm">+ Add Parameter</button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={paramSearch}
                onChange={e => setParamSearch(e.target.value)}
                placeholder="Search parameters…"
                className="input flex-1 text-sm"
              />
              <select
                value={paramCategoryFilter}
                onChange={e => setParamCategoryFilter(e.target.value)}
                className="input text-sm w-full sm:w-48"
              >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Stats */}
            <div className="flex gap-3 flex-wrap">
              {[
                { label: 'Total', val: params.length, cls: 'bg-surface-100 text-surface-700' },
                { label: 'Enabled', val: params.filter(p => p.enabled).length, cls: 'bg-green-100 text-green-700' },
                { label: 'Disabled', val: params.filter(p => !p.enabled).length, cls: 'bg-red-100 text-red-700' },
              ].map(({ label, val, cls }) => (
                <span key={label} className={`text-xs px-3 py-1 rounded-full font-semibold ${cls}`}>{label}: {val}</span>
              ))}
            </div>

            {/* Parameter list */}
            {paramsLoading ? (
              <div className="flex justify-center py-8"><div className="animate-spin w-6 h-6 border-4 border-surface-200 border-t-surface-700 rounded-full" /></div>
            ) : filteredParams.length === 0 ? (
              <p className="text-sm text-surface-400 text-center py-8">No parameters found. {params.length === 0 ? 'Run the seed script to add default parameters.' : 'Try a different filter.'}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredParams.map(p => (
                  <div key={p._id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${p.enabled ? 'bg-white border-surface-200' : 'bg-surface-50 border-surface-150 opacity-60'}`}>
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${p.enabled ? 'bg-green-500' : 'bg-surface-300'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-surface-800 truncate">{p.name}</span>
                        {p.required && <span className="text-[10px] text-red-600 font-bold">*</span>}
                        {p.domains?.length > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-700">D: {p.domains.join(', ')}</span>}
                        {p.teams?.length > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-purple-100 text-purple-700">T: {p.teams.length}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-surface-400">{p.category}</span>
                        {p.hint && <span className="text-[10px] text-surface-400 italic truncate max-w-[200px]">— {p.hint}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        onClick={() => toggleParam(p)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition-all ${p.enabled ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100' : 'border-surface-200 bg-white text-surface-500 hover:bg-surface-100'
                          }`}
                      >{p.enabled ? 'ON' : 'OFF'}</button>
                      <button id={`edit-param-${p._id}`} onClick={() => setParamModal(p)} className="btn-ghost text-xs px-2 py-1">Edit</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══ TEAMS TAB ══ */}
        {activeTab === 'teams' && (
          <>{/* Teams Section */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-surface-900">Teams ({teams.length})</h2>
                <button
                  id="add-team-btn"
                  onClick={() => setTeamModal('add')}
                  className="btn-primary text-sm"
                >
                  + Add Team
                </button>
              </div>

              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin w-6 h-6 border-4 border-surface-200 border-t-surface-700 rounded-full" />
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {teams.map((team) => (
                    <div key={team._id} className="border border-surface-200 rounded-xl overflow-hidden">
                      {/* Team Row */}
                      <div className="flex items-center justify-between px-4 py-3 bg-surface-50">
                        <div>
                          <Link
                            to={`/admin/teams/${team._id}`}
                            className="font-semibold text-surface-900 hover:underline"
                          >
                            {team.name}
                          </Link>
                          {team.domain && (
                            <span className="text-xs bg-surface-100 text-surface-600 border border-surface-200 px-2 py-0.5 rounded-full ml-2">
                              {team.domain}
                            </span>
                          )}
                          <span className="text-xs bg-surface-200 text-surface-600 px-2 py-0.5 rounded-full ml-2">
                            {team.meetings?.length ?? 0} meetings
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            id={`toggle-team-${team._id}`}
                            onClick={() => setExpandedTeam(expandedTeam === team._id ? null : team._id)}
                            className="btn-ghost text-xs"
                          >
                            {expandedTeam === team._id ? '▲ Hide' : '▼ Meetings'}
                          </button>
                          <button
                            id={`edit-team-${team._id}`}
                            onClick={() => setTeamModal(team)}
                            className="btn-secondary text-xs"
                          >
                            Edit
                          </button>
                          <button
                            id={`delete-team-${team._id}`}
                            onClick={() => deleteTeam(team._id)}
                            className="btn-danger text-xs"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {/* Meetings table */}
                      {expandedTeam === team._id && (
                        <div className="px-4 pb-4 pt-2 border-t border-surface-100">
                          <div className="flex justify-between items-center mb-2">
                            <p className="text-xs font-semibold text-surface-600 uppercase tracking-wide">Meetings</p>
                            <button
                              id={`add-meeting-${team._id}`}
                              onClick={() => setMeetingModal({ team })}
                              className="btn-secondary text-xs"
                            >
                              + Add Meeting
                            </button>
                          </div>
                          {(!team.meetings || team.meetings.length === 0) ? (
                            <p className="text-sm text-surface-400 py-2">No meetings yet.</p>
                          ) : (
                            <TeamMeetingsTable
                              team={team}
                              onEdit={(m) => setMeetingModal({ team, meeting: m })}
                            />
                          )}

                          {/* Custom Categories */}
                          <TeamCategoryManager
                            team={team}
                            onCategoriesUpdated={handleCategoriesUpdated}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Modals */}
      {teamModal && (
        <TeamModal
          team={teamModal === 'add' ? null : teamModal}
          onClose={() => setTeamModal(null)}
          onSave={saveTeam}
        />
      )}
      {meetingModal && (
        <MeetingModal
          team={meetingModal.team}
          meeting={meetingModal.meeting}
          teamName={meetingModal.team.name}
          onClose={() => setMeetingModal(null)}
          onSave={saveMeeting}
        />
      )}
      {selectedDetails && (
        <MeetingDetailsModal
          meeting={selectedDetails.meeting}
          teamName={selectedDetails.teamName}
          team={selectedDetails.team}
          onClose={() => setSelectedDetails(null)}
        />
      )}
       {paramModal && (
        <ParameterConfigModal
          param={paramModal === 'add' ? null : paramModal}
          teams={teams}
          allParams={params}
          onClose={() => setParamModal(null)}
          onSave={saveParam}
        />
      )}
    </div>
  );
}
