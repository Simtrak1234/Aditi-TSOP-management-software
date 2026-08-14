/**
 * Utility for exporting parameter data and meeting records as CSV for reporting.
 */

// Helper to escape CSV cell content properly
const escapeCSV = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    // Replace quotes with double quotes and wrap in quotes
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
};

/**
 * Downloads a CSV string as a file in the browser
 */
export const downloadCSV = (filename, csvContent) => {
    // UTF-8 BOM (\uFEFF) to ensure proper character rendering in Excel & Google Sheets
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

/**
 * Export meeting and parameter data for a team as a CSV file.
 * @param {Object} options
 * @param {string} options.teamName
 * @param {Array} options.meetings
 * @param {Array} options.allParameters
 */
export const exportTeamMeetingDataCSV = ({ teamName = 'Team', meetings = [], allParameters = [] }) => {
    if (!meetings || meetings.length === 0) {
        alert('No meeting data available to export.');
        return;
    }

    // Parameter map for lookups
    const paramMap = {};
    allParameters.forEach(p => {
        paramMap[String(p._id)] = p.name;
    });

    // Collect all unique custom parameter IDs present in meetings
    const customParamIdsSet = new Set();
    meetings.forEach(m => {
        (m.parameters || []).forEach(p => {
            if (p.parameterId && !String(p.parameterId).startsWith('core-')) {
                customParamIdsSet.add(String(p.parameterId));
            }
        });
    });

    const customParamIds = Array.from(customParamIdsSet);

    // Define headers
    const baseHeaders = [
        'Date',
        'Time',
        'Team Name',
        'TM Status',
        'TM Name',
        'DM Status',
        'DM Name',
        'ADM Status',
        'ADM Name',
        'TAC Present',
        'TAC Name',
        'Members Present Count',
        'Present Member Names',
        'Total Team Members',
        'All Team Member Names',
        'Total Goal',
        'Sessions Done',
        'Center Feedback Meetings',
    ];

    // Custom parameter headers (Value and Status columns for each parameter)
    const paramHeaders = [];
    customParamIds.forEach(id => {
        const pName = paramMap[id] || `Parameter (${id})`;
        paramHeaders.push(`${pName} (Value)`);
        paramHeaders.push(`${pName} (Status)`);
    });

    const allHeaders = [...baseHeaders, ...paramHeaders];

    // Sort meetings by date descending
    const sortedMeetings = [...meetings].sort((a, b) => new Date(b.date) - new Date(a.date));

    // Build rows
    const rows = sortedMeetings.map(m => {
        const dateStr = m.date ? new Date(m.date).toISOString().slice(0, 10) : '';
        const timeStr = m.time || '';
        const memberNamesStr = (m.memberNames || []).filter(Boolean).join('; ');
        const totalMemberNamesStr = (m.totalMemberNames || []).filter(Boolean).join('; ');

        const meetingParamValueMap = {};
        (m.parameters || []).forEach(p => {
            meetingParamValueMap[String(p.parameterId)] = p;
        });

        const baseRow = [
            escapeCSV(dateStr),
            escapeCSV(timeStr),
            escapeCSV(teamName),
            escapeCSV(m.tm || 'no'),
            escapeCSV(m.tmName || ''),
            escapeCSV(m.dm || 'no'),
            escapeCSV(m.dmName || ''),
            escapeCSV(m.adm || 'no'),
            escapeCSV(m.admName || ''),
            escapeCSV(m.tac || 'no'),
            escapeCSV(m.tacName || ''),
            escapeCSV(m.members ?? 0),
            escapeCSV(memberNamesStr),
            escapeCSV(m.totalMembers ?? 0),
            escapeCSV(totalMemberNamesStr),
            escapeCSV(m.totalGoal ?? 0),
            escapeCSV(m.sessionsDone ?? 0),
            escapeCSV(m.centerFeedbackMeetings ?? 0),
        ];

        const paramRow = [];
        customParamIds.forEach(id => {
            const pData = meetingParamValueMap[id];
            paramRow.push(escapeCSV(pData?.value ?? ''));
            paramRow.push(escapeCSV(pData?.status ?? 'empty'));
        });

        return [...baseRow, ...paramRow].join(',');
    });

    const csvContent = [allHeaders.map(escapeCSV).join(','), ...rows].join('\n');
    const filename = `${teamName.toLowerCase().replace(/\s+/g, '_')}_parameter_data_${new Date().toISOString().slice(0, 10)}.csv`;

    downloadCSV(filename, csvContent);
};

/**
 * Export parameter configurations as a CSV file.
 * @param {Array} parameters
 * @param {string} title
 */
export const exportParametersConfigCSV = (parameters = [], title = 'Parameters_Report') => {
    if (!parameters || parameters.length === 0) {
        alert('No parameter configuration data available to export.');
        return;
    }

    const headers = [
        'Parameter Name',
        'Category',
        'Type',
        'Target Value',
        'Green Condition',
        'Yellow Condition',
        'Red Condition',
        'Applicable Teams',
        'Applicable Domains',
        'Description / Hint',
    ];

    const rows = parameters.map(p => [
        escapeCSV(p.name || ''),
        escapeCSV(p.category || ''),
        escapeCSV(p.type || ''),
        escapeCSV(p.targetValue ?? ''),
        escapeCSV(p.greenCondition || ''),
        escapeCSV(p.yellowCondition || ''),
        escapeCSV(p.redCondition || ''),
        escapeCSV((p.teams || []).join('; ')),
        escapeCSV((p.domains || []).join('; ')),
        escapeCSV(p.hint || p.description || ''),
    ].join(','));

    const csvContent = [headers.map(escapeCSV).join(','), ...rows].join('\n');
    const filename = `${title.toLowerCase().replace(/\s+/g, '_')}_config_${new Date().toISOString().slice(0, 10)}.csv`;

    downloadCSV(filename, csvContent);
};