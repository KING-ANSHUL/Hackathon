import React, { useState, useEffect, useRef } from 'react';
import { usePILLDispatch, usePILL, emitEvent } from '../../pill/store/PILLProvider';
import { GoogleGenAI } from '@google/genai';

type DiagnosticStep = 'INTRO' | 'MAGIC_STORY' | 'SILLY_TEACHER' | 'ALIEN_CONVO' | 'STORY_SEQUENCING' | 'LOADING' | 'DONE';

export const PDSDiagnostic: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
    const [step, setStep] = useState<DiagnosticStep>('INTRO');
    const [subStep, setSubStep] = useState(0);
    const [loadingMsg, setLoadingMsg] = useState('');
    const [story, setStory] = useState<{ text: string, question: string, answer: string } | null>(null);
    const [sequence, setSequence] = useState<{ steps: string[] }>({ steps: [] });
    const [alienItem, setAlienItem] = useState('a toothbrush');
    const [sillyWord, setSillyWord] = useState({ image: '🍎', real: 'apple', fake: 'banana' });

    // Scores
    const [scores, setScores] = useState({
        readingFluency: 0,
        comprehension: 0,
        vocabulary: 0,
        speaking: 0
    });

    const dispatch = usePILLDispatch();
    const { profile } = usePILL();
    const micCheckRef = useRef<boolean>(false);
    const [fallbackMode, setFallbackMode] = useState(false);

    const [dragItems, setDragItems] = useState([
        { id: '1', text: 'A boy found a pot.' },
        { id: '2', text: 'He planted some seeds.' },
        { id: '3', text: 'The seeds grew into flowers.' }
    ]);
    const [isListeningSilly, setIsListeningSilly] = useState(false);
    const [isListeningAlien, setIsListeningAlien] = useState(false);
    const recognizerRef = useRef<any>(null);

    const stopMic = () => {
        if (recognizerRef.current) {
            try { recognizerRef.current.stop(); } catch (e) { }
        }
        setIsListeningSilly(false);
        setIsListeningAlien(false);
    }

    // Simulated Mic RMS Check (Fallback Logic)
    useEffect(() => {
        const checkMic = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                // In real app, we'd analyze stream with AudioContext
                // We mock it passing for this demo, unless user denies permission
                micCheckRef.current = true;
                stream.getTracks().forEach(t => t.stop());
            } catch (e) {
                console.warn("ASR Fallback: Microphone unavailable.", e);
                setFallbackMode(true);
                emitEvent({ type: 'FALLBACK_MODE_ENABLED', payload: { reason: 'No mic permission' } });
            }
        };
        checkMic();
    }, []);

    const generateStory = async () => {
        setStep('LOADING');
        setLoadingMsg('Writing a magical story...');
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const p = `Write a very short, simple 3-sentence story for a ${profile?.grade || 3} grader named ${profile?.childName || 'a child'}. Their favorite thing is ${profile?.favoriteThing || 'magic'} and their best friend is ${profile?.friendName || 'a dog'}. Then provide 1 simple reading comprehension question and the correct answer. Format as JSON: {"text": "...", "question": "...", "answer": "..."}`;
            // If AI fails, use a fallback
            try {
                const res = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: p,
                    config: { responseMimeType: "application/json" }
                });
                const data = JSON.parse(res.text);
                setStory({
                    text: data.text,
                    question: data.question,
                    answer: data.answer
                });
                setStep('MAGIC_STORY');
                setSubStep(0);
            } catch (e) {
                // Fallback to local story
                setStory({
                    text: `One day, ${profile?.childName || 'the hero'} and ${profile?.friendName || 'their friend'} found a magical ${profile?.favoriteThing || 'box'}. It was glowing brightly. They decided to open it together.`,
                    question: `Who found the magical ${profile?.favoriteThing || 'box'}?`,
                    answer: `${profile?.childName || 'The hero'} and ${profile?.friendName || 'their friend'}`
                });
                setStep('MAGIC_STORY');
                setSubStep(0);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleFinish = () => {
        // Mocking archetype based on random score weighting
        const archetypePrimary = scores.readingFluency > scores.speaking ? 'A' : 'C';
        const levelTier = scores.comprehension > 2 ? 'TIER_3' : 'TIER_2';

        dispatch({
            type: 'SET_PROFILE',
            payload: {
                ...(profile as any), // keep onboarding info
                levelTier,
                archetypePrimary,
                skillConfidence: scores
            }
        });
        emitEvent({ type: 'SESSION_ENDED', payload: { context: 'diagnostic_complete' } });
        onComplete();
    };

    const renderContent = () => {
        switch (step) {
            case 'INTRO':
                return (
                    <div className="flex flex-col items-center gap-6 animate-fade-in">
                        <span className="text-6xl">✨</span>
                        <h2 className="text-3xl font-bold text-slate-800">Welcome to your Adventure!</h2>
                        <p className="text-xl text-slate-600 max-w-md">Let's play some quick games so we can customize your island.</p>
                        <button onClick={generateStory} className="mt-4 px-8 py-3 bg-indigo-600 text-white font-bold rounded-full hover:bg-indigo-700 hover:scale-105 transition-all text-xl">Let's Go!</button>
                    </div>
                );
            case 'LOADING':
                return (
                    <div className="flex flex-col items-center gap-4 text-cyan-700 animate-pulse">
                        <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-xl font-bold">{loadingMsg}</p>
                    </div>
                );
            case 'MAGIC_STORY':
                return (
                    <div className="flex flex-col items-center gap-6 bg-white p-8 rounded-2xl shadow-xl max-w-2xl w-full">
                        <h3 className="text-2xl font-bold text-purple-600">📖 Magic Story Generator</h3>
                        {subStep === 0 ? (
                            <>
                                <p className="text-2xl leading-relaxed text-slate-700">{story?.text}</p>
                                <button onClick={() => setSubStep(1)} className="mt-4 px-6 py-3 bg-green-500 text-white rounded-lg font-bold hover:bg-green-600">I read it!</button>
                            </>
                        ) : (
                            <>
                                <p className="text-xl font-bold">{story?.question}</p>
                                <div className="flex gap-4">
                                    <button onClick={() => { setScores(s => ({ ...s, comprehension: s.comprehension + 1 })); setStep('SILLY_TEACHER'); }} className="px-6 py-3 bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200">{story?.answer}</button>
                                    <button onClick={() => { setStep('SILLY_TEACHER'); }} className="px-6 py-3 bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200">On the moon</button>
                                </div>
                            </>
                        )}
                    </div>
                );
            case 'SILLY_TEACHER':
                return (
                    <div className="flex flex-col items-center gap-6 bg-white p-8 rounded-2xl shadow-xl max-w-2xl w-full">
                        <h3 className="text-2xl font-bold text-orange-500">🤡 Silly Teacher</h3>
                        <div className="text-8xl">{sillyWord.image}</div>
                        <p className="text-xl text-slate-600">The teacher says this is a <strong className="text-red-500 line-through">{sillyWord.fake}</strong>!</p>
                        <p className="text-lg font-bold">What is it really?</p>
                        <div className="flex gap-4 w-full justify-center">
                            {fallbackMode ? (
                                <>
                                    <button onClick={() => { setScores(s => ({ ...s, vocabulary: s.vocabulary + 1 })); setStep('ALIEN_CONVO'); }} className="px-6 py-3 bg-green-500 text-white rounded-lg">{sillyWord.real}</button>
                                    <button onClick={() => { setStep('ALIEN_CONVO'); }} className="px-6 py-3 bg-red-400 text-white rounded-lg">{sillyWord.fake}</button>
                                </>
                            ) : (
                                <button onClick={() => {
                                    if (isListeningSilly) return;
                                    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
                                    if (!SpeechRecognitionAPI) { setFallbackMode(true); return; }
                                    stopMic();
                                    setIsListeningSilly(true);
                                    const recognizer = new SpeechRecognitionAPI();
                                    recognizerRef.current = recognizer;
                                    recognizer.onresult = (e: any) => {
                                        const transcript = e.results[0][0].transcript;
                                        if (transcript.toLowerCase().includes(sillyWord.real.toLowerCase())) {
                                            setScores(s => ({ ...s, vocabulary: s.vocabulary + 1 }));
                                        }
                                        setIsListeningSilly(false);
                                        setStep('ALIEN_CONVO');
                                    };
                                    recognizer.onerror = () => setIsListeningSilly(false);
                                    recognizer.onend = () => setIsListeningSilly(false);
                                    recognizer.start();
                                }} className="w-full py-4 rounded-xl border-2 border-indigo-200 bg-indigo-50 flex items-center justify-center gap-2 hover:bg-indigo-100 cursor-pointer">
                                    <span>🎤 Tap to Speak: "{sillyWord.real}" {isListeningSilly && "(Listening...)"}</span>
                                </button>
                            )}
                        </div>
                    </div>
                );
            case 'ALIEN_CONVO':
                return (
                    <div className="flex flex-col items-center gap-6 bg-slate-800 text-white p-8 rounded-2xl shadow-xl max-w-2xl w-full">
                        <h3 className="text-2xl font-bold text-green-400">👽 Alien Conversation</h3>
                        <p className="text-lg text-center">An alien just landed and points to <strong>{alienItem}</strong>. Explain what we use it for!</p>
                        <div className="w-full p-6 bg-slate-700 rounded-xl relative">
                            {fallbackMode ? (
                                <textarea placeholder="Type your explanation here..." className="w-full bg-slate-600 text-white p-4 rounded-md h-24" />
                            ) : (
                                <div className="text-center py-8">
                                    <button onClick={() => {
                                        if (isListeningAlien) return;
                                        const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
                                        if (!SpeechRecognitionAPI) { setFallbackMode(true); return; }
                                        stopMic();
                                        setIsListeningAlien(true);
                                        const recognizer = new SpeechRecognitionAPI();
                                        recognizer.continuous = true;
                                        recognizerRef.current = recognizer;
                                        recognizer.start();
                                    }} className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl mx-auto ${isListeningAlien ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}>🎙️</button>
                                    <p className="mt-4 text-slate-300">{isListeningAlien ? 'Listening to your explanation...' : 'Tap Mic to Start Explaining'}</p>
                                </div>
                            )}
                        </div>
                        <button onClick={() => { stopMic(); setScores(s => ({ ...s, speaking: s.speaking + 1 })); setStep('STORY_SEQUENCING'); }} className="px-8 py-3 bg-cyan-600 text-white font-bold rounded-full hover:bg-cyan-500">Done Explaining</button>
                    </div>
                );
            case 'STORY_SEQUENCING':
                return (
                    <div className="flex flex-col items-center gap-6 bg-white p-8 rounded-2xl shadow-xl max-w-2xl w-full">
                        <h3 className="text-2xl font-bold text-pink-500">🧩 Story Sequencing</h3>
                        <p className="text-slate-600">Drag items to put these events in order to make a story.</p>
                        <div className="flex flex-col gap-3 w-full">
                            {dragItems.map((item, idx) => (
                                <div
                                    key={item.id}
                                    draggable
                                    onDragStart={(e) => {
                                        e.dataTransfer.setData('sourceIndex', idx.toString());
                                    }}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                        const sourceIndex = parseInt(e.dataTransfer.getData('sourceIndex'), 10);
                                        if (sourceIndex === idx || isNaN(sourceIndex)) return;
                                        const updated = [...dragItems];
                                        const [movedItem] = updated.splice(sourceIndex, 1);
                                        updated.splice(idx, 0, movedItem);
                                        setDragItems(updated);
                                    }}
                                    className="p-4 border-2 border-slate-200 rounded-lg cursor-grab hover:border-pink-400 font-medium text-slate-700 bg-slate-50"
                                >
                                    {item.text}
                                </div>
                            ))}
                        </div>
                        <button onClick={handleFinish} className="mt-4 px-8 py-3 bg-pink-500 text-white font-bold rounded-full hover:bg-pink-600 text-lg w-full">Complete Adventure Setup</button>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4 relative">
            {(step === 'SILLY_TEACHER' || step === 'ALIEN_CONVO') && (
                <button
                    onClick={() => {
                        stopMic();
                        if (step === 'SILLY_TEACHER') {
                            setStep('ALIEN_CONVO');
                        } else if (step === 'ALIEN_CONVO') {
                            setScores(s => ({ ...s, speaking: s.speaking + 1 }));
                            setStep('STORY_SEQUENCING');
                        }
                    }}
                    className="absolute top-6 right-6 px-4 py-2 bg-slate-200 text-slate-600 font-bold rounded-full hover:bg-slate-300 z-50 shadow-sm"
                >
                    Skip Mic ⏭️
                </button>
            )}
            {renderContent()}
        </div>
    );
};
