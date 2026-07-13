import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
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

export default function MeetingHistory({ meetings, teamName, onEdit, onDelete }) {
  const [showAll, setShowAll] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  if (!meetings || meetings.length === 0) {
    return (
      <p className="text-sm text-surface-400 py-4 text-center">No meeting history available.</p>
    );
  }

  // Sort by date ascending for chart (always all meetings)
  const sorted = [...meetings].sort((a, b) => new Date(a.date) - new Date(b.date));

  const chartData = sorted.map((m) => ({
    date: (() => { const dt = new Date(m.date); return `${String(dt.getDate()).padStart(2,'0')}-${String(dt.getMonth()+1).padStart(2,'0')}`; })(),
    'Sessions Done': m.sessionsDone,
    'Total Goal': m.totalGoal,
  }));

  // Date-range filter applied to table rows (sorted desc for display)
  const sortedDesc = [...meetings].sort((a, b) => new Date(b.date) - new Date(a.date));

  const filtered = sortedDesc.filter((m) => {
    const mDate = new Date(m.date);
    if (dateFrom && mDate < new Date(dateFrom)) return false;
    if (dateTo && mDate > new Date(dateTo + 'T23:59:59')) return false;
    return true;
  });

  const hasDateFilter = dateFrom || dateTo;
  const visibleRows = (showAll || hasDateFilter) ? filtered : filtered.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = filtered.length - DEFAULT_VISIBLE;

  const clearDates = () => { setDateFrom(''); setDateTo(''); setShowAll(false); };

  const showActions = !!(onEdit || onDelete);
  const headers = ['Date', 'Members', 'TM', 'DM', 'ADM', 'Done', 'Goal'];
  if (showActions) headers.push('');

  return (
    <div className="mt-4">
      <h4 className="text-sm font-semibold text-surface-700 mb-3">
        Session Progress — {teamName}
      </h4>

      {/* Line Chart — always all meetings */}
      <div className="h-48 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: 12,
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: '8px' }} />
            <Line
              type="monotone"
              dataKey="Sessions Done"
              stroke="#334155"
              strokeWidth={2}
              dot={{ r: 4, fill: '#334155' }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="Total Goal"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ r: 4, fill: '#94a3b8' }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* ── Date-range filter bar ── */}
      <div className="flex flex-wrap items-center gap-2 mb-3 p-3 bg-surface-50 rounded-xl border border-surface-200">
        <span className="text-xs font-semibold text-surface-600 shrink-0">Filter by date:</span>
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <input
            id="hist-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setShowAll(false); }}
            className="input text-xs py-1 flex-1 min-w-0"
            placeholder="From"
          />
          <span className="text-surface-400 text-xs shrink-0">→</span>
          <input
            id="hist-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setShowAll(false); }}
            className="input text-xs py-1 flex-1 min-w-0"
            placeholder="To"
          />
        </div>
        {hasDateFilter && (
          <button
            type="button"
            onClick={clearDates}
            className="text-xs text-surface-400 hover:text-red-500 transition-colors shrink-0 font-medium"
          >
            ✕ Clear
          </button>
        )}
        {hasDateFilter && (
          <span className="text-[10px] text-surface-400 shrink-0">
            {filtered.length} meeting{filtered.length !== 1 ? 's' : ''} found
          </span>
        )}
      </div>

      {/* History Table */}
      <div className="overflow-x-auto rounded-lg border border-surface-200">
        <table className="w-full text-sm">
          <thead className="bg-surface-50">
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className="text-left px-3 py-2 text-xs font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={showActions ? 8 : 7} className="px-3 py-6 text-center text-xs text-surface-400">
                  No meetings found in this date range.
                </td>
              </tr>
            ) : (
              visibleRows.map((m, i) => (
                <tr key={m._id || i} className="hover:bg-surface-50 transition-colors">
                  <td className="px-3 py-2 text-surface-700 whitespace-nowrap text-xs">
                    <div>
                      {(() => { const dt = new Date(m.date); return `${String(dt.getDate()).padStart(2,'0')}-${String(dt.getMonth()+1).padStart(2,'0')}-${dt.getFullYear()}`; })()}
                    </div>
                    {m.time && (
                      <div className="text-[10px] text-surface-400 font-normal mt-0.5">{m.time}</div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-surface-700 text-xs">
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
                  <td className="px-3 py-2"><StatusPill value={m.tm} label="TM" name={m.tmName} /></td>
                  <td className="px-3 py-2"><StatusPill value={m.dm} label="DM" name={m.dmName} /></td>
                  <td className="px-3 py-2"><StatusPill value={m.adm} label="ADM" name={m.admName} /></td>
                  <td className="px-3 py-2 font-semibold text-surface-800 text-center">{m.sessionsDone}</td>
                  <td className="px-3 py-2 text-surface-500 text-center">{m.totalGoal}</td>
                  {showActions && (
                    <td className="px-3 py-2">
                      <div className="flex gap-1.5 justify-end">
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(m)}
                            className="btn-ghost text-xs px-2 py-0.5 font-semibold text-blue-600 hover:text-blue-800"
                          >
                            Edit
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(m._id)}
                            className="btn-ghost text-xs px-2 py-0.5 font-semibold text-red-500 hover:text-red-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Show More / Less toggle — only when no date filter active */}
      {!hasDateFilter && filtered.length > DEFAULT_VISIBLE && (
        <div className="mt-3 flex items-center justify-center">
          <button
            id="hist-show-more-btn"
            type="button"
            onClick={() => setShowAll((v) => !v)}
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
