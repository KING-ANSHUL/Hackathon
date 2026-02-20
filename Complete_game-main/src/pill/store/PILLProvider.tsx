import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { LearnerProfile, MissionPlan, RingStateDaily, UserWordRecord, PILLEvent } from '../types';
import { createDailyRingGoals, createMissionPlan } from '../engine/missionPlanner';
import { emitEvent, pillEventBus } from '../events/eventBus';
import { applyEventToRings } from '../engine/ringsEngine';
import { updateWordMastery } from '../engine/wordMasteryEngine';

type PILLState = {
    profile: LearnerProfile | null;
    ringStateDaily: RingStateDaily | null;
    missionPlan: MissionPlan | null;
    wordBank: Record<string, UserWordRecord>; // word -> record
    eventsQueue: PILLEvent[]; // Local queue mirroring bus if needed
};

type PILLAction =
    | { type: 'SET_PROFILE'; payload: LearnerProfile }
    | { type: 'NEW_MISSION' }
    | { type: 'PROCESS_EVENT'; payload: PILLEvent }
    | { type: 'LOAD_STATE'; payload: PILLState };

const defaultState: PILLState = {
    profile: null,
    ringStateDaily: null,
    missionPlan: null,
    wordBank: {},
    eventsQueue: [],
};

const PILLContext = createContext<{ state: PILLState; dispatch: React.Dispatch<PILLAction> } | undefined>(undefined);

const pillReducer = (state: PILLState, action: PILLAction): PILLState => {
    switch (action.type) {
        case 'LOAD_STATE': {
            const loaded = action.payload;
            const today = new Date().toISOString().split('T')[0];
            if (loaded.ringStateDaily && loaded.ringStateDaily.date !== today) {
                loaded.ringStateDaily.date = today;
                loaded.ringStateDaily.readSeconds = 0;
                loaded.ringStateDaily.wordPower = 0;
                loaded.ringStateDaily.meaning = 0;
            }
            return loaded;
        }
        case 'SET_PROFILE': {
            const ringGoals = createDailyRingGoals(action.payload);
            return {
                ...state,
                profile: action.payload,
                ringStateDaily: {
                    ...ringGoals,
                    readSeconds: 0,
                    wordPower: 0,
                    meaning: 0,
                    date: new Date().toISOString().split('T')[0],
                }
            };
        }
        case 'NEW_MISSION':
            if (!state.profile) return state;
            return {
                ...state,
                missionPlan: createMissionPlan(state.profile)
            };
        case 'PROCESS_EVENT': {
            const event = action.payload;

            let nextRings = state.ringStateDaily;
            let nextWordBank = { ...state.wordBank };

            if (nextRings) {
                nextRings = applyEventToRings(nextRings, event);
            }

            if (event.type === 'WORD_RESULT') {
                const { word, result } = event.payload;
                nextWordBank[word] = updateWordMastery(nextWordBank[word], word, result);
            }

            return {
                ...state,
                ringStateDaily: nextRings,
                wordBank: nextWordBank,
                eventsQueue: [...state.eventsQueue, event]
            };
        }
        default:
            return state;
    }
};

export const PILLProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [state, dispatch] = useReducer(pillReducer, defaultState);

    // Hook up event bus to reducer
    useEffect(() => {
        const unsubscribe = pillEventBus.subscribe((event) => {
            dispatch({ type: 'PROCESS_EVENT', payload: event });
        });
        return unsubscribe;
    }, []);

    // Simple local storage persistence
    useEffect(() => {
        const saved = localStorage.getItem('pill_app_state');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                dispatch({ type: 'LOAD_STATE', payload: parsed });
            } catch (e) {
                console.error("Failed to load state", e);
            }
        }
    }, []);

    useEffect(() => {
        if (state !== defaultState) {
            localStorage.setItem('pill_app_state', JSON.stringify(state));
        }
    }, [state]);

    return (
        <PILLContext.Provider value={{ state, dispatch }}>
            {children}
        </PILLContext.Provider>
    );
};

export const usePILL = () => {
    const context = useContext(PILLContext);
    if (!context) throw new Error('usePILL must be used within PILLProvider');
    return context.state;
};

export const usePILLDispatch = () => {
    const context = useContext(PILLContext);
    if (!context) throw new Error('usePILLDispatch must be used within PILLProvider');
    return context.dispatch;
};

export { emitEvent };
