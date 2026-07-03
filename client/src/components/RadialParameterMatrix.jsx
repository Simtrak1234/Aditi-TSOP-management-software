import { ResponsiveContainer, RadialBarChart, RadialBar, Tooltip, Legend } from 'recharts';

export default function RadialParameterMatrix({ meetings }) {
    if (!meetings?.length) return null;

    // Aggregate compliance vectors across top distinct core functional components
    let technicalCount = 0, structuralCount = 0, operationsCount = 0;
    let technicalTotal = 0, structuralTotal = 0, operationsTotal = 0;

    meetings.forEach(m => {
        (m.parameters || []).forEach(p => {
            const isFilled = p.value === 'yes';
            // Sort aggregation criteria relative to custom system schema
            if (p.category === 'Technical') { technicalTotal++; if (isFilled) technicalCount++; }
            if (p.category === 'Structure') { structuralTotal++; if (isFilled) structuralCount++; }
            if (p.category === 'Operations') { operationsTotal++; if (isFilled) operationsCount++; }
        });
    });

    const data = [
        { name: 'Operations', uv: operationsTotal ? Math.round((operationsCount / operationsTotal) * 100) : 0, fill: '#0ea5e9' },
        { name: 'Structure', uv: structuralTotal ? Math.round((structuralCount / structuralTotal) * 100) : 0, fill: '#6366f1' },
        { name: 'Technical', uv: technicalTotal ? Math.round((technicalCount / technicalTotal) * 100) : 0, fill: '#ff3366' },
    ];

    return (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
            <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Target Focus</span>
                <h3 className="text-base font-bold text-slate-800">Category Compliance</h3>
            </div>

            <div className="h-56 relative my-2 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart cx="50%" cy="50%" innerRadius="30%" outerRadius="100%" barSize={8} data={data} startAngle={90} endAngle={-270}>
                        <RadialBar minAngle={15} background clockWise dataKey="uv" radius={10} />
                        <Tooltip contentStyle={{ borderRadius: '8px', fontSize: 11 }} formatter={(value) => [`${value}%`, 'Fulfillment Rate']} />
                    </RadialBarChart>
                </ResponsiveContainer>
                {/* Micro center label target overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-4">
                    <span className="text-xs font-semibold text-slate-400">Avg Compliance</span>
                    <span className="text-xl font-black text-slate-800">
                        {Math.round(data.reduce((acc, curr) => acc + curr.uv, 0) / data.length)}%
                    </span>
                </div>
            </div>

            {/* Custom high-fidelity inline legend mapping layout */}
            <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-50">
                {data.reverse().map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.fill }} />
                            <span className="text-slate-500 font-medium">{item.name}</span>
                        </div>
                        <span className="font-bold text-slate-700">{item.uv}%</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
