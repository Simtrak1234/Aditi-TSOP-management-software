import { useEffect, useRef } from 'react';
import { evaluateParam } from '../utils/paramEval';

// ─── Helpers ──────────────────────────────────────────────────────
const getMeetingPct = (meeting, allParams) => {
    if (!allParams.length) return 0;
    const valueMap = {};
    (meeting?.parameters || []).forEach(({ parameterId, value, status }) => {
        // support both plain values and {value, status} objects
        valueMap[String(parameterId)] = typeof value === 'object' && value !== null
            ? value
            : { value, status };
    });
    const green = allParams.filter(p => evaluateParam(p, valueMap[String(p._id)]) === 'green').length;
    return Math.round((green / allParams.length) * 100);
};

const fmtShortDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '';

// ─── Stat Tile ────────────────────────────────────────────────────
function Tile({ label, value, sub, accentColor }) {
    return (
        <div className="bg-surface-50 rounded-xl p-4 flex flex-col gap-1 border border-surface-100">
            <span className="text-[10px] text-surface-400 font-semibold uppercase tracking-wider">{label}</span>
            <span className="text-2xl font-bold" style={{ color: accentColor || 'inherit' }}>{value}</span>
            {sub && <span className="text-[10px] text-surface-400">{sub}</span>}
        </div>
    );
}

// ─── Trend Line Chart (canvas) ────────────────────────────────────
function TrendChart({ meetings, allParams }) {
    const canvasRef = useRef(null);
    const chartRef = useRef(null);

    const sorted = [...meetings].sort((a, b) => new Date(a.date) - new Date(b.date));
    const labels = sorted.map(m => fmtShortDate(m.date));
    const data = sorted.map(meeting => getMeetingPct(meeting, allParams));

    useEffect(() => {
        if (!canvasRef.current || !window.Chart) return;
        if (chartRef.current) chartRef.current.destroy();
        const isDark = matchMedia('(prefers-color-scheme: dark)').matches;
        const gridColor = isDark ? '#2c2c2a' : '#e1e0d9';
        const mutedColor = isDark ? '#898781' : '#898781';
        chartRef.current = new window.Chart(canvasRef.current, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Completion %',
                    data,
                    borderColor: '#2a78d6',
                    backgroundColor: 'rgba(42,120,214,0.07)',
                    borderWidth: 2,
                    pointBackgroundColor: data.map(v => v >= 75 ? '#1baf7a' : v >= 50 ? '#eda100' : '#e34948'),
                    pointBorderColor: isDark ? '#1a1a19' : '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    fill: true,
                    tension: 0.35,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { color: gridColor }, ticks: { color: mutedColor, font: { size: 10 } } },
                    y: {
                        min: 0, max: 100,
                        grid: { color: gridColor },
                        ticks: { color: mutedColor, font: { size: 10 }, callback: v => v + '%' }
                    }
                }
            }
        });
        return () => { if (chartRef.current) chartRef.current.destroy(); };
    }, [meetings, allParams]);

    return (
        <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <p className="text-sm font-semibold text-surface-700 mb-1">Completion trend</p>
            <p className="text-[10px] text-surface-400 mb-4">% of parameters filled per meeting</p>
            <div style={{ position: 'relative', height: '180px' }}>
                <canvas ref={canvasRef} role="img" aria-label="Line chart of parameter completion per meeting" />
            </div>
        </div>
    );
}

// ─── Category Bar Chart (canvas) ─────────────────────────────────
function CategoryChart({ meetings, allParams }) {
    const canvasRef = useRef(null);
    const chartRef = useRef(null);

    // Group params by category
    const categories = {};
    allParams.forEach(p => {
        (categories[p.category] = categories[p.category] || []).push(p);
    });

    const catLabels = Object.keys(categories);
    const catData = catLabels.map(cat => {
        const params = categories[cat];
        let total = 0, count = 0;
        meetings.forEach(meeting => {
            const valueMap = {};
            (meeting?.parameters || []).forEach(({ parameterId, value, status }) => {
                // support both plain values and {value, status} objects
                valueMap[String(parameterId)] = typeof value === 'object' && value !== null
                    ? value
                    : { value, status };
            });            params.forEach(p => {
                total += evaluateParam(p, valueMap[String(p._id)]) === 'green' ? 1 : 0;
                count++;
            });
        });
        return count > 0 ? Math.round((total / count) * 100) : 0;
    });

    useEffect(() => {
        if (!canvasRef.current || !window.Chart) return;
        if (chartRef.current) chartRef.current.destroy();
        const isDark = matchMedia('(prefers-color-scheme: dark)').matches;
        const gridColor = isDark ? '#2c2c2a' : '#e1e0d9';
        const mutedColor = isDark ? '#898781' : '#898781';
        chartRef.current = new window.Chart(canvasRef.current, {
            type: 'bar',
            data: {
                labels: catLabels,
                datasets: [{
                    data: catData,
                    backgroundColor: catData.map(v => v >= 75 ? 'rgba(27,175,122,0.85)' : v >= 50 ? 'rgba(237,161,0,0.85)' : 'rgba(227,73,72,0.85)'),
                    borderRadius: 4,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: {
                    x: { min: 0, max: 100, grid: { color: gridColor }, ticks: { color: mutedColor, font: { size: 10 }, callback: v => v + '%' } },
                    y: { grid: { display: false }, ticks: { color: mutedColor, font: { size: 10 } } }
                }
            }
        });
        return () => { if (chartRef.current) chartRef.current.destroy(); };
    }, [meetings, allParams]);

    return (
        <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <p className="text-sm font-semibold text-surface-700 mb-1">Category breakdown</p>
            <p className="text-[10px] text-surface-400 mb-4">Avg completion by category</p>
            <div style={{ position: 'relative', height: '180px' }}>
                <canvas ref={canvasRef} role="img" aria-label="Horizontal bar chart of completion by category" />
            </div>
        </div>
    );
}

// ─── Heatmap ─────────────────────────────────────────────────────
function Heatmap({ meetings, allParams }) {
    if (!allParams.length || !meetings.length) return null;
    const sorted = [...meetings].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

    const getStatus = (meeting, param) => {
        const valueMap = {};
        (meeting?.parameters || []).forEach(({ parameterId, value, status }) => {
            // support both plain values and {value, status} objects
            valueMap[String(parameterId)] = typeof value === 'object' && value !== null
                ? value
                : { value, status };
        });        return evaluateParam(param, valueMap[String(param._id)]);
    };

    const cellStyle = {
        green: 'bg-green-100 text-green-700 border-green-200',
        yellow: 'bg-amber-100 text-amber-700 border-amber-200',
        red: 'bg-red-100 text-red-700 border-red-200',
        empty: 'bg-surface-50 text-surface-300 border-surface-100',
    };
    const cellIcon = { green: '✓', yellow: '~', red: '✗', empty: '—' };

    return (
        <div className="bg-white rounded-xl border border-surface-200 p-5 shadow-sm">
            <p className="text-sm font-semibold text-surface-700 mb-1">Parameter heatmap</p>
            <p className="text-[10px] text-surface-400 mb-4">Each parameter's status across recent meetings</p>
            <div className="overflow-x-auto">
                <table className="text-[10px] border-separate" style={{ borderSpacing: '3px' }}>
                    <thead>
                    <tr>
                        <th className="text-left text-surface-400 font-normal px-2 py-1 whitespace-nowrap">Parameter</th>
                        {sorted.map(m => (
                            <th key={m._id} className="text-surface-400 font-normal px-2 py-1 whitespace-nowrap">{fmtShortDate(m.date)}</th>
                        ))}
                    </tr>
                    </thead>
                    <tbody>
                    {allParams.map(p => (
                        <tr key={p._id}>
                            <td className="text-surface-600 px-2 py-1 whitespace-nowrap font-medium">{p.name}</td>
                            {sorted.map(m => {
                                const s = getStatus(m, p);
                                return (
                                    <td key={m._id} className={`text-center px-2 py-1 rounded border font-semibold ${cellStyle[s]}`}>
                                        {cellIcon[s]}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
            <div className="flex gap-3 mt-3">
                {[['green','bg-green-100 text-green-700','Filled'],['yellow','bg-amber-100 text-amber-700','Partial'],['red','bg-red-100 text-red-700','Missing'],['empty','bg-surface-50 text-surface-400','Empty']].map(([k,cls,l]) => (
                    <span key={k} className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${cls}`}>{l}</span>
                ))}
            </div>
        </div>
    );
}

// ─── Main export ──────────────────────────────────────────────────
export default function ParameterPerformanceSection({ meetings, allParams }) {
    useEffect(() => {
        if (!window.Chart) {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js';
            document.head.appendChild(s);
        }
    }, []);

    if (!meetings.length || !allParams.length) return null;

    const sorted = [...meetings].sort((a, b) => new Date(a.date) - new Date(b.date));
    const pcts = sorted.map(m => getMeetingPct(m, allParams));
    const avg = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
    const best = Math.max(...pcts);
    const latest = pcts[pcts.length - 1];
    const delta = pcts.length > 1 ? latest - pcts[pcts.length - 2] : 0;
    const deltaColor = delta >= 0 ? '#1baf7a' : '#e34948';

    return (
        <div className="flex flex-col gap-4">
            {/* Section label */}
            <p className="text-xs text-surface-500 font-semibold uppercase tracking-wider">Parameter Performance</p>

            {/* Stat tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Tile label="Avg completion" value={`${avg}%`} accentColor={avg >= 75 ? '#1baf7a' : avg >= 50 ? '#eda100' : '#e34948'} />
                <Tile label="Best meeting" value={`${best}%`} accentColor="#1baf7a" />
                <Tile label="Latest score" value={`${latest}%`} accentColor={latest >= 75 ? '#1baf7a' : latest >= 50 ? '#eda100' : '#e34948'} sub={`${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta)}% vs prev`} />
                <Tile label="Params tracked" value={allParams.length} sub="across all meetings" />
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TrendChart meetings={meetings} allParams={allParams} />
                <CategoryChart meetings={meetings} allParams={allParams} />
            </div>

            {/* Heatmap */}
            <div className="max-h-80 overflow-y-auto pr-1">
                <Heatmap meetings={meetings} allParams={allParams} />
            </div>
        </div>
    );
}