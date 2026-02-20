import { UserWordRecord } from '../types';

const ONE_DAY = 24 * 60 * 60 * 1000;

/**
 * Pure function to calculate new word mastery state based on WORD_RESULT event.
 * If YELLOW, do not demote state (e.g. from GREEN back to YELLOW/RED).
 */
export const updateWordMastery = (
    record: UserWordRecord | undefined,
    word: string,
    result: 'GREEN' | 'YELLOW' | 'RED'
): UserWordRecord => {
    const defaultRecord: UserWordRecord = {
        word,
        masteryLevel: 'RED',
        nextDueAt: Date.now(),
        attempts: 0,
        lastAttemptAt: Date.now(),
        streakCorrect: 0,
    };

    const curr = record || defaultRecord;
    let newLevel = curr.masteryLevel;
    let nextDue = curr.nextDueAt;
    let newStreak = curr.streakCorrect;

    const intervals = [1, 3, 7, 14]; // days

    if (result === 'GREEN') {
        newStreak += 1;
        newLevel = 'GREEN';
        const intervalIndex = Math.min(newStreak - 1, intervals.length - 1);
        nextDue = Date.now() + ONE_DAY * intervals[intervalIndex];
    } else if (result === 'RED') {
        newLevel = 'RED';
        newStreak = 0;
        nextDue = Date.now(); // Due immediately
    } else if (result === 'YELLOW') {
        // low ASR noise, do not demote if already GREEN, do not reset streak
        if (curr.masteryLevel === 'RED') {
            newLevel = 'YELLOW';
            nextDue = Date.now() + ONE_DAY * 1;
        } else if (curr.masteryLevel === 'YELLOW') {
            newLevel = 'YELLOW';
            nextDue = Date.now() + ONE_DAY * 1;
        }
        // If it was GREEN, stays GREEN, nextDue unchanged
    }

    return {
        ...curr,
        masteryLevel: newLevel,
        nextDueAt: nextDue,
        attempts: curr.attempts + 1,
        lastAttemptAt: Date.now(),
        streakCorrect: newStreak,
    };
};
