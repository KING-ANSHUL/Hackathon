export type RingStateDaily = {
  readSeconds: number;
  readGoal: number;
  wordPower: number;
  wordPowerGoal: number;
  meaning: number;
  meaningGoal: number;
  date: string; // YYYY-MM-DD
};

export type UserWordRecord = {
  word: string;
  masteryLevel: 'RED' | 'YELLOW' | 'GREEN';
  nextDueAt: number; // timestamp
  attempts: number;
  lastAttemptAt: number;
  streakCorrect: number;
};

export type LearnerProfile = {
  id: string;
  grade: number;
  levelTier: string;
  totalPoints: number;
  childName?: string;
  hobby?: string;
  friendName?: string;
  favoriteThing?: string;
  languagePref?: string;
  archetypePrimary?: string;
  skillConfidence?: Record<string, number>;
};

export type MissionPhase = 'WARM_UP' | 'CORE' | 'APPLICATION' | 'COOL_DOWN';

export type MissionPlan = {
  id: string;
  activities: {
    id: string;
    phase: MissionPhase;
    type: string;
    durationMinutes: number;
  }[];
  pointsReward: number;
};

export type PILLEventType =
  | 'WORD_RESULT'
  | 'ACTIVITY_COMPLETED'
  | 'MISSION_COMPLETED'
  | 'RING_PROGRESS'
  | 'READ_PROGRESS'
  | 'MISSION_STARTED'
  | 'ACTIVITY_STARTED'
  | 'WORD_ATTEMPT'
  | 'MEANING_CHECK_DONE'
  | 'SESSION_ENDED'
  | 'FALLBACK_MODE_ENABLED';

export type PILLEvent = {
  id: string;
  type: PILLEventType;
  timestamp: number;
  payload: any;
};
