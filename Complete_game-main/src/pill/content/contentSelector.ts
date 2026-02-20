import { LearnerProfile } from '../types';
import orfContentGuidelines from '../../../orf_content_guidelines_with_practice_framework.json';
import { UserWordRecord } from '../types';

/**
 * Basic v1 implementation wrapper to pull ORF contents.
 * Future versions will read ORF JSON heavily for banding level logic.
 */
export const selectPassageForStudent = (
    profile: LearnerProfile,
    activityType: string
) => {
    // Return dummy text for v1 until full ORF JSON parse is hooked up.
    // Banding should check grade & tier.
    return {
        id: `passage-mock-${Date.now()}`,
        grade: profile.grade,
        tier: profile.levelTier,
        title: 'The Great Journey',
        text: 'This is a sample passage acting as a gating check. More complex words will appear here.',
        wordCount: 15
    };
};

export const selectPracticeWords = (
    profile: LearnerProfile,
    wordBank: Record<string, UserWordRecord>,
    count: number = 5
) => {
    const allWords = Object.values(wordBank);

    // 1) Words with nextDueAt <= now
    const due = allWords.filter(w => w.nextDueAt <= Date.now()).sort((a, b) => a.nextDueAt - b.nextDueAt);
    let selected = due.map(d => d.word);

    // 2) UnderReview / Practicing backlog
    if (selected.length < count) {
        const backlog = allWords
            .filter(w => !selected.includes(w.word) && (w.masteryLevel === 'RED' || w.masteryLevel === 'YELLOW'))
            .sort((a, b) => a.lastAttemptAt - b.lastAttemptAt); // Least recently attempted

        selected = [...selected, ...backlog.map(b => b.word)];
    }

    // 3) New "Seen" words (banded Defaults)
    if (selected.length < count) {
        const defaultBandedWords = ['mountain', 'river', 'valley', 'ocean', 'forest', 'desert', 'island', 'canyon', 'glacier', 'volcano'];
        const newWords = defaultBandedWords.filter(w => !selected.includes(w) && !wordBank[w]);
        selected = [...selected, ...newWords];
    }

    // Still need more? Add pure fallback
    if (selected.length < count) {
        const fallbacks = ['apple', 'banana', 'cherry', 'elephant', 'giraffe', 'lion', 'tiger', 'bear'];
        const additional = fallbacks.filter(w => !selected.includes(w));
        selected = [...selected, ...additional];
    }

    return selected.slice(0, count);
};
