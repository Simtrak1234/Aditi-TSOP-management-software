import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export default function ParamDistributionChart({ meetings }) {
    // Transform chronological meeting logs into categorized stack parameters
    const chartData = [...meetings].reverse().map(m => {
        const valueMap = {};
        (m.parameters || []).forEach(p => { valueMap[p.parameterId] = p.value; });

        // Count statuses per historical event node
        let done = 0, partial = 0, attention = 0;
        (m.parameters || []).forEach(p => {
            if (p.value === 'yes') done++;
            else if (p.value === 'in progress') partial++;
            else attention++;
        });

        return {
            date: new Date(m.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
            'Fulfilling': done,
            'Partial': partial,
            'Needs Attention': attention
        };
    });

    return (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <div className="mb-4">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Parameter Fulfillment</span>
                <h3 className="text-base font-bold text-slate-800">Historical Distribution</h3>
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }} barSize={16}>
                        <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                        <Tooltip
                            cursor={{ fill: '#f8fafc', radius: 8 }}
                            contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.05)' }}
                        />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: '12px' }} />
                        {/* Stacked structure utilizing clean, rounded design parameters */}
                        <Bar dataKey="Fulfilling" stackId="paramStack" fill="#10b981" radius={[0, 0, 4, 4]} />
                        <Bar dataKey="Partial" stackId="paramStack" fill="#f59e0b" />
                        <Bar dataKey="Needs Attention" stackId="paramStack" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
