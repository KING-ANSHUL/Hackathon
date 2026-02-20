import React, { useState } from 'react';
import { usePILLDispatch } from '../../pill/store/PILLProvider';

type Step = 'NAME' | 'GRADE' | 'LANGUAGE' | 'HOBBY' | 'FRIEND' | 'FAVORITE' | 'PDS_INTRO';

export const Onboarding: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
    const dispatch = usePILLDispatch();
    const [step, setStep] = useState<Step>('NAME');

    // Store onboarding info
    const [childName, setChildName] = useState('');
    const [grade, setGrade] = useState<number | null>(null);
    const [languagePref, setLanguagePref] = useState('mix');
    const [hobby, setHobby] = useState('');
    const [friendName, setFriendName] = useState('');
    const [favoriteThing, setFavoriteThing] = useState('');

    const handleNext = (nextStep: Step) => {
        setStep(nextStep);
    };

    const handleFinish = () => {
        if (!childName || !grade) return;

        dispatch({
            type: 'SET_PROFILE',
            payload: {
                id: `learner-${Date.now()}`,
                grade,
                levelTier: 'TIER_1',
                totalPoints: 0,
                childName,
                hobby,
                friendName,
                favoriteThing,
                languagePref,
            }
        });
        onComplete();
    };

    const renderStepContent = () => {
        switch (step) {
            case 'NAME':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full">
                        <div className="text-8xl mb-8 animate-bounce">👋</div>
                        <h2 className="text-4xl text-center font-bold text-white mb-8 drop-shadow-md">Hi there! What's your name?</h2>
                        <input
                            type="text"
                            value={childName}
                            onChange={(e) => setChildName(e.target.value)}
                            placeholder="Type your name..."
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && childName.trim()) handleNext('GRADE');
                            }}
                            className="w-full max-w-md bg-white/20 text-white placeholder-white/50 text-3xl font-bold p-6 rounded-3xl text-center border-4 border-white/30 focus:border-white focus:outline-none focus:ring-8 focus:ring-white/20 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                        />
                        <button
                            onClick={() => childName.trim() && handleNext('GRADE')}
                            disabled={!childName.trim()}
                            className="mt-12 w-full max-w-sm py-5 rounded-full bg-white text-indigo-600 text-2xl font-black shadow-[0_8px_0_#cbd5e1] hover:shadow-[0_4px_0_#cbd5e1] hover:translate-y-1 active:shadow-none active:translate-y-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Next 👉
                        </button>
                    </div>
                );
            case 'GRADE':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full">
                        <div className="text-8xl mb-4" style={{ animation: 'spin-slow 10s linear infinite' }}>🎒</div>
                        <h2 className="text-4xl text-center font-bold text-white mb-2 drop-shadow-md">Hi {childName}!</h2>
                        <h3 className="text-2xl text-white/80 font-medium mb-8">Which grade are you in?</h3>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-2xl">
                            {[1, 2, 3, 4, 5].map((g) => (
                                <button
                                    key={g}
                                    onClick={() => { setGrade(g); setTimeout(() => handleNext('LANGUAGE'), 200); }}
                                    className={`py-8 rounded-3xl text-3xl font-black border-4 transition-all ${grade === g ? 'bg-white text-indigo-600 border-white scale-105 shadow-[0_0_40px_rgba(255,255,255,0.6)]' : 'bg-white/10 text-white border-white/20 hover:bg-white/20 hover:scale-105'}`}
                                >
                                    Grade {g}
                                </button>
                            ))}
                        </div>
                    </div>
                );
            case 'LANGUAGE':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full">
                        <div className="text-8xl mb-8 animate-pulse text-white">🗣️</div>
                        <h2 className="text-4xl text-center font-bold text-white mb-8 drop-shadow-md">What do you prefer speaking?</h2>

                        <div className="flex flex-col gap-4 w-full max-w-md">
                            <button onClick={() => { setLanguagePref('en'); handleNext('HOBBY'); }} className="py-6 px-4 rounded-full bg-white/20 text-white text-2xl font-bold hover:bg-white/30 hover:scale-105 transition-all text-center border-2 border-white/30">
                                🇬🇧 English Only
                            </button>
                            <button onClick={() => { setLanguagePref('hi'); handleNext('HOBBY'); }} className="py-6 px-4 rounded-full bg-white/20 text-white text-2xl font-bold hover:bg-white/30 hover:scale-105 transition-all text-center border-2 border-white/30">
                                🇬🇧 English + 🇮🇳 Hindi
                            </button>
                            <button onClick={() => { setLanguagePref('mix'); handleNext('HOBBY'); }} className="py-6 px-4 rounded-full bg-white/20 text-white text-2xl font-bold hover:bg-white/30 hover:scale-105 transition-all text-center border-2 border-white/30">
                                🌈 Mix of Everything
                            </button>
                        </div>
                    </div>
                );
            case 'HOBBY':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full">
                        <div className="flex gap-4 text-7xl mb-8">
                            <div className="animate-bounce" style={{ animationDelay: '0s' }}>⚽</div>
                            <div className="animate-bounce" style={{ animationDelay: '0.2s' }}>🎨</div>
                            <div className="animate-bounce" style={{ animationDelay: '0.4s' }}>🎸</div>
                        </div>
                        <h2 className="text-4xl text-center font-bold text-white mb-8 drop-shadow-md">What's your favorite thing to do for fun?</h2>
                        <input
                            type="text"
                            value={hobby}
                            onChange={(e) => setHobby(e.target.value)}
                            placeholder="E.g. Drawing, Soccer..."
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleNext('FRIEND');
                            }}
                            className="w-full max-w-md bg-white/20 text-white placeholder-white/50 text-2xl font-bold p-6 rounded-3xl text-center border-4 border-white/30 focus:border-white focus:outline-none focus:ring-8 focus:ring-white/20 transition-all"
                        />
                        <div className="flex gap-4 mt-12 w-full max-w-sm">
                            <button onClick={() => handleNext('LANGUAGE')} className="flex-1 py-5 rounded-full bg-slate-400/30 text-white text-xl font-bold hover:bg-slate-400/50 transition-all">Back</button>
                            <button onClick={() => handleNext('FRIEND')} className="flex-[2] py-5 rounded-full bg-white text-indigo-600 text-2xl font-black shadow-[0_8px_0_#cbd5e1] hover:shadow-[0_4px_0_#cbd5e1] hover:translate-y-1 active:shadow-none active:translate-y-2 transition-all">Next 👉</button>
                        </div>
                    </div>
                );
            case 'FRIEND':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full">
                        <div className="text-8xl mb-8" style={{ animation: 'bounce 2s infinite' }}>🤝</div>
                        <h2 className="text-4xl text-center font-bold text-white mb-8 drop-shadow-md">Who is your best friend?</h2>
                        <input
                            type="text"
                            value={friendName}
                            onChange={(e) => setFriendName(e.target.value)}
                            placeholder="Friend's Name..."
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleNext('FAVORITE');
                            }}
                            className="w-full max-w-md bg-white/20 text-white placeholder-white/50 text-2xl font-bold p-6 rounded-3xl text-center border-4 border-white/30 focus:border-white focus:outline-none focus:ring-8 focus:ring-white/20 transition-all"
                        />
                        <div className="flex gap-4 mt-12 w-full max-w-sm">
                            <button onClick={() => handleNext('HOBBY')} className="flex-1 py-5 rounded-full bg-slate-400/30 text-white text-xl font-bold hover:bg-slate-400/50 transition-all">Back</button>
                            <button onClick={() => handleNext('FAVORITE')} className="flex-[2] py-5 rounded-full bg-white text-indigo-600 text-2xl font-black shadow-[0_8px_0_#cbd5e1] hover:shadow-[0_4px_0_#cbd5e1] hover:translate-y-1 active:shadow-none active:translate-y-2 transition-all">Next 👉</button>
                        </div>
                    </div>
                );
            case 'FAVORITE':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full">
                        <div className="text-8xl mb-8 animate-pulse">🦖 🍪 🚀</div>
                        <h2 className="text-4xl text-center font-bold text-white mb-8 drop-shadow-md">Almost done! What is your absolutely favorite thing?</h2>
                        <input
                            type="text"
                            value={favoriteThing}
                            onChange={(e) => setFavoriteThing(e.target.value)}
                            placeholder="E.g. Dinosaurs, Cookies..."
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleNext('PDS_INTRO');
                            }}
                            className="w-full max-w-md bg-white/20 text-white placeholder-white/50 text-2xl font-bold p-6 rounded-3xl text-center border-4 border-white/30 focus:border-white focus:outline-none focus:ring-8 focus:ring-white/20 transition-all"
                        />
                        <div className="flex gap-4 mt-12 w-full max-w-sm">
                            <button onClick={() => handleNext('FRIEND')} className="flex-1 py-5 rounded-full bg-slate-400/30 text-white text-xl font-bold hover:bg-slate-400/50 transition-all">Back</button>
                            <button onClick={() => handleNext('PDS_INTRO')} className="flex-[2] py-5 rounded-full bg-white text-indigo-600 text-2xl font-black shadow-[0_8px_0_#cbd5e1] hover:shadow-[0_4px_0_#cbd5e1] hover:translate-y-1 active:shadow-none active:translate-y-2 transition-all">Ready! 🌟</button>
                        </div>
                    </div>
                );
            case 'PDS_INTRO':
                return (
                    <div className="flex flex-col items-center animate-fade-in w-full text-center">
                        <div className="text-8xl mb-8 animate-bounce delay-100">🎉</div>
                        <h2 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-pink-300 mb-6 drop-shadow-lg p-2">
                            Nice to meet you, {childName}!
                        </h2>
                        <p className="text-2xl text-white/90 mb-12 max-w-xl leading-relaxed">
                            We are so excited to play games and learn with you!
                            To help prepare your adventure, we're going to play a quick diagnostic game first.
                        </p>
                        <button
                            onClick={handleFinish}
                            className="w-full max-w-md py-6 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-3xl font-black shadow-[0_10px_0_#c2410c] hover:shadow-[0_5px_0_#c2410c] hover:translate-y-1 active:shadow-none active:translate-y-2 transition-all"
                        >
                            Let's Play! 🚀
                        </button>
                    </div>
                );
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 overflow-hidden relative flex flex-col items-center justify-center p-4">

            {/* Background Decorations */}
            <div className="fixed inset-0 pointer-events-none opacity-40">
                <div className="absolute top-[10%] left-[10%] w-[40vw] h-[40vw] bg-pink-400 rounded-full mix-blend-screen filter blur-[100px] animate-pulse"></div>
                <div className="absolute bottom-[10%] right-[10%] w-[50vw] h-[50vw] bg-indigo-400 rounded-full mix-blend-screen filter blur-[120px] animate-pulse" style={{ animationDuration: '4s' }}></div>
            </div>

            <div className="relative z-10 w-full max-w-4xl p-6 sm:p-12">
                {renderStepContent()}
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes spin-slow {
                    100% { transform: rotate(360deg); }
                }
            `}} />
        </div>
    );
};
