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

export default function MeetingHistory({ meetings, teamName, teamId, allParams = [] }) {
  if (!meetings || meetings.length === 0) {
    return (
      <p className="text-sm text-surface-400 py-4 text-center">No meeting history available.</p>
    );
  }

  // Sort by date ascending for chart
  const sorted = [...meetings].sort((a, b) => new Date(a.date) - new Date(b.date));

    const chartData = sorted.map((m) => {
        const valueMap = {};
        (m.parameters || []).forEach(({ parameterId, status }) => {
            valueMap[String(parameterId)] = status;
        });
        const filled = allParams.filter(p => valueMap[String(p._id)] === 'green').length;
        return {
            date: new Date(m.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
            'Params Filled': filled,
            'Total Params': allParams.length,
        };
    });

  return (
    <div className="mt-4">
      <h4 className="text-sm font-semibold text-surface-700 mb-3">
          Parameter Progress — {teamName}
      </h4>

      {/* Line Chart */}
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
              <Line type="monotone" dataKey="Params Filled" stroke="#334155" strokeWidth={2} dot={{ r: 4, fill: '#334155' }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="Total Params" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4, fill: '#94a3b8' }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* History Table */}
      <div className="overflow-x-auto rounded-lg border border-surface-200">
        <table className="w-full text-sm">
          <thead className="bg-surface-50">
            <tr>
                {['Date', 'Members', 'Params Filled', 'Filled / Total'].map((h) => (
                    <th key={h} className="text-left px-3 py-2 text-xs font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap">
                        {h}
                    </th>
                ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {sorted.map((m, i) => (
              <tr key={m._id || i} className="hover:bg-surface-50 transition-colors">
                <td className="px-3 py-2 text-surface-700 whitespace-nowrap text-xs">
                  <div>
                    {new Date(m.date).toLocaleDateString('en-IN', {
                      day: '2-digit', month: 'short', year: '2-digit',
                    })}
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
                  <td className="px-3 py-2 text-center text-xs">
                      {(() => {
                          const valueMap = {};
                          (m.parameters || []).forEach(({ parameterId, status }) => {
                              valueMap[String(parameterId)] = status;
                          });
                          const filled = allParams.filter(p => valueMap[String(p._id)] === 'green').length;
                          const pct = allParams.length > 0 ? Math.round((filled / allParams.length) * 100) : 0;
                          return (
                              <div>
                <span className={`font-bold ${pct >= 75 ? 'text-green-700' : pct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                    {filled}
                </span>
                                  <span className="text-surface-400"> / {allParams.length}</span>
                                  <div className="text-[10px] text-surface-400 mt-0.5">{pct}%</div>
                              </div>
                          );
                      })()}
                  </td>
                  <td className="px-3 py-2 text-center text-xs">
                      <span className="text-surface-400">{allParams.length}</span>
                  </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
