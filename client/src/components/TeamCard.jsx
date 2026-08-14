import { useState } from 'react';
import MeetingHistory from './MeetingHistory';
import { Link } from 'react-router-dom';

const COLOR_STYLES = {
    red: {
        border: 'border-l-red-500',
        dot: 'bg-red-500',
        headerBg: 'hover:bg-red-50',
        expandedBg: 'bg-red-50/40',
    },
    amber: {
        border: 'border-l-amber-500',
        dot: 'bg-amber-400',
        headerBg: 'hover:bg-amber-50',
        expandedBg: 'bg-amber-50/40',
    },
    green: {
        border: 'border-l-green-500',
        dot: 'bg-green-500',
        headerBg: 'hover:bg-green-50',
        expandedBg: 'bg-green-50/30',
    },
};

function StatusBadge({ label, value, name }) {
    const cls = {
        yes: 'bg-green-100 text-green-700 border-green-200',
        no: 'bg-red-100 text-red-700 border-red-200',
        'in progress': 'bg-amber-100 text-amber-700 border-amber-200',
    }[value] || 'bg-red-100 text-red-700 border-red-200';

    const icon = { yes: '✓', no: '✗', 'in progress': '~' }[value] || '✗';

    return (
        <span
            className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${cls}`}
            title={name ? `${label}: ${name}` : undefined}
        >
      <span className="font-bold">{label}</span>
      <span>{icon}</span>
            {value === 'yes' && name && <span className="text-[10px] opacity-75 font-normal">({name})</span>}
    </span>
    );
}

export default function TeamCard({ team, allParams = [] }) {
    const [expanded, setExpanded] = useState(false);
    const { color, failedConstraints, latest } = team;
    const styles = COLOR_STYLES[color] || COLOR_STYLES.green;

    const attentionParams = (() => {
        if (!latest?.parameters || !allParams.length) return [];
        const valueMap = {};
        latest.parameters.forEach(({ parameterId, value, status }) => {
            valueMap[String(parameterId)] = { value, status };
        });
        return allParams.filter(p => {
            const s = valueMap[String(p._id)]?.status;
            return !s || s === 'empty' || s === 'red';
        });
    })();

    return (
        <div
            id={`team-card-${team._id}`}
            className={`bg-white rounded-xl border border-surface-200 border-l-4 ${styles.border} shadow-sm overflow-hidden transition-shadow hover:shadow-md`}
        >
            {/* ── Accordion Header Row ── */}
            <button
                onClick={() => setExpanded((e) => !e)}
                aria-expanded={expanded}
                className={`w-full text-left px-4 py-3.5 flex items-center gap-4 transition-colors ${styles.headerBg}`}
            >
                {/* Color dot */}
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${styles.dot}`} />

                {/* Team name + TAC + Domain */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <Link
                            to={`/teams/${team._id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-semibold text-surface-900 text-sm hover:underline hover:text-blue-700"
                        >
                            {team.name}
                        </Link>
                        {latest?.tac === 'yes' && latest?.tacName && (
                            <span className="text-xs text-surface-400">TAC: {latest.tacName}</span>
                        )}
                        {team.domain && (
                            <span className="text-xs bg-surface-100 text-surface-500 px-2 py-0.5 rounded-full border border-surface-200">
                {team.domain}
              </span>
                        )}
                    </div>
                </div>

                {/* Attention params (replaces TM/DM/ADM badges) */}
                {attentionParams.length > 0 ? (
                    <div className="hidden md:flex items-center gap-1 flex-shrink-0">
                        {attentionParams.slice(0, 3).map((p) => (
                            <span key={p._id} className="text-xs bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded-full font-medium whitespace-nowrap">
                {p.name}
            </span>
                        ))}
                        {attentionParams.length > 3 && (
                            <span className="text-xs text-red-500 font-medium">+{attentionParams.length - 3}</span>
                        )}
                    </div>
                ) : latest && allParams.length > 0 ? (
                    <span className="hidden md:inline text-xs text-green-600 font-semibold bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
        ✓ All params filled
    </span>
                ) : null}



                {/* Chevron */}
                <svg
                    className={`w-4 h-4 text-surface-400 flex-shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* ── Expanded Body ── */}
            {expanded && (
                <div className={`border-t border-surface-100 px-5 pb-5 pt-4 ${styles.expandedBg}`}>

                    {/* Mobile: show badges + progress here */}
                    <div className="flex flex-wrap gap-3 mb-4">
                        {/* Attention params in expanded view */}
                        {attentionParams.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mb-4">
                                <span className="text-[10px] text-surface-500 font-semibold uppercase tracking-wide w-full">Needs attention</span>
                                {attentionParams.map((p) => (
                                    <span key={p._id} className="text-xs bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded-full font-medium">
                {p.name}
            </span>
                                ))}
                            </div>
                        )}

                        {/* Members */}
                        {latest && (
                            <div className="flex flex-col items-end gap-1.5 ml-auto text-right text-xs">
                                <div>
                                    <span className="font-semibold text-surface-800">{latest.members ?? '—'}</span>
                                    <span className="text-surface-400 ml-1 font-medium">present</span>
                                    {latest.memberNames && latest.memberNames.filter(Boolean).length > 0 && (
                                        <span className="text-surface-500 block max-w-xs truncate" title={latest.memberNames.filter(Boolean).join(', ')}>
                      ({latest.memberNames.filter(Boolean).join(', ')})
                    </span>
                                    )}
                                </div>
                                <div>
                                    <span className="font-semibold text-surface-800">{latest.totalMembers ?? '—'}</span>
                                    <span className="text-surface-400 ml-1 font-medium">total team size</span>
                                    {latest.totalMemberNames && latest.totalMemberNames.filter(Boolean).length > 0 && (
                                        <span className="text-surface-500 block max-w-xs truncate" title={latest.totalMemberNames.filter(Boolean).join(', ')}>
                      ({latest.totalMemberNames.filter(Boolean).join(', ')})
                    </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Meeting History chart + table */}
                    <MeetingHistory meetings={team.meetings} teamName={team.name} allParams={allParams} />        </div>
            )}
        </div>
    );
}