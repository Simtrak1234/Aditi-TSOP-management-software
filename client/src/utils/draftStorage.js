/**
 * Utility for managing meeting data drafts in browser localStorage.
 */

export const getMeetingDraftKey = (teamId, meetingId = 'new') => {
    const cleanTeamId = teamId || 'default';
    const cleanMeetingId = meetingId || 'new';
    return `tsop_meeting_draft_${cleanTeamId}_${cleanMeetingId}`;
};

/**
 * Save draft data to localStorage
 */
export const saveMeetingDraft = (teamId, meetingId, form, paramValues) => {
    if (!teamId) return;
    const key = getMeetingDraftKey(teamId, meetingId);
    const payload = {
        form,
        paramValues,
        savedAt: new Date().toISOString()
    };
    try {
        localStorage.setItem(key, JSON.stringify(payload));
    } catch (err) {
        console.error('Failed to save meeting draft to localStorage:', err);
    }
};

/**
 * Retrieve draft data from localStorage
 */
export const getMeetingDraft = (teamId, meetingId) => {
    if (!teamId) return null;
    const key = getMeetingDraftKey(teamId, meetingId);
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.form && parsed.paramValues) {
            return parsed;
        }
    } catch (err) {
        console.error('Failed to read meeting draft from localStorage:', err);
    }
    return null;
};

/**
 * Clear draft data from localStorage
 */
export const clearMeetingDraft = (teamId, meetingId) => {
    if (!teamId) return;
    const key = getMeetingDraftKey(teamId, meetingId);
    try {
        localStorage.removeItem(key);
    } catch (err) {
        console.error('Failed to clear meeting draft from localStorage:', err);
    }
};

/**
 * Check if a draft exists for a team/meeting
 */
export const hasMeetingDraft = (teamId, meetingId = 'new') => {
    return !!getMeetingDraft(teamId, meetingId);
};