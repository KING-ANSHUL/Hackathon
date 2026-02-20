import React from 'react';
import { usePILL } from '../../pill/store/PILLProvider';
import { RingStateDaily } from '../../pill/types';

const RingBar = ({ label, current, goal, color, icon }: { label: string, current: number, goal: number, color: string, icon: string }) => {
    const percentage = Math.min((current / (goal || 1)) * 100, 100);
    return (
        <div className="mb-4 bg-slate-100 p-4 rounded-2xl border-2 border-slate-200 shadow-sm relative overflow-hidden">
            <div className="flex justify-between items-center mb-2 relative z-10">
                <span className="font-bold text-slate-700 text-lg flex items-center gap-2">{icon} {label}</span>
                <span className="font-extrabold text-slate-800 text-lg bg-white px-3 py-1 rounded-full shadow-sm">
                    {Number.isInteger(current) ? current : current.toFixed(1)} <span className="text-slate-400 text-sm">/ {goal}</span>
                </span>
            </div>
            <div className="w-full h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner relative z-10">
                <div
                    className="h-full rounded-full transition-all duration-1000 ease-out relative"
                    style={{ width: `${percentage}%`, backgroundColor: color, backgroundImage: 'linear-gradient(rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)' }}
                >
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:20px_20px] animate-slide-bg" />
                </div>
            </div>
        </div>
    );
};

export const RingsWidget: React.FC = () => {
    const { ringStateDaily } = usePILL();

    if (!ringStateDaily) {
        return <div className="text-center font-bold text-slate-400 animate-pulse">Loading Rings...</div>;
    }

    return (
        <div className="w-full mb-2">
            <h3 className="text-2xl font-extrabold text-indigo-900 mb-4 flex items-center gap-2 text-center w-full justify-center">
                🎯 Daily Goals
            </h3>
            <div className="flex flex-col gap-2">
                <RingBar
                    label="Read (mins)"
                    current={ringStateDaily.readSeconds / 60}
                    goal={ringStateDaily.readGoal / 60}
                    color="#ff4757"
                    icon="📖"
                />
                <RingBar
                    label="Word Power"
                    current={ringStateDaily.wordPower}
                    goal={ringStateDaily.wordPowerGoal}
                    color="#9b59b6"
                    icon="⚡"
                />
                <RingBar
                    label="Meaning"
                    current={ringStateDaily.meaning}
                    goal={ringStateDaily.meaningGoal}
                    color="#3498db"
                    icon="💡"
                />
            </div>
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes slide-bg {
                    from { background-position: 0 0; }
                    to { background-position: 40px 0; }
                }
                .animate-slide-bg {
                    animation: slide-bg 2s linear infinite;
                }
            `}} />
        </div>
    );
};
