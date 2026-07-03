import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

const DEFAULT_VISIBLE = 3;

function StatusPill({ value, label, name }) {
    if (!value) return <span className="text-surface-400 text-xs">—</span>;
    const cfg = {
        yes: { cls: 'bg-green-100 text-green-700', label: 'Yes' },
        no: { cls: 'bg-red-100 text-red-700', label: 'No' },
        'in progress': { cls: 'bg-amber-100 text-amber-700', label: 'In Prog.' },
    };
    const { cls, label: defaultLabel } = cfg[value] || cfg.no;
    const displayLabel = label || defaultLabel;
    return (
        <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${cls}`}
            title={name ? `${displayLabel}: ${name}` : undefined}
        >
            {displayLabel}
            {value === 'yes' && name && <span className="text-[10px] opacity-75 font-normal ml-1">({name})</span>}
        </span>
    );
}

export default function MeetingHistory({ meetings, teamName, teamId }) {
    const navigate = useNavigate();
    const [showAll, setShowAll] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    if (!meetings || meetings.length === 0) {
        return (
            <p className="text-sm text-surface-400 py-4 text-center">No meeting history available.</p>
        );
    }

    // Sort descending (newest first) for the table
    const sortedDesc = [...meetings].sort((a, b) => new Date(b.date) - new Date(a.date));
    // Sort ascending for the chart
    const sortedAsc = [...meetings].sort((a, b) => new Date(a.date) - new Date(b.date));

    const chartData = sortedAsc.map((m) => ({
        date: new Date(m.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        'Sessions Done': m.sessionsDone,
        'Total Goal': m.totalGoal,
    }));

    // Apply date filter
    const filtered = useMemo(() => {
        return sortedDesc.filter((m) => {
            const d = new Date(m.date);
            if (dateFrom && d < new Date(dateFrom)) return false;
            if (dateTo && d > new Date(dateTo + 'T23:59:59')) return false;
            return true;
        });
    }, [sortedDesc, dateFrom, dateTo]);

    const isFiltering = dateFrom || dateTo;
    const visible = (showAll || isFiltering) ? filtered : filtered.slice(0, DEFAULT_VISIBLE);
    const hiddenCount = filtered.length - DEFAULT_VISIBLE;

    const clearFilter = () => { setDateFrom(''); setDateTo(''); setShowAll(false); };

    return (
        <div className="mt-4">
            <h4 className="text-sm font-semibold text-surface-700 mb-3">
                Session Progress — {teamName}
            </h4>

            {/* Line Chart */}
            <div className="h-48 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Legend wrapperStyle={{ fontSize: 12, paddingTop: '8px' }} />
                        <Line type="monotone" dataKey="Sessions Done" stroke="#334155" strokeWidth={2} dot={{ r: 4, fill: '#334155' }} activeDot={{ r: 5 }} />
                        <Line type="monotone" dataKey="Total Goal" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4, fill: '#94a3b8' }} activeDot={{ r: 5 }} />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Table header row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                    <h5 className="text-xs font-bold text-surface-700 uppercase tracking-wide">Previous Meetings</h5>
                    {isFiltering && (
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">
                            {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>

                {/* Date range picker */}
                <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                        <label className="text-[10px] text-surface-400 font-semibold uppercase tracking-wide shrink-0">From</label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => { setDateFrom(e.target.value); setShowAll(false); }}
                            className="text-xs border border-surface-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                        />
                    </div>
                    <div className="flex items-center gap-1.5">
                        <label className="text-[10px] text-surface-400 font-semibold uppercase tracking-wide shrink-0">To</label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => { setDateTo(e.target.value); setShowAll(false); }}
                            className="text-xs border border-surface-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-surface-400 bg-white"
                        />
                    </div>
                    {isFiltering && (
                        <button
                            onClick={clearFilter}
                            className="text-[10px] text-surface-400 hover:text-surface-700 border border-surface-200 rounded-lg px-2 py-1 transition-colors"
                        >
                            ✕ Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            {filtered.length === 0 ? (
                <div className="border border-surface-200 rounded-lg py-8 text-center">
                    <p className="text-sm text-surface-400">No meetings in this date range.</p>
                    <button onClick={clearFilter} className="text-xs text-blue-600 hover:underline mt-1">Clear filter</button>
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto rounded-lg border border-surface-200">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50">
                            <tr>
                                {['Date', 'Members', 'TM', 'DM', 'ADM', 'Done', 'Goal'].map((h) => (
                                    <th key={h} className="text-left px-3 py-2 text-xs font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                            {visible.map((m, i) => (
                                <tr
                                    key={m._id || i}
                                    onClick={() => teamId && m._id && navigate(`/teams/${teamId}/meetings/${m._id}`)}
                                    className={`transition-colors ${teamId && m._id ? 'hover:bg-blue-50 cursor-pointer' : 'hover:bg-surface-50'}`}
                                >
                                    <td className="px-3 py-2 text-surface-700 whitespace-nowrap text-xs">
                                        <div className={`font-semibold ${teamId && m._id ? 'text-blue-700' : ''}`}>
                                            {new Date(m.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                                        </div>
                                        {m.time && <div className="text-[10px] text-surface-400 font-normal mt-0.5">{m.time}</div>}
                                    </td>
                                    <td className="px-3 py-2 text-surface-700 text-xs">
                                        <div className="font-semibold text-center">{m.members ?? '—'} / {m.totalMembers ?? '—'}</div>
                                        {m.memberNames?.length > 0 && (
                                            <span className="block text-[10px] text-surface-400 font-normal max-w-[120px] truncate" title={`Present: ${m.memberNames.filter(Boolean).join(', ')}`}>
                                                    Pres: {m.memberNames.filter(Boolean).join(', ')}
                                                </span>
                                        )}
                                    </td>
                                    <td className="px-3 py-2"><StatusPill value={m.tm} label="TM" name={m.tmName} /></td>
                                    <td className="px-3 py-2"><StatusPill value={m.dm} label="DM" name={m.dmName} /></td>
                                    <td className="px-3 py-2"><StatusPill value={m.adm} label="ADM" name={m.admName} /></td>
                                    <td className="px-3 py-2 font-semibold text-surface-800 text-center">{m.sessionsDone}</td>
                                    <td className="px-3 py-2 text-surface-500 text-center">{m.totalGoal}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Show more / less — only when not filtering */}
                    {!isFiltering && hiddenCount > 0 && (
                        <button
                            onClick={() => setShowAll(v => !v)}
                            className="w-full mt-2 py-2 text-xs text-surface-500 hover:text-surface-800 border border-dashed border-surface-200 rounded-lg hover:border-surface-400 transition-colors"
                        >
                            {showAll ? '▲ Show less' : `▼ Show ${hiddenCount} more meeting${hiddenCount !== 1 ? 's' : ''}`}
                        </button>
                    )}

                    {teamId && (
                        <p className="text-[10px] text-surface-400 mt-2 text-center">Click any row to view full meeting details</p>
                    )}
                </>
            )}
        </div>
    );
}