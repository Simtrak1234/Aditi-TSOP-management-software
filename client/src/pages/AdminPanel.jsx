import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import MeetingDetailsModal from '../components/MeetingDetailsModal';
import ParameterFormSection from '../components/ParameterFormSection';
import ParameterConfigModal from '../components/ParameterConfigModal';
import ProfileModal from '../components/ProfileModal';
import { useAuth, ROLE_LABELS, ROLE_COLORS } from '../context/AuthContext';
import TeamParametersModal from '../components/TeamParametersModal';
import { saveMeetingDraft, getMeetingDraft, clearMeetingDraft, hasMeetingDraft } from '../utils/draftStorage';
import { exportTeamMeetingDataCSV, exportParametersConfigCSV } from '../utils/csvExporter';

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

// ─── User Form Modal ──────────────────────────────────────────────
function UserModal({ user, teams, onClose, onSave, currentUserRole }) {
    const [username, setUsername]       = useState(user ? user.username : '');
    const [password, setPassword]       = useState('');
    const [role, setRole]               = useState(user ? user.role : 'team_manager');
    const [selectedTeams, setSelectedTeams] = useState(
        user && user.teams ? user.teams.map(t => t._id || t) : []
    );
    const [saving, setSaving] = useState(false);
    const [error, setError]   = useState('');

    // Roles this editor can assign
    const availableRoles = currentUserRole === 'superadmin'
        ? [
            { value: 'superadmin',   label: 'Super Admin' },
            { value: 'admin',        label: 'Administrator' },
            { value: 'team_manager', label: 'Team Manager' },
        ]
        : [
            { value: 'admin',        label: 'Administrator' },
            { value: 'team_manager', label: 'Team Manager' },
        ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!username.trim()) { setError('Username is required'); return; }
        if (!user && !password) { setError('Password is required for new users'); return; }

        setSaving(true);
        try {
            await onSave({
                username: username.trim(),
                password: password || undefined,
                role,
                teams: role === 'team_manager' ? selectedTeams : [],
            });
            onClose();
        } catch (err) {
            setError(err?.response?.data?.message || 'Failed to save user');
        } finally {
            setSaving(false);
        }
    };

    const toggleTeam = (teamId) => {
        setSelectedTeams(prev =>
            prev.includes(teamId) ? prev.filter(id => id !== teamId) : [...prev, teamId]
        );
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
            <div className="card w-full max-w-md p-6 max-h-[90vh] flex flex-col">
                <h2 className="text-lg font-bold text-surface-900 mb-4">
                    {user ? 'Edit User' : 'Add New User'}
                </h2>
                {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">{error}</p>}
                <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
                    <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4 mb-4">
                        <div>
                            <label className="block text-xs font-semibold text-surface-600 mb-1">Username</label>
                            <input
                                type="text"
                                className="input"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-surface-600 mb-1">
                                Password {user && <span className="text-surface-400 font-normal">(Leave blank to keep current)</span>}
                            </label>
                            <input
                                type="password"
                                className="input"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required={!user}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-surface-600 mb-1">Role</label>
                            <select
                                className="input"
                                value={role}
                                onChange={e => setRole(e.target.value)}
                            >
                                {availableRoles.map(r => (
                                    <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                            </select>
                        </div>

                        {role === 'team_manager' && (
                            <div>
                                <label className="block text-xs font-semibold text-surface-600 mb-1">Assigned Teams</label>
                                <div className="border border-surface-200 rounded-lg max-h-40 overflow-y-auto p-2 flex flex-col gap-1 bg-white">
                                    {teams.map(t => (
                                        <label key={t._id} className="flex items-center gap-2 text-xs text-surface-700 hover:bg-surface-50 p-1.5 rounded cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedTeams.includes(t._id)}
                                                onChange={() => toggleTeam(t._id)}
                                                className="rounded border-surface-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span>{t.name}</span>
                                        </label>
                                    ))}
                                    {teams.length === 0 && (
                                        <p className="text-xs text-surface-400 italic">No teams created yet.</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-surface-150">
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

// ─── Team Category Manager ────────────────────────────────────────
function TeamCategoryManager({ team, onCategoriesUpdated }) {
    const [categories, setCategories] = useState(team.customCategories || []);
    const [newCat, setNewCat] = useState('');
    const [editIdx, setEditIdx] = useState(null);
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
                            <td className="px-3 py-2 text-xs whitespace-nowrap">
                                {m.tm}
                                {m.tm === 'yes' && m.tmName && (
                                    <span className="block text-[10px] text-surface-400 font-normal">{m.tmName}</span>
                                )}
                            </td>
                            <td className="px-3 py-2 text-xs whitespace-nowrap">
                                {m.dm}
                                {m.dm === 'yes' && m.dmName && (
                                    <span className="block text-[10px] text-surface-400 font-normal">{m.dmName}</span>
                                )}
                            </td>
                            <td className="px-3 py-2 text-xs whitespace-nowrap">
                                {m.adm}
                                {m.adm === 'yes' && m.admName && (
                                    <span className="block text-[10px] text-surface-400 font-normal">{m.admName}</span>
                                )}
                            </td>
                            <td className="px-3 py-2 text-xs whitespace-nowrap">
                                {m.tac === 'yes' ? `✓ ${m.tacName || ''}` : '✗'}
                            </td>
                            <td className="px-3 py-2 text-xs whitespace-nowrap">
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
                            <td className="px-3 py-2 text-xs text-center font-semibold whitespace-nowrap">{m.sessionsDone}</td>
                            <td className="px-3 py-2 text-xs text-center whitespace-nowrap">{m.totalGoal}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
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
    const teamId = team?._id || team?.id || '';
    const meetingId = meeting?._id || 'new';

    const previousMeeting = !meeting && team?.meetings?.length > 0
        ? team.meetings[team.meetings.length - 1]
        : null;

    const defaultInitialForm = useMemo(() => ({
        date: meeting?.date ? meeting.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
        time: meeting?.time || new Date().toTimeString().slice(0, 5),
        memberNames: meeting?.memberNames || previousMeeting?.memberNames || [],
        totalMemberNames: meeting?.totalMemberNames || previousMeeting?.totalMemberNames || [],
    }), [meeting, previousMeeting]);

    const defaultInitialParams = useMemo(() => {
        const map = {};
        const sourceParams = meeting?.parameters || previousMeeting?.parameters || [];
        sourceParams.forEach(({ parameterId, value, status }) => {
            map[String(parameterId)] = { value, status: status || 'empty' };
        });

        const m = meeting || previousMeeting || {};
        map['core-tm'] = { value: m.tmName || '', status: m.tm || 'no' };
        map['core-dm'] = { value: m.dmName || '', status: m.dm || 'no' };
        map['core-adm'] = { value: m.admName || '', status: m.adm || 'no' };
        map['core-tac'] = { value: m.tacName || '', status: m.tac || 'no' };
        map['core-members'] = { value: m.members ?? '', status: (m.members > 0) ? 'green' : 'empty' };
        map['core-totalMembers'] = { value: m.totalMembers ?? '', status: (m.totalMembers > 0) ? 'green' : 'empty' };
        map['core-totalGoal'] = { value: m.totalGoal ?? '', status: (m.totalGoal > 0) ? 'green' : 'empty' };
        map['core-sessionsDone'] = { value: m.sessionsDone ?? '', status: (m.sessionsDone > 0) ? 'green' : 'empty' };
        map['core-cfm'] = { value: m.centerFeedbackMeetings ?? '', status: (m.centerFeedbackMeetings > 0) ? 'green' : 'empty' };
        return map;
    }, [meeting, previousMeeting]);

    const existingDraft = useMemo(() => getMeetingDraft(teamId, meetingId), [teamId, meetingId]);

    const [form, setForm] = useState(() => existingDraft?.form || defaultInitialForm);
    const [paramValues, setParamValues] = useState(() => existingDraft?.paramValues || defaultInitialParams);
    const [isRestoredDraft, setIsRestoredDraft] = useState(!!existingDraft);
    const [draftSavedAt] = useState(() => existingDraft?.savedAt ? new Date(existingDraft.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null);
    const [saving, setSaving] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState(existingDraft ? 'Draft restored' : '');

    useEffect(() => {
        saveMeetingDraft(teamId, meetingId, form, paramValues);
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setAutoSaveStatus(`Auto-saved at ${now}`);
    }, [form, paramValues, teamId, meetingId]);

    const handleParamChange = useCallback((id, val) => {
        setParamValues(prev => ({ ...prev, [id]: val }));
    }, []);

    const f = (key) => (e) => setForm(prev => ({ ...prev, [key]: e.target.value }));

    const handleDiscardDraft = () => {
        if (confirm('Are you sure you want to discard this draft? All unsaved meeting entry inputs will be reset.')) {
            clearMeetingDraft(teamId, meetingId);
            setForm(defaultInitialForm);
            setParamValues(defaultInitialParams);
            setIsRestoredDraft(false);
            setAutoSaveStatus('Draft discarded');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const tmVal = paramValues['core-tm'] || { value: '', status: 'no' };
            const dmVal = paramValues['core-dm'] || { value: '', status: 'no' };
            const admVal = paramValues['core-adm'] || { value: '', status: 'no' };
            const tacVal = paramValues['core-tac'] || { value: '', status: 'no' };
            const membersVal = paramValues['core-members']?.value ?? '';
            const totalMembersVal = paramValues['core-totalMembers']?.value ?? '';
            const totalGoalVal = paramValues['core-totalGoal']?.value ?? '';
            const sessionsDoneVal = paramValues['core-sessionsDone']?.value ?? '';
            const cfmVal = paramValues['core-cfm']?.value ?? '';

            const parameters = Object.entries(paramValues)
                .filter(([parameterId, v]) => !parameterId.startsWith('core-') && v !== '' && v !== null && v !== undefined && v.value !== undefined && v.value !== null)
                .map(([parameterId, v]) => ({ parameterId, value: v.value, status: v.status || 'empty' }));

            const numMembers = Math.max(0, Number(membersVal));
            const numTotalMembers = Math.max(0, Number(totalMembersVal));
            const cleanMemberNames = (form.memberNames || []).slice(0, numMembers);
            const cleanTotalMemberNames = (form.totalMemberNames || []).slice(0, numTotalMembers);

            await onSave({
                date: form.date,
                time: form.time,
                tm: tmVal.status || 'no',
                tmName: tmVal.value || '',
                dm: dmVal.status || 'no',
                dmName: dmVal.value || '',
                adm: admVal.status || 'no',
                admName: admVal.value || '',
                tac: tacVal.status || 'no',
                tacName: tacVal.value || '',
                members: numMembers,
                totalMembers: numTotalMembers,
                memberNames: cleanMemberNames,
                totalMemberNames: cleanTotalMemberNames,
                totalGoal: totalGoalVal ? Number(totalGoalVal) : 0,
                sessionsDone: sessionsDoneVal ? Number(sessionsDoneVal) : 0,
                centerFeedbackMeetings: cfmVal ? Number(cfmVal) : 0,
                parameters,
            });
            clearMeetingDraft(teamId, meetingId);
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4 py-6">
            <div className="card w-full max-w-lg p-6 max-h-[92vh] flex flex-col bg-white shadow-xl">
                <div className="flex items-center justify-between mb-1">
                    <h2 className="text-lg font-bold text-surface-900">
                        {meeting ? 'Edit Meeting' : 'Add Meeting'}
                    </h2>
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-medium shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>{autoSaveStatus || 'Auto-saved'}</span>
                    </div>
                </div>
                <p className="text-sm text-surface-500 mb-2">Team: <strong>{teamName}</strong></p>

                {isRestoredDraft && (
                    <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between text-xs text-amber-800">
                        <div className="flex items-center gap-1.5">
                            <span>📝 <strong>Restored Unsaved Draft</strong>{draftSavedAt ? ` (saved at ${draftSavedAt})` : ''}</span>
                        </div>
                        <button
                            type="button"
                            onClick={handleDiscardDraft}
                            className="text-amber-700 hover:text-amber-900 font-bold underline text-[11px] ml-2 shrink-0"
                        >
                            Discard Draft
                        </button>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
                    {/* Fixed Date & Time Fields */}
                    <div className="grid grid-cols-2 gap-3 mb-4 pb-3 border-b border-surface-250 flex-shrink-0">
                        <Field id="m-date" label="Date" type="date" value={form.date?.slice(0, 10) || ''} onChange={f('date')} required />
                        <Field id="m-time" label="Time" type="time" value={form.time || ''} onChange={f('time')} required />
                    </div>

                    {/* Unified Scroll View for Core + Custom Parameters */}
                    <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4 mb-4 scrollbar-thin">
                        <ParameterFormSection
                            values={paramValues}
                            onChange={handleParamChange}
                            team={team}
                            memberNames={form.memberNames}
                            setMemberNames={(names) => setForm(prev => ({ ...prev, memberNames: names }))}
                            totalMemberNames={form.totalMemberNames}
                            setTotalMemberNames={(names) => setForm(prev => ({ ...prev, totalMemberNames: names }))}
                        />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-150 flex-shrink-0">
                        <div>
                            {isRestoredDraft && (
                                <button type="button" onClick={handleDiscardDraft} className="text-xs text-red-600 hover:text-red-800 font-semibold">
                                    Discard Draft
                                </button>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
                            <button type="submit" disabled={saving} className="btn-primary">
                                {saving ? 'Saving…' : 'Save'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ─── Main Admin Panel ─────────────────────────────────────────────
export default function AdminPanel({ isTeamPanel = false }) {
    const { user: currentUser, logout } = useAuth();
    const isPanelRestricted = isTeamPanel || currentUser?.role === 'team_manager';

    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedTeam, setExpandedTeam] = useState(null);
    const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'parameters' | 'users'
    const [showProfileModal, setShowProfileModal] = useState(false);

    // Parameters state
    const [params, setParams] = useState([]);
    const [paramsLoading, setParamsLoading] = useState(false);
    const [paramModal, setParamModal] = useState(null); // null | 'add' | param object
    const [paramSearch, setParamSearch] = useState('');
    const [paramCategoryFilter, setParamCategoryFilter] = useState('All');

    // Users state
    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [userModal, setUserModal] = useState(null); // null | 'add' | user object

    // Modals
    const [teamModal, setTeamModal] = useState(null);
    const [meetingModal, setMeetingModal] = useState(null);
    const [selectedDetails, setSelectedDetails] = useState(null);
    const [paramManagerTeam, setParamManagerTeam] = useState(null);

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
        fetchTeams();
    }, []);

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
        if (activeTab === 'parameters') fetchParams();
    }, [activeTab]);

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

    // ── User CRUD ──
    const fetchUsers = async () => {
        setUsersLoading(true);
        try {
            const { data } = await api.get('/api/auth/users');
            setUsers(data);
        } catch (err) {
            console.error(err);
        } finally {
            setUsersLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'users') fetchUsers();
    }, [activeTab]);

    const saveUser = async (form) => {
        if (userModal && userModal._id) {
            await api.put(`/api/auth/users/${userModal._id}`, form);
        } else {
            await api.post('/api/auth/users', form);
        }
        fetchUsers();
    };

    const deleteUser = async (id) => {
        if (!confirm('Delete this user? This cannot be undone.')) return;
        try {
            await api.delete(`/api/auth/users/${id}`);
            fetchUsers();
        } catch (err) {
            alert(err?.response?.data?.message || 'Delete failed');
        }
    };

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
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 min-h-[3.5rem] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                        <div className="px-2.5 py-1 bg-surface-800 rounded-lg flex items-center justify-center shrink-0">
                            <span className="text-white text-xs font-bold tracking-wider">Adore</span>
                        </div>
                        <span className="font-bold text-surface-900 text-sm shrink-0">
              {isPanelRestricted ? 'Team Panel' : 'Admin Panel'}
            </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                        <button
                            onClick={() => setShowProfileModal(true)}
                            className="text-xs font-semibold text-surface-600 hover:text-surface-900 px-3 py-1.5 rounded-lg hover:bg-surface-100 transition-colors"
                        >
                            Edit Profile
                        </button>
                        {!isPanelRestricted ? (
                            <Link to="/" className="btn-secondary text-xs px-3 py-1.5">
                                ← Dashboard
                            </Link>
                        ) : (
                            <button
                                onClick={logout}
                                className="text-xs font-semibold text-red-500 hover:text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-50/50 transition-colors"
                            >
                                Sign Out
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-surface-900">
                        {isPanelRestricted ? 'Team Operations' : 'Admin Operations'}
                    </h1>
                </div>

                {/* Tab bar */}
                {!isPanelRestricted && (
                    <div className="flex gap-1 p-1 bg-surface-100 rounded-xl w-fit">
                        {[
                            ['teams', '🏃 Teams'],
                            ['parameters', '⚙️ Parameters'],
                            ['users', '👤 Users']
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                onClick={() => setActiveTab(key)}
                                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${activeTab === key ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700'}`}
                            >{label}</button>
                        ))}
                    </div>
                )}

                {/* ══ PARAMETERS TAB ══ */}
                {activeTab === 'parameters' && (
                    <div className="card p-6 flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-surface-900">Global Parameters ({params.length})</h2>
                                <p className="text-xs text-surface-500 mt-0.5">Configure parameters that appear in every meeting form</p>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
                                <button
                                    onClick={() => exportParametersConfigCSV(params, 'Global_Parameters')}
                                    className="btn-secondary text-sm flex items-center gap-1"
                                    title="Export Parameter Config CSV"
                                >
                                    📥 Export CSV
                                </button>
                                <button id="add-param-btn" onClick={() => setParamModal('add')} className="btn-primary text-sm">+ Add Parameter</button>
                            </div>
                        </div>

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

                        <div className="flex gap-3 flex-wrap">
                            {[
                                { label: 'Total', val: params.length, cls: 'bg-surface-100 text-surface-700' },
                                { label: 'Enabled', val: params.filter(p => p.enabled).length, cls: 'bg-green-100 text-green-700' },
                                { label: 'Disabled', val: params.filter(p => !p.enabled).length, cls: 'bg-red-100 text-red-700' },
                            ].map(({ label, val, cls }) => (
                                <span key={label} className={`text-xs px-3 py-1 rounded-full font-semibold ${cls}`}>{label}: {val}</span>
                            ))}
                        </div>

                        {paramsLoading ? (
                            <div className="flex justify-center py-8"><div className="animate-spin w-6 h-6 border-4 border-surface-200 border-t-surface-700 rounded-full" /></div>
                        ) : filteredParams.length === 0 ? (
                            <p className="text-sm text-surface-400 text-center py-8">No parameters found.</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {filteredParams.map(p => (
                                    <div key={p._id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all ${p.enabled ? 'bg-white border-surface-200' : 'bg-surface-50 border-surface-150 opacity-60'}`}>
                                        <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                                            <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 sm:mt-0 ${p.enabled ? 'bg-green-500' : 'bg-surface-300'}`} />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-semibold text-surface-800 truncate">{p.name}</span>
                                                    {p.required && <span className="text-[10px] text-red-600 font-bold">*</span>}
                                                    {p.domains?.length > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-700">D: {p.domains.join(', ')}</span>}
                                                    {p.teams?.length > 0 && <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-purple-100 text-purple-700">T: {p.teams.length}</span>}
                                                </div>
                                                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                                    <span className="text-[10px] text-surface-400 font-medium">{p.category}</span>
                                                    {p.hint && <span className="text-[10px] text-surface-400 italic truncate max-w-[240px]">— {p.hint}</span>}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                            <button
                                                onClick={() => toggleParam(p)}
                                                className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition-all ${p.enabled ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100' : 'border-surface-200 bg-white text-surface-500 hover:bg-surface-100'}`}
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
                    <div className="card p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-surface-900">Teams ({teams.length})</h2>
                            {!isPanelRestricted && (
                                <button id="add-team-btn" onClick={() => setTeamModal('add')} className="btn-primary text-sm">+ Add Team</button>
                            )}
                        </div>

                        {loading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin w-6 h-6 border-4 border-surface-200 border-t-surface-700 rounded-full" />
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4">
                                {teams.map((team) => (
                                    <div key={team._id} className="border border-surface-200 rounded-xl overflow-hidden bg-white">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-surface-50">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Link to={`/admin/teams/${team._id}`} className="font-semibold text-surface-900 hover:underline">{team.name}</Link>
                                                {team.domain && <span className="text-xs bg-surface-100 text-surface-600 border border-surface-200 px-2 py-0.5 rounded-full">{team.domain}</span>}
                                                <span className="text-xs bg-surface-200 text-surface-600 px-2 py-0.5 rounded-full">{team.meetings?.length ?? 0} meetings</span>
                                            </div>
                                            <div className="flex items-center gap-2 flex-wrap shrink-0">
                                                <button
                                                    id={`toggle-team-${team._id}`}
                                                    onClick={() => setExpandedTeam(expandedTeam === team._id ? null : team._id)}
                                                    className="btn-ghost text-xs"
                                                >{expandedTeam === team._id ? '▲ Hide' : '▼ Meetings'}</button>
                                                {!isPanelRestricted && (
                                                    <>
                                                        <button id={`edit-team-${team._id}`} onClick={() => setTeamModal(team)} className="btn-secondary text-xs">Edit</button>
                                                        {currentUser?.role === 'superadmin' && (
                                                            <button id={`delete-team-${team._id}`} onClick={() => deleteTeam(team._id)} className="btn-danger text-xs">Delete</button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {expandedTeam === team._id && (
                                            <div className="px-4 pb-4 pt-3 border-t border-surface-100">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                                                    <p className="text-xs font-semibold text-surface-600 uppercase tracking-wide">Meetings</p>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <button
                                                            onClick={() => exportTeamMeetingDataCSV({ teamName: team.name, meetings: team.meetings || [], allParameters: params })}
                                                            className="btn-secondary text-xs flex items-center gap-1"
                                                            title="Export Parameter Data CSV for reporting"
                                                        >
                                                            📥 Export CSV
                                                        </button>
                                                        <button
                                                            onClick={() => setParamManagerTeam(team)}
                                                            className="btn-secondary text-xs"
                                                        >
                                                            ⚙ Manage Parameters
                                                        </button>
                                                        <button
                                                            id={`add-meeting-${team._id}`}
                                                            onClick={() => setMeetingModal({ team })}
                                                            className="btn-secondary text-xs flex items-center gap-1"
                                                        >
                                                            + Add Meeting
                                                            {hasMeetingDraft(team._id) && (
                                                                <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 rounded font-semibold border border-amber-300">
                                  📝 Draft
                                </span>
                                                            )}
                                                        </button>
                                                    </div>
                                                </div>
                                                {(!team.meetings || team.meetings.length === 0) ? (
                                                    <p className="text-sm text-surface-400 py-2">No meetings yet.</p>
                                                ) : (
                                                    <TeamMeetingsTable team={team} onEdit={(m) => setMeetingModal({ team, meeting: m })} />
                                                )}
                                                {!isPanelRestricted && (
                                                    <TeamCategoryManager team={team} onCategoriesUpdated={handleCategoriesUpdated} />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ══ USERS TAB ══ */}
                {activeTab === 'users' && (
                    <div className="card p-6 flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-surface-900">User Accounts ({users.length})</h2>
                                <p className="text-xs text-surface-500 mt-0.5">Manage administrator and team manager access</p>
                            </div>
                            <button id="add-user-btn" onClick={() => setUserModal('add')} className="btn-primary text-sm shrink-0 self-start sm:self-center">+ Add User</button>
                        </div>

                        {usersLoading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin w-6 h-6 border-4 border-surface-200 border-t-surface-700 rounded-full" />
                            </div>
                        ) : users.length === 0 ? (
                            <p className="text-sm text-surface-400 text-center py-8">No users found.</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {users.map(u => (
                                    <div key={u._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border border-surface-200 bg-white hover:bg-surface-50/30 transition-all shadow-sm">
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-xs ${
                                                u.role === 'superadmin' ? 'bg-purple-100 text-purple-700'
                                                    : u.role === 'admin'    ? 'bg-blue-100 text-blue-700'
                                                        : 'bg-surface-100 text-surface-600'
                                            }`}>
                                                {u.username[0].toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-semibold text-surface-800 truncate">{u.username}</span>
                                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${ROLE_COLORS[u.role] || 'bg-surface-100 text-surface-600 border-surface-200'}`}>
                            {ROLE_LABELS[u.role] ?? u.role}
                          </span>
                                                </div>
                                                <div className="text-[10px] text-surface-400 mt-0.5 truncate">
                                                    {u.role === 'team_manager'
                                                        ? `Teams: ${u.teams?.length > 0 ? u.teams.map(t => t.name).join(', ') : 'None assigned'}`
                                                        : 'Full system access'
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                            <button id={`edit-user-${u._id}`} onClick={() => setUserModal(u)} className="btn-secondary text-xs px-3 py-1">Edit</button>
                                            <button id={`delete-user-${u._id}`} onClick={() => deleteUser(u._id)} className="btn-danger text-xs px-3 py-1">Delete</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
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
            {userModal && (
                <UserModal
                    user={userModal === 'add' ? null : userModal}
                    teams={teams}
                    currentUserRole={currentUser?.role}
                    onClose={() => setUserModal(null)}
                    onSave={saveUser}
                />
            )}
            {showProfileModal && (
                <ProfileModal onClose={() => setShowProfileModal(false)} />
            )}
            {paramManagerTeam && (
                <TeamParametersModal
                    teamId={paramManagerTeam._id}
                    teamName={paramManagerTeam.name}
                    teamDomain={paramManagerTeam.domain}
                    onClose={() => {
                        setParamManagerTeam(null);
                        fetchTeams();
                    }}
                />
            )}
        </div>
    );
}