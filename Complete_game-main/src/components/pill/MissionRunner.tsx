import React, { useState, useEffect } from 'react';
import { usePILL, emitEvent } from '../../pill/store/PILLProvider';
import { VocabVaultGame } from '../../../components/VocabVaultGame';
import { GrammarGrootGame } from '../../../components/GrammarGrootGame';
import { TalkersCaveGame } from '../../../components/TalkersCaveGame';
import { ReadingArenaGame } from '../../../components/ReadingArenaGame';
import { WonderlandGame } from '../../../components/WonderlandGame';

export const MissionRunner: React.FC<{ onMissionWin: () => void }> = ({ onMissionWin }) => {
    const { missionPlan } = usePILL();
    const [currentIdx, setCurrentIdx] = useState(0);

    const [startTime, setStartTime] = useState<number>(Date.now());

    useEffect(() => {
        if (missionPlan && currentIdx === 0) {
            emitEvent({ type: 'MISSION_STARTED', payload: { missionId: missionPlan.id } });
        }
    }, [missionPlan, currentIdx]);

    useEffect(() => {
        if (missionPlan) {
            const currentActivity = missionPlan.activities[currentIdx];
            emitEvent({ type: 'ACTIVITY_STARTED', payload: { activityId: currentActivity.id, type: currentActivity.type, phase: currentActivity.phase } });
            setStartTime(Date.now());
        }
    }, [missionPlan, currentIdx]);

    if (!missionPlan) {
        return <div>No Mission Available</div>;
    }

    const currentActivity = missionPlan.activities[currentIdx];

    const handleActivityComplete = (completed: boolean) => {
        const durationSeconds = Math.floor((Date.now() - startTime) / 1000);

        // Track reading time during appropate phases
        if (currentActivity.phase === 'APPLICATION' || currentActivity.type === 'ReadingArena' || currentActivity.type === 'Wonderland') {
            emitEvent({
                type: 'READ_PROGRESS',
                payload: { durationSeconds }
            });
        }

        emitEvent({
            type: 'ACTIVITY_COMPLETED',
            payload: { activityId: currentActivity.id, type: currentActivity.type, phase: currentActivity.phase }
        });

        if (currentIdx < missionPlan.activities.length - 1) {
            setCurrentIdx(currentIdx + 1);
        } else {
            emitEvent({
                type: 'MISSION_COMPLETED',
                payload: { missionId: missionPlan.id, points: missionPlan.pointsReward }
            });
            onMissionWin();
        }
    };

    const renderActivity = () => {
        // Add time stub since the old Gauntlet components expect this prop
        const addTimeStub = (s: number) => { console.log("Added time:", s) };

        switch (currentActivity.type) {
            case 'VocabVault':
                return <VocabVaultGame onBack={handleActivityComplete} addTime={addTimeStub} />;
            case 'Grammar':
                return <GrammarGrootGame onBack={handleActivityComplete} addTime={addTimeStub} remainingTime={9999} maxTime={9999} userName="Learner" userClass="Mission" />;
            case 'Talkers':
                return <TalkersCaveGame onBack={handleActivityComplete} />;
            case 'ReadingArena':
                return <ReadingArenaGame onBack={handleActivityComplete} addTime={addTimeStub} remainingTime={9999} maxTime={9999} userName="Learner" userClass="Mission" />;
            case 'Wonderland':
                return <WonderlandGame onBack={handleActivityComplete} addTime={addTimeStub} remainingTime={9999} maxTime={9999} />;
            case 'SuccessActivity':
                return (
                    <div className="flex flex-col items-center justify-center h-full bg-slate-900 text-white w-full">
                        <h2 className="text-4xl text-yellow-400 font-bold mb-4">You did it!</h2>
                        <p className="text-xl">Awesome work completing your core lessons.</p>
                        <button onClick={() => handleActivityComplete(true)} className="mt-8 px-6 py-3 bg-green-500 rounded-lg text-xl font-bold hover:bg-green-600 transition-colors">Wrap Up Mission</button>
                    </div>
                );
            default:
                return (
                    <div className="flex flex-col items-center justify-center p-8 bg-white rounded-lg shadow-xl text-center text-slate-900 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <h2 className="text-2xl font-bold mb-4">Phase: {currentActivity.phase}</h2>
                        <h3>Activity: {currentActivity.type}</h3>
                        <p className="my-4">Duration: ~{currentActivity.durationMinutes} mins</p>
                        <button
                            onClick={() => handleActivityComplete(true)}
                            className="mt-4 px-6 py-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600"
                        >
                            Complete Placeholder
                        </button>
                    </div>
                );
        }
    };

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-slate-900">
            {/* Top Bar for overall mission progress */}
            <div className="absolute top-0 left-0 w-full h-12 bg-slate-800/80 backdrop-blur-md z-50 flex items-center justify-between px-4 text-white">
                <span className="font-bold text-yellow-400">Mission Phase: {currentActivity.phase.replace('_', ' ')}</span>
                <div className="flex items-center gap-4">
                    <span className="font-mono text-sm">Step {currentIdx + 1}/{missionPlan.activities.length}</span>
                    <button
                        onClick={() => handleActivityComplete(true)}
                        className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-3 py-1 rounded-full text-sm shadow-md transition-transform transform hover:scale-105"
                    >
                        Fast Forward ⏩
                    </button>
                </div>
            </div>

            <div className="w-full h-full pt-12">
                {renderActivity()}
            </div>
        </div>
    );
};
