import { LearnerProfile, MissionPlan, MissionPhase } from '../types';

/**
 * Creates a deterministic mission planner based on the requested phase timing.
 * Warm-up (2m) -> Core (5m) -> Application Reading (5m) -> Cool down (1-2m)
 */
export const createMissionPlan = (profile: LearnerProfile): MissionPlan => {
    const isGrammarFocused = profile.archetypePrimary === 'B' || profile.archetypePrimary === 'D';
    const coreActivity = isGrammarFocused ? 'Grammar' : 'Talkers';

    // Choose Application based loosely on tier or simple logic
    let applicationActivity = 'ReadingArena';
    if (profile.levelTier === 'TIER_1' || profile.levelTier === 'TIER_2') {
        applicationActivity = 'Wonderland'; // Assuming simpler reading happens in wonderland for tier 1/2
    }

    return {
        id: `mission-${Date.now()}`,
        pointsReward: 100,
        activities: [
            {
                id: 'warmup',
                phase: 'WARM_UP' as MissionPhase,
                type: 'VocabVault', // Due words
                durationMinutes: 2,
            },
            {
                id: 'core',
                phase: 'CORE' as MissionPhase,
                type: coreActivity,
                durationMinutes: 5,
            },
            {
                id: 'application',
                phase: 'APPLICATION' as MissionPhase,
                type: applicationActivity,
                durationMinutes: 5,
            },
            {
                id: 'cooldown',
                phase: 'COOL_DOWN' as MissionPhase,
                type: 'SuccessActivity', // e.g. a light review or summary
                durationMinutes: 2,
            }
        ]
    };
};

export const createDailyRingGoals = (profile: LearnerProfile) => ({
    readGoal: 900,   // 15 minutes max
    wordPowerGoal: 20,
    meaningGoal: 5,
});
