import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

const DEFAULT_VISIBLE = 4;

const statusBadge = (val, label) => {
    const cfg = {
        yes: { bg: 'bg-green-100 text-green-800 border-green-200', icon: '✓' },
        no: { bg: 'bg-red-100 text-red-800 border-red-200', icon: '✗' },
        'in progress': { bg: 'bg-amber-100 text-amber-800 border-amber-200', icon: '~' },
    };
    const { bg, icon } = cfg[val] || cfg.no;
    return (
        <span className={`text-[10px] border px-1.5 py-0.5 rounded-md font-semibold ${bg}`}>
            {label} {icon}
        </span>
    );
};

const fmtDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function AttendanceBar({ members, totalMembers }) {
    const pct = totalMembers > 0 ? Math.round((members / totalMembers) * 100) : 0;
    const color = pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
            </div>
            <span className="text-[10px] font-semibold shrink-0" style={{ color }}>{pct}%</span>
        </div>
    );
}

export default function MeetingsList({ meetings, teamId }) {
    const navigate = useNavigate();
    const [showAll, setShowAll] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    if (!meetings || meetings.length === 0) {
        return (
            <div className="text-center py-10 text-surface-400 text-sm">No meetings recorded yet.</div>
        );
    }

    const sortedDesc = [...meetings].sort((a, b) => new Date(b.date) - new Date(a.date));

    const filtered = useMemo(() => {
        return sortedDesc.filter((m) => {
            const d = new Date(m.date);
            if (dateFrom && d < new Date(dateFrom)) return false;
            if (dateTo && d > new Date(dateTo + 'T23:59:59')) return false;
            return true;
        });
    }, [sortedDesc, dateFrom, dateTo]);

    const isFiltering = !!(dateFrom || dateTo);
    const visible = (showAll || isFiltering) ? filtered : filtered.slice(0, DEFAULT_VISIBLE);
    const hiddenCount = filtered.length - DEFAULT_VISIBLE;
    const clearFilter = () => { setDateFrom(''); setDateTo(''); setShowAll(false); };

    return (
        <div className="flex flex-col gap-4">
            {/* Header + date filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-surface-800">All Meetings</h3>
                    <span className="text-[10px] bg-surface-100 text-surface-500 px-2 py-0.5 rounded-full font-semibold">
                        {isFiltering ? `${filtered.length} of ${meetings.length}` : meetings.length}
                    </span>
                </div>

                {/* Date range */}
                <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                        <label className="text-[10px] text-surface-400 font-semibold uppercase tracking-wide shrink-0">From</label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => { setDateFrom(e.target.value); setShowAll(false); }}
                            className="text-xs border border-surface-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-surface-300 bg-white"
                        />
                    </div>
                    <div className="flex items-center gap-1.5">
                        <label className="text-[10px] text-surface-400 font-semibold uppercase tracking-wide shrink-0">To</label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => { setDateTo(e.target.value); setShowAll(false); }}
                            className="text-xs border border-surface-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-surface-300 bg-white"
                        />
                    </div>
                    {isFiltering && (
                        <button
                            onClick={clearFilter}
                            className="text-[10px] text-surface-400 hover:text-surface-700 border border-surface-200 rounded-lg px-2 py-1.5 transition-colors"
                        >
                            ✕ Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Empty state for filter */}
            {filtered.length === 0 ? (
                <div className="border border-dashed border-surface-200 rounded-xl py-10 text-center">
                    <p className="text-sm text-surface-400">No meetings in this date range.</p>
                    <button onClick={clearFilter} className="text-xs text-blue-600 hover:underline mt-1">Clear filter</button>
                </div>
            ) : (
                <>
                    {/* Meeting cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {visible.map((m) => {
                            const completionPct = m.totalGoal > 0
                                ? Math.round((m.sessionsDone / m.totalGoal) * 100)
                                : 0;
                            const completionColor = completionPct >= 75 ? 'text-green-700' : completionPct >= 40 ? 'text-amber-600' : 'text-red-600';

                            return (
                                <div
                                    key={m._id}
                                    onClick={() => m._id && navigate(`/teams/${teamId}/meetings/${m._id}`)}
                                    className="bg-white border border-surface-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group"
                                >
                                    {/* Date + time */}
                                    <div className="flex items-start justify-between mb-3">
                                        <div>
                                            <p className="text-sm font-bold text-surface-900 group-hover:text-blue-700 transition-colors">
                                                {fmtDate(m.date)}
                                            </p>
                                            {m.time && <p className="text-[10px] text-surface-400 mt-0.5">{m.time}</p>}
                                        </div>
                                        <span className="text-[10px] text-surface-300 group-hover:text-blue-400 transition-colors">→</span>
                                    </div>

                                    {/* Role badges */}
                                    <div className="flex flex-wrap gap-1 mb-3">
                                        {statusBadge(m.tm, 'TM')}
                                        {statusBadge(m.dm, 'DM')}
                                        {statusBadge(m.adm, 'ADM')}
                                        {m.tac === 'yes' && (
                                            <span className="text-[10px] border px-1.5 py-0.5 rounded-md font-semibold bg-blue-100 text-blue-800 border-blue-200">
                                                TAC ✓
                                            </span>
                                        )}
                                    </div>

                                    {/* Attendance bar */}
                                    <div className="mb-3">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-[10px] text-surface-400 font-semibold uppercase">Attendance</span>
                                            <span className="text-[10px] text-surface-600 font-semibold">
                                                {m.members ?? 0} / {m.totalMembers ?? 0}
                                            </span>
                                        </div>
                                        <AttendanceBar members={m.members ?? 0} totalMembers={m.totalMembers ?? 0} />
                                        {m.memberNames?.filter(Boolean).length > 0 && (
                                            <p className="text-[10px] text-surface-400 mt-1 truncate">
                                                {m.memberNames.filter(Boolean).join(', ')}
                                            </p>
                                        )}
                                    </div>

                                    {/* Sessions done / goal */}
                                    <div className="flex items-center justify-between pt-2 border-t border-surface-100">
                                        <div className="text-center">
                                            <p className="text-[10px] text-surface-400 uppercase font-semibold">Done</p>
                                            <p className="text-sm font-bold text-green-700">{m.sessionsDone ?? '—'}</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-[10px] text-surface-400 uppercase font-semibold">Goal</p>
                                            <p className="text-sm font-bold text-surface-700">{m.totalGoal ?? '—'}</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-[10px] text-surface-400 uppercase font-semibold">Completion</p>
                                            <p className={`text-sm font-bold ${completionColor}`}>{completionPct}%</p>
                                        </div>
                                        {m.centerFeedbackMeetings != null && (
                                            <div className="text-center">
                                                <p className="text-[10px] text-surface-400 uppercase font-semibold">CFM</p>
                                                <p className="text-sm font-bold text-surface-700">{m.centerFeedbackMeetings}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Show more / less */}
                    {!isFiltering && hiddenCount > 0 && (
                        <button
                            onClick={() => setShowAll(v => !v)}
                            className="w-full py-2.5 text-xs text-surface-500 hover:text-surface-800 border border-dashed border-surface-200 rounded-xl hover:border-surface-400 transition-colors"
                        >
                            {showAll ? '▲ Show less' : `▼ Show ${hiddenCount} more meeting${hiddenCount !== 1 ? 's' : ''}`}
                        </button>
                    )}
                </>
            )}
        </div>
    );
}