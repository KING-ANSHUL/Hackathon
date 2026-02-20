import { PILLEvent, RingStateDaily } from '../types';

/**
 * Pure function to update daily rings.
 * Rule: Progress can only move forward, never backwards (even if they fail an exercise).
 */
export const applyEventToRings = (currentRings: RingStateDaily, event: PILLEvent): RingStateDaily => {
    const newRings = { ...currentRings };

    if (event.type === 'READ_PROGRESS') {
        const { durationSeconds } = event.payload;
        if (durationSeconds > 0) {
            newRings.readSeconds += durationSeconds;
        }
    } else if (event.type === 'RING_PROGRESS') {
        const { activityType, durationSeconds } = event.payload;
        if (activityType === 'READING' && durationSeconds > 0) {
            newRings.readSeconds += durationSeconds;
        }
    } else if (event.type === 'WORD_ATTEMPT') {
        newRings.wordPower += 1;
    } else if (event.type === 'MEANING_CHECK_DONE') {
        // Increment for attempt; optional bonus can be handled if needed
        newRings.meaning += 1;
    }

    return newRings;
};
