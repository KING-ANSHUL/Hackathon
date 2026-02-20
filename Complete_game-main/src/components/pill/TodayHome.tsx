import React from 'react';
import { usePILL, usePILLDispatch } from '../../pill/store/PILLProvider';
import { RingsWidget } from './RingsWidget';

export const TodayHome: React.FC<{ onStartMission: () => void, onExplore: () => void, onDashboard: () => void }> = ({ onStartMission, onExplore, onDashboard }) => {
    const state = usePILL();
    const dispatch = usePILLDispatch();

    const handleStart = () => {
        dispatch({ type: 'NEW_MISSION' });
        onStartMission();
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: '2rem' }}>
            <h1>{state.profile?.id ? `Welcome back, Learner!` : `Welcome!`}</h1>

            <RingsWidget />

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                    onClick={handleStart}
                    style={{ padding: '15px 30px', fontSize: '1.2rem', backgroundColor: '#3498db', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Start Daily Mission
                </button>

                <button
                    onClick={onExplore}
                    style={{ padding: '15px 30px', fontSize: '1.2rem', backgroundColor: '#e67e22', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Explore Island
                </button>

                <button
                    onClick={onDashboard}
                    style={{ padding: '15px 30px', fontSize: '1.2rem', backgroundColor: '#2ecc71', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    📊 My Dashboard
                </button>
            </div>
        </div>
    );
};
