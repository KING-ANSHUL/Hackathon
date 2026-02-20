import React, { useMemo } from 'react';
import { usePILL } from '../../pill/store/PILLProvider';
import { RingsWidget } from './RingsWidget';

export const Dashboard: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { profile, wordBank, ringStateDaily } = usePILL();

    const stats = useMemo(() => {
        let mastered = 0;
        let learning = 0;
        let needsReview = 0;

        Object.values(wordBank || {}).forEach(record => {
            if (record.masteryLevel === 'GREEN') mastered++;
            else if (record.masteryLevel === 'YELLOW') learning++;
            else if (record.masteryLevel === 'RED') needsReview++;
        });

        return { mastered, learning, needsReview };
    }, [wordBank]);

    return (
        <div className="min-h-screen bg-slate-900 text-white relative overflow-y-auto w-full absolute inset-0 font-sans z-50">
            {/* Immersive Animated Gradient Background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute -top-[20%] -left-[10%] w-[70vw] h-[70vw] rounded-full bg-cyan-600/20 blur-[120px] mix-blend-screen animate-pulse duration-[10000ms]"></div>
                <div className="absolute -bottom-[20%] -right-[10%] w-[60vw] h-[60vw] rounded-full bg-indigo-600/20 blur-[120px] mix-blend-screen animate-pulse duration-[8000ms]"></div>
                <div className="absolute top-[30%] left-[40%] w-[50vw] h-[50vw] rounded-full bg-pink-600/10 blur-[100px] mix-blend-screen animate-pulse duration-[12000ms]"></div>
            </div>

            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-8 md:py-16">
                <button
                    onClick={onBack}
                    className="group absolute top-6 left-6 sm:top-8 sm:left-8 flex items-center gap-3 px-6 py-3 rounded-full bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 hover:text-white transition-all backdrop-blur-md shadow-lg"
                >
                    <span className="text-xl group-hover:-translate-x-1 transition-transform">&larr;</span>
                    <span className="font-bold tracking-wide">Return</span>
                </button>

                <div className="text-center mt-16 sm:mt-12 mb-16">
                    <h1 className="text-5xl sm:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 drop-shadow-lg tracking-tight mb-4">
                        Learning Dashboard
                    </h1>
                    <p className="text-xl sm:text-2xl text-indigo-200/80 font-medium">Tracking your journey to mastery</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                    {/* Left Column - Profile & Quick Stats */}
                    <div className="lg:col-span-5 space-y-8">
                        {/* Profile Card */}
                        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative overflow-hidden group hover:bg-white/[0.07] transition-colors">
                            <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity">
                                <span className="text-8xl">👤</span>
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-8 flex items-center gap-3 relative z-10">
                                <span className="text-pink-400">♦</span> Learner Profile
                            </h2>
                            <div className="space-y-6 relative z-10">
                                <ProfileRow label="Name" value={profile?.childName || 'Explorer'} />
                                <ProfileRow label="Grade" value={`Level ${profile?.grade || 1}`} />
                                <ProfileRow label="Tier" value={profile?.levelTier || 'Novice'} highlight={true} />
                                <ProfileRow label="Hobby" value={profile?.hobby || 'Discovering'} />
                            </div>
                        </div>

                        {/* Vocabulary Stats Card */}
                        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                            <h2 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
                                <span className="text-cyan-400">♦</span> Word Mastery
                            </h2>
                            <div className="grid grid-cols-3 gap-4 text-center">
                                <StatBox label="Mastered" value={stats.mastered} color="text-green-400" />
                                <StatBox label="Learning" value={stats.learning} color="text-yellow-400" />
                                <StatBox label="Review" value={stats.needsReview} color="text-red-400" />
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Rings & Progress */}
                    <div className="lg:col-span-7 space-y-8">
                        {/* Huge Points Display */}
                        <div className="bg-gradient-to-br from-indigo-900/40 to-purple-900/40 backdrop-blur-xl rounded-3xl p-8 border border-indigo-500/20 shadow-[0_8px_32px_rgba(0,0,0,0.3)] flex items-center justify-between">
                            <div>
                                <h3 className="text-indigo-200 text-lg font-bold tracking-wider uppercase mb-1">Total Score</h3>
                                <div className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-yellow-500">
                                    {(profile?.totalPoints || 0).toLocaleString()} <span className="text-4xl text-yellow-500">✦</span>
                                </div>
                            </div>
                            <div className="w-24 h-24 rounded-full bg-indigo-900/50 flex items-center justify-center border-4 border-indigo-500/30 shadow-inner">
                                <span className="text-4xl">🏆</span>
                            </div>
                        </div>

                        {/* Rings Container */}
                        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 md:p-12 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.3)] flex flex-col items-center">
                            <h2 className="text-3xl font-bold text-white mb-12 w-full text-left flex items-center gap-3">
                                <span className="text-purple-400">♦</span> Daily Activity Rings
                            </h2>
                            <div className="transform scale-110 sm:scale-125 mb-8">
                                <RingsWidget />
                            </div>
                            <p className="text-slate-400 font-medium text-lg mt-8 text-center max-w-sm">
                                Complete your rings every day to build a strong learning habit.
                            </p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

// Helper Components
const ProfileRow = ({ label, value, highlight = false }: { label: string, value: string, highlight?: boolean }) => (
    <div className="flex justify-between items-end border-b border-white/10 pb-3 group-hover:border-white/20 transition-colors">
        <span className="text-slate-400 font-medium tracking-wide text-lg">{label}</span>
        <span className={`text-xl font-bold ${highlight ? 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400 drop-shadow-sm' : 'text-white'}`}>
            {value}
        </span>
    </div>
);

const StatBox = ({ label, value, color }: { label: string, value: number, color: string }) => (
    <div className="bg-slate-900/50 rounded-2xl p-4 border border-white/5 flex flex-col justify-center items-center">
        <span className={`text-4xl font-black ${color} mb-2 drop-shadow-md`}>{value}</span>
        <span className="text-xs uppercase tracking-wider text-slate-400 font-bold">{label}</span>
    </div>
);
