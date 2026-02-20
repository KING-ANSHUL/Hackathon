









import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { GoogleGenAI, GenerateContentResponse, Type } from '@google/genai';
import { EnglishIcon } from './icons/EnglishIcon';
import { HindiIcon } from './icons/HindiIcon';
import { ScienceIcon } from './icons/ScienceIcon';
import { HistoryIcon } from './icons/HistoryIcon';
import { GeographyIcon } from './icons/GeographyIcon';
import { CivicsIcon } from './icons/CivicsIcon';
import { EconomicsIcon } from './icons/EconomicsIcon';
import { SoundIcon } from './icons/SoundIcon';
import { MicrophoneIcon } from './icons/MicrophoneIcon';
import { NCERT_BOOKS } from '../ncertData';
import { TimeProgressBar } from './TimeProgressBar';
import { emitEvent } from '../src/pill/store/PILLProvider';
import { useAudioRecorder } from './hooks/useAudioRecorder';

declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

interface ReadingArenaGameProps {
    onBack: () => void;
    userName: string | null;
    userClass: string | null;
    addTime: (seconds: number) => void;
    remainingTime: number;
    maxTime: number;
}

type Step = 'SUBJECT_SELECTION' | 'CHAPTER_SELECTION' | 'LOADING_SEGMENTS' | 'READING' | 'MEANING_CHECK' | 'FEEDBACK';
type Mistake = { said: string; expected: string; };
interface Chapter { title: string; content?: string }

const subjects = [
    { name: 'English', icon: EnglishIcon },
    { name: 'Hindi', icon: HindiIcon },
    { name: 'Science', icon: ScienceIcon },
    { name: 'History', icon: HistoryIcon },
    { name: 'Geography', icon: GeographyIcon },
    { name: 'Civics', icon: CivicsIcon },
    { name: 'Economics', icon: EconomicsIcon },
];

const analyzeReadingWithAI = async (audioBase64: string, targetText: string): Promise<Mistake[]> => {
    if (!audioBase64.trim()) return targetText.split(' ').map(word => ({ said: '', expected: word }));

    try {
        const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY as string });

        const systemInstruction = `You are an expert English pronunciation analyst for children. Your task is to listen to the attached audio file (which contains a child attempting to read the target text) and compare it against the 'target text' to identify mistakes. Be forgiving of minor accent differences or slight stutters.

**Rules:**
- Identify mispronounced words, omitted (skipped) words, and inserted (extra) words exactly.
- For omitted words, the "said" property in the JSON object should be an empty string ("").
- For inserted words, the "expected" property should be an empty string ("").
- If there are no mistakes, return an empty array.
- Your response MUST be a single, valid JSON array of objects.
- Each object must have two properties: "said" (string) and "expected" (string).`;

        const prompt = `Target Text: "${targetText}"`;

        const responseSchema = {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    said: { type: Type.STRING },
                    expected: { type: Type.STRING },
                },
                required: ['said', 'expected'],
            },
        };

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-1.5-flash',
            contents: [
                {
                    role: 'user',
                    parts: [
                        { inlineData: { data: audioBase64, mimeType: 'audio/webm' } },
                        { text: prompt }
                    ]
                }
            ],
            config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema,
            },
        });

        const result = JSON.parse(response.text);
        if (Array.isArray(result)) {
            return result as Mistake[];
        }
        return [];
    } catch (e) {
        console.error("AI analysis failed:", e);
        return [];
    }
};


const pathCoordinates = [
    { top: '79%', left: '23%' },   // Corresponds to '1' in the image
    { top: '68%', left: '43%' },   // Corresponds to '2' in the image
    { top: '60%', left: '50%' },   // Corresponds to '3' in the image
    { top: '65%', left: '68%' },   // Corresponds to '4' in the image
    { top: '52%', left: '83%' },   // Corresponds to '5' in the image
    { top: '35%', left: '80%' },   // Extra point near top-right palm
    { top: '40%', left: '60%' },   // Extra point on the straight path
    { top: '48%', left: '38%' },   // Extra point on upper S-curve
    { top: '75%', left: '30%' },   // Extra point on lower S-curve
    { top: '85%', left: '15%' },   // Extra point at path start
    { top: '25%', left: '70%' },   // Extra point near watchtower
    { top: '30%', left: '50%' },   // Extra point near the hut
];


export const ReadingArenaGame: React.FC<ReadingArenaGameProps> = ({ onBack, userName, userClass, addTime, remainingTime, maxTime }) => {
    const [step, setStep] = useState<Step>('SUBJECT_SELECTION');
    const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
    const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
    const [bookDetails, setBookDetails] = useState<{ bookName: string, chapters: Chapter[] } | null>(null);
    const [noContentMessage, setNoContentMessage] = useState<string | null>(null);
    const [loadingMessage, setLoadingMessage] = useState<string>('Loading...');
    const [error, setError] = useState<string | null>(null);
    const [segments, setSegments] = useState<string[]>([]);
    const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
    const [mistakesBySegment, setMistakesBySegment] = useState<{ [key: number]: Mistake[] }>({});
    const [unattemptedIndices, setUnattemptedIndices] = useState<number[]>([]);
    const [recognitionError, setRecognitionError] = useState<string | null>(null);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [matchedWordCount, setMatchedWordCount] = useState(0);
    const [resumePromptChapter, setResumePromptChapter] = useState<Chapter | null>(null);
    const finalTranscriptRef = useRef(''); // used to store base64 audio now
    const [attemptedSegments, setAttemptedSegments] = useState<Set<number>>(new Set());
    const [transcriptsBySegment, setTranscriptsBySegment] = useState<{ [key: number]: string }>({}); // stores base64 audio
    const [meaningQuestion, setMeaningQuestion] = useState<{ q: string, a: string, fake: string } | null>(null);
    const { isRecording: isRecognitionActive, startRecording, stopRecording, abortRecording } = useAudioRecorder();

    const getProgressKey = useCallback((subject: string | null, chapterTitle: string | null) => {
        if (!userClass || !subject || !chapterTitle) return null;
        return `reading-progress-${userClass}-${subject}-${chapterTitle}`;
    }, [userClass]);

    useEffect(() => {
        if (!window.speechSynthesis) return;
        const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }, []);

    useEffect(() => {
        if (step === 'READING' && selectedChapter) {
            const key = getProgressKey(selectedSubject, selectedChapter.title);
            if (key) {
                try {
                    localStorage.setItem(key, String(currentSegmentIndex));
                } catch (e) {
                    console.warn("Could not save reading progress to localStorage.", e);
                }
            }
        }
    }, [currentSegmentIndex, step, selectedChapter, selectedSubject, getProgressKey]);

    const cleanWord = (word: string) => word.trim().toLowerCase().replace(/[.,?!]/g, '');

    const storeCurrentTranscript = useCallback(() => {
        if (attemptedSegments.has(currentSegmentIndex) && finalTranscriptRef.current) {
            setTranscriptsBySegment(prev => ({ ...prev, [currentSegmentIndex]: finalTranscriptRef.current }));
        }
    }, [currentSegmentIndex, attemptedSegments]);

    const compileReportAndFinish = useCallback(async (isEarly: boolean) => {
        abortRecording();
        storeCurrentTranscript();

        setLoadingMessage('Analyzing your reading performance with AI...');
        setStep('LOADING_SEGMENTS');

        const finalTranscripts = { ...transcriptsBySegment };
        if (attemptedSegments.has(currentSegmentIndex) && finalTranscriptRef.current) {
            finalTranscripts[currentSegmentIndex] = finalTranscriptRef.current;
        }

        const analysisPromises = Object.entries(finalTranscripts).map(async ([indexStr, transcript]) => {
            const segmentIndex = parseInt(indexStr);
            const mistakes = await analyzeReadingWithAI(transcript as string, segments[segmentIndex]);
            return { index: segmentIndex, mistakes };
        });

        const results = await Promise.all(analysisPromises);
        const newMistakesBySegment = results.reduce((acc, { index, mistakes }) => {
            acc[index] = mistakes;
            return acc;
        }, {} as { [key: number]: Mistake[] });

        setMistakesBySegment(newMistakesBySegment);

        const finalAttempted = new Set(Object.keys(finalTranscripts).map(Number));
        const finalUnattempted = [...Array(segments.length).keys()].filter(i => !finalAttempted.has(i));
        setUnattemptedIndices(finalUnattempted);

        // Emit WORD events per segment
        Object.entries(newMistakesBySegment).forEach(([segmentIndex, segmentMistakes]) => {
            const idx = parseInt(segmentIndex);
            const targetText = segments[idx];
            if (!targetText) return;

            const words = targetText.split(/\s+/).map(cleanWord).filter(Boolean);
            const incorrectlySaid = segmentMistakes.map(m => cleanWord(m.expected));

            words.forEach(w => {
                emitEvent({ type: 'WORD_ATTEMPT', payload: { word: w } });
                const result = incorrectlySaid.includes(w) ? 'RED' : 'GREEN';
                emitEvent({ type: 'WORD_RESULT', payload: { word: w, result } });
            });
        });

        // Generate meaning question
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const p = `Generate exactly 1 simple reading comprehension question for a child based on this text:\n\n"${segments.slice(0, 3).join(' ')}"\n\nProvide the question, the correct answer, and one fake wrong answer. Format as JSON: {"question": "...", "answer": "...", "wrongAnswer": "..."}`;
            const textPromise = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: p,
                config: { responseMimeType: "application/json" }
            });
            const parsed = JSON.parse(textPromise.text);
            setMeaningQuestion({ q: parsed.question, a: parsed.answer, fake: parsed.wrongAnswer });
        } catch (e) {
            console.error("Meaning check gen failed", e);
            // Fallback
            setMeaningQuestion({ q: "Did you enjoy reading this?", a: "Yes", fake: "No" });
        }

        const key = getProgressKey(selectedSubject, selectedChapter?.title);
        if (key) {
            try { localStorage.removeItem(key); }
            catch (e) { console.warn("Could not remove progress from localStorage.", e); }
        }

        const allAttempted = finalUnattempted.length === 0;
        if (allAttempted && !isEarly) {
            addTime(300);
        }
        setStep('MEANING_CHECK');
    }, [abortRecording, storeCurrentTranscript, transcriptsBySegment, attemptedSegments, currentSegmentIndex, segments, getProgressKey, selectedSubject, selectedChapter, addTime]);


    const handleGoForward = useCallback(() => {
        abortRecording();
        storeCurrentTranscript();

        if (currentSegmentIndex < segments.length - 1) {
            setCurrentSegmentIndex(prev => prev + 1);
        } else {
            compileReportAndFinish(false);
        }
    }, [abortRecording, storeCurrentTranscript, currentSegmentIndex, segments.length, compileReportAndFinish]);

    const handleGoBackward = () => {
        if (currentSegmentIndex > 0) {
            abortRecording();
            storeCurrentTranscript();
            setCurrentSegmentIndex(prev => prev - 1);
        }
    };

    const handleEndEarly = () => {
        compileReportAndFinish(true);
    };

    const handleStartRecognition = useCallback(async () => {
        if (isRecognitionActive) {
            // They clicked Stop
            const audioBase64 = await stopRecording();
            finalTranscriptRef.current = audioBase64;
            setMatchedWordCount(segments[currentSegmentIndex]?.split(' ').length || 0); // Fake full match to turn text green
            setTimeout(() => {
                handleGoForward();
            }, 600);
        } else {
            // They clicked Start
            setAttemptedSegments(prev => new Set(prev).add(currentSegmentIndex));
            setRecognitionError(null);
            finalTranscriptRef.current = '';
            setMatchedWordCount(0);
            try {
                await startRecording();
            } catch (e) {
                setRecognitionError("Failed to start microphone.");
            }
        }
    }, [isRecognitionActive, startRecording, stopRecording, currentSegmentIndex, segments, handleGoForward]);

    useEffect(() => {
        setMatchedWordCount(0);
        finalTranscriptRef.current = '';
        abortRecording();
    }, [currentSegmentIndex, abortRecording]);

    const segmentChapter = useCallback((text: string, startIndex = 0) => {
        setLoadingMessage('Preparing your chapter...');
        setStep('LOADING_SEGMENTS');
        setError(null);

        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        const newSegments: string[] = [];
        let currentSegment = '';
        sentences.forEach((sentence, index) => {
            currentSegment += sentence + ' ';
            if ((index + 1) % 3 === 0 || index === sentences.length - 1) {
                newSegments.push(currentSegment.trim());
                currentSegment = '';
            }
        });

        setSegments(newSegments.filter(s => s));
        setCurrentSegmentIndex(startIndex);
        setMistakesBySegment({});
        setUnattemptedIndices([]);
        setAttemptedSegments(new Set());
        setTranscriptsBySegment({});
        setStep('READING');
    }, []);

    const handleSubjectSelect = (subjectName: string) => {
        if (!userClass) {
            setNoContentMessage("We couldn't determine your class. Please complete the guide first.");
            setTimeout(() => setNoContentMessage(null), 3000);
            return;
        }
        const classData = NCERT_BOOKS[userClass as keyof typeof NCERT_BOOKS];
        const subjectData = classData ? classData[subjectName] : undefined;
        if (subjectData && subjectData.chapters.length > 0) {
            setSelectedSubject(subjectName); setBookDetails(subjectData); setStep('CHAPTER_SELECTION');
        } else {
            setNoContentMessage(`Sorry, no chapters for ${subjectName} in ${userClass} class.`);
            setTimeout(() => setNoContentMessage(null), 3000);
        }
    };

    const handleChapterSelect = (chapter: Chapter) => {
        if (chapter.content) {
            setSelectedChapter(chapter);
            const key = getProgressKey(selectedSubject, chapter.title);
            let savedIndex = null;
            if (key) {
                try {
                    savedIndex = localStorage.getItem(key);
                } catch (e) {
                    console.warn("Could not read reading progress from localStorage.", e);
                }
            }
            if (savedIndex !== null) {
                setResumePromptChapter(chapter);
            } else {
                segmentChapter(chapter.content, 0);
            }
        } else {
            setNoContentMessage("Sorry, the content for this chapter is not available yet.");
            setTimeout(() => setNoContentMessage(null), 3000);
        }
    };

    const handleResume = () => {
        if (!resumePromptChapter?.content) return;
        const key = getProgressKey(selectedSubject, resumePromptChapter.title);
        let savedIndex = null;
        if (key) {
            try {
                savedIndex = localStorage.getItem(key);
            } catch (e) {
                console.warn("Could not read reading progress from localStorage.", e);
            }
        }
        segmentChapter(resumePromptChapter.content, savedIndex ? parseInt(savedIndex, 10) : 0);
        setResumePromptChapter(null);
    };

    const handleStartOver = () => {
        if (!resumePromptChapter?.content) return;
        const key = getProgressKey(selectedSubject, resumePromptChapter.title);
        if (key) {
            try {
                localStorage.removeItem(key);
            } catch (e) {
                console.warn("Could not remove reading progress from localStorage.", e);
            }
        }
        segmentChapter(resumePromptChapter.content, 0);
        setResumePromptChapter(null);
    };

    const pronounceWord = (text: string) => {
        if (!window.speechSynthesis || voices.length === 0) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = voices.find(v => v.lang.startsWith('en')) || null;
        window.speechSynthesis.speak(utterance);
    };

    const renderContent = () => {
        switch (step) {
            case 'SUBJECT_SELECTION': return (
                <div className="p-8 text-center">
                    <h2 className="text-3xl sm:text-4xl font-bold mb-2">Hello, {userName || 'Student'}!</h2>
                    <p className="text-xl text-slate-300 mb-8">Please select a subject to read from.</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
                        {subjects.map(({ name, icon: Icon }) => (
                            <button key={name} onClick={() => handleSubjectSelect(name)} className="flex flex-col items-center justify-center gap-3 p-4 bg-slate-800/70 rounded-2xl border border-slate-600 hover:bg-cyan-500/50 hover:border-cyan-400 transition-all transform hover:scale-105">
                                <Icon /> <span className="font-bold text-white text-center">{name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            );
            case 'CHAPTER_SELECTION': return (
                <div className="relative w-full h-full">
                    <div className="absolute top-0 left-0 right-0 p-4 bg-black/30 z-10">
                        <button onClick={() => { setStep('SUBJECT_SELECTION'); setSelectedChapter(null); }} className="absolute top-1/2 -translate-y-1/2 left-4 flex items-center gap-2 text-slate-300 hover:text-white transition-colors text-lg font-bold">
                            &larr; Back
                        </button>
                        <div className="text-center w-full max-w-xl mx-auto">
                            <h2 className="text-xl sm:text-2xl font-bold text-white" style={{ textShadow: '2px 2px 4px #000' }}>{selectedSubject} - <span className="text-cyan-400">{bookDetails?.bookName}</span></h2>
                            <p className="text-sm text-slate-200 mt-1" style={{ textShadow: '1px 1px 2px #000' }}>Select a chapter to begin your adventure!</p>
                        </div>
                    </div>

                    <div className="w-full h-full">
                        {bookDetails?.chapters.map((chapter, index) => {
                            if (index >= pathCoordinates.length) return null;

                            const pos = pathCoordinates[index];
                            const key = getProgressKey(selectedSubject, chapter.title);
                            let savedIndex = null;
                            if (key) {
                                try { savedIndex = localStorage.getItem(key); } catch (e) { /* ignore */ }
                            }

                            return (
                                <div
                                    key={index}
                                    className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
                                    style={{ top: pos.top, left: pos.left }}
                                >
                                    <button
                                        onClick={() => handleChapterSelect(chapter)}
                                        disabled={!chapter.content}
                                        className="relative w-12 h-12 bg-[#D2B48C] rounded-full flex items-center justify-center font-bold text-xl text-slate-800 border-4 border-[#8B4513] shadow-lg transition-all duration-300 hover:scale-110 hover:border-yellow-400 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
                                        aria-label={`Chapter ${index + 1}: ${chapter.title}`}
                                    >
                                        {index + 1}
                                        {savedIndex !== null && (
                                            <span className="absolute -top-2 -right-2 w-5 h-5 bg-yellow-400 text-black text-xs rounded-full flex items-center justify-center font-bold border-2 border-white" title="Resume progress">R</span>
                                        )}
                                    </button>
                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max max-w-xs bg-slate-800 text-white text-sm rounded-md px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-lg text-center">
                                        <p className="font-bold">{chapter.title}</p>
                                        {!chapter.content && <p className="text-xs text-red-400">(Not Available)</p>}
                                        {savedIndex !== null && <p className="text-xs text-yellow-400">(Progress saved)</p>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            );
            case 'LOADING_SEGMENTS': return <div className="text-center text-slate-300 animate-pulse text-2xl">{loadingMessage}</div>;
            case 'READING': return (
                <div className="p-4 sm:p-8 w-full max-w-4xl mx-auto flex flex-col h-full">
                    <div className="pt-4 mb-4">
                        <p className="text-center text-3xl font-bold mb-2" style={{ color: '#a55a0a' }}>{currentSegmentIndex + 1} / {segments.length}</p>
                        <div className="w-full bg-slate-700 rounded-full h-4"><div className="bg-green-500 h-4 rounded-full transition-all duration-300" style={{ width: `${((currentSegmentIndex + 1) / segments.length) * 100}%` }}></div></div>
                    </div>
                    <div className="flex-grow flex items-center justify-center">
                        <div className="max-h-[50vh] overflow-y-auto no-scrollbar px-4">
                            <p className="text-4xl md:text-5xl font-medium leading-relaxed text-center">
                                {segments[currentSegmentIndex]?.split(' ').map((word, index) => <span key={index} className={`transition-colors duration-200 ${index < matchedWordCount ? 'text-green-400 font-bold' : 'text-[#633e0b]'}`}>{word} </span>)}
                            </p>
                        </div>
                    </div>
                    <div className="flex-shrink-0 pt-4 pb-8 flex flex-col items-center justify-center">
                        {recognitionError && <p className="text-red-400">{recognitionError}</p>}
                        <div className="flex items-center justify-center w-full gap-8">
                            <button onClick={handleGoBackward} disabled={currentSegmentIndex === 0} className="px-6 py-3 bg-slate-600 rounded-full font-bold text-lg hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                Back
                            </button>
                            <button onClick={handleStartRecognition} className={`text-lg px-6 py-2 rounded-full text-white transition-colors ${isRecognitionActive ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-cyan-600 hover:bg-cyan-500'}`}>
                                {isRecognitionActive ? '🟢 Stop Recording' : '⚪ Start Recording'}
                            </button>
                            <button onClick={handleGoForward} className="px-6 py-3 bg-green-600 rounded-full font-bold text-lg hover:bg-green-700 transition-colors">
                                {currentSegmentIndex === segments.length - 1 ? 'Finish' : 'Skip'}
                            </button>
                        </div>
                        <button onClick={handleEndEarly} className="mt-4 text-sm text-slate-400 hover:text-red-400 transition-colors">
                            End & See Report
                        </button>
                    </div>
                </div>
            );
            case 'MEANING_CHECK':
                return (
                    <div className="flex flex-col items-center justify-center p-8 bg-slate-800 rounded-2xl shadow-xl max-w-2xl mx-auto z-10 w-full animate-fade-in relative mt-32">
                        <h3 className="text-3xl font-bold text-yellow-400 mb-6">Let's check what we read!</h3>
                        <p className="text-2xl mb-8 font-medium">{meaningQuestion?.q}</p>
                        <div className="flex gap-6 w-full justify-center">
                            <button className="flex-1 bg-indigo-600 hover:bg-indigo-500 py-4 px-6 rounded-xl font-bold text-xl transition-transform transform hover:scale-105" onClick={() => {
                                emitEvent({ type: 'MEANING_CHECK_DONE', payload: { correct: true } });
                                setStep('FEEDBACK');
                            }}>{meaningQuestion?.a}</button>
                            <button className="flex-1 bg-indigo-600 hover:bg-indigo-500 py-4 px-6 rounded-xl font-bold text-xl transition-transform transform hover:scale-105" onClick={() => {
                                emitEvent({ type: 'MEANING_CHECK_DONE', payload: { correct: false } });
                                setStep('FEEDBACK');
                            }}>{meaningQuestion?.fake}</button>
                        </div>
                    </div>
                );
            case 'FEEDBACK':
                const allSegmentsUnattempted = attemptedSegments.size === 0 && segments.length > 0;
                const relevantMistakes = Object.values(mistakesBySegment).flat().filter((m: Mistake) => m.expected || m.said);
                const allAttemptedPerfectly = relevantMistakes.length === 0 && unattemptedIndices.length === 0 && !allSegmentsUnattempted;

                return (
                    <div className="text-center flex flex-col items-center justify-center h-full p-4 animate-fade-in">
                        <div className="w-full max-w-4xl mx-auto">
                            {allAttemptedPerfectly && (
                                <TimeProgressBar currentTime={remainingTime} maxTime={maxTime} />
                            )}
                        </div>
                        {allSegmentsUnattempted ? (
                            <h2 className="text-4xl font-bold text-yellow-400 my-6">You haven't read anything from this chapter.</h2>
                        ) : (
                            <>
                                <h2 className="text-4xl font-bold text-green-400 my-6">{allAttemptedPerfectly ? 'Perfect!' : 'Great Effort!'}</h2>
                                {!allAttemptedPerfectly && <p className="text-lg text-slate-300 mb-6">Here's your reading report.</p>}
                            </>
                        )}

                        {unattemptedIndices.length > 0 && !allSegmentsUnattempted && (
                            <div className="w-full max-w-2xl bg-yellow-900/50 rounded-lg p-3 mb-4 border border-yellow-700">
                                <p className="text-yellow-300">You did not attempt to read segment(s): {unattemptedIndices.map(i => i + 1).join(', ')}</p>
                            </div>
                        )}

                        {relevantMistakes.length > 0 && (
                            <div className="w-full max-w-2xl bg-slate-800 rounded-lg p-4 space-y-3 max-h-[40vh] overflow-y-auto">
                                {Object.entries(mistakesBySegment).map(([segmentIndex, segmentMistakes]) => {
                                    const relevantSegmentMistakes = (segmentMistakes as Mistake[]).filter((m: Mistake) => m.expected || m.said);
                                    if (relevantSegmentMistakes.length === 0) return null;
                                    return (
                                        <div key={segmentIndex} className="mb-4">
                                            <h4 className="font-bold text-lg text-cyan-400 mb-2 border-b border-cyan-700 pb-1">Segment {parseInt(segmentIndex) + 1}</h4>
                                            {relevantSegmentMistakes.map((mistake, index) => (
                                                <div key={index} className="flex items-center justify-between bg-slate-700 p-3 rounded-md mb-2 transition-all duration-300 hover:shadow-lg hover:ring-2 hover:ring-cyan-500">
                                                    <div className="flex-grow text-left">
                                                        <p className="text-sm text-slate-400">You said: <span className="font-bold text-red-400">{mistake.said || '(skipped)'}</span></p>
                                                        <p className="text-lg">Correct word: <span className="font-bold text-green-400">{mistake.expected || '(extra word)'}</span></p>
                                                    </div>
                                                    <button onClick={() => pronounceWord(mistake.expected)} className="p-3 ml-4 rounded-full bg-cyan-600 hover:bg-cyan-500 transition-colors" aria-label={`Listen to ${mistake.expected}`}><SoundIcon /></button>
                                                </div>
                                            ))}
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                        <button onClick={onBack} className="mt-8 px-8 py-4 bg-green-600 text-white font-bold rounded-lg text-2xl hover:bg-green-700">Finish</button>
                    </div>
                );
            default: return null;
        }
    };

    const getBackgroundClasses = () => {
        if (step === 'CHAPTER_SELECTION') return 'bg-cover bg-center';
        if (step === 'READING') return 'bg-cover bg-center';
        return 'bg-gradient-to-br from-indigo-900 to-slate-900';
    }

    return (
        <div className="w-full h-full text-white relative flex flex-col justify-center animate-fade-in">
            {step === 'CHAPTER_SELECTION' && (
                <video
                    src="/pirate-island-bg.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover z-0"
                />
            )}
            {step === 'READING' && (
                <div className="absolute inset-0 w-full h-full bg-cover bg-center z-0" style={{ backgroundImage: "url('/complete-background.png')" }}></div>
            )}
            {step !== 'CHAPTER_SELECTION' && step !== 'READING' && (
                <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-indigo-900 to-slate-900 z-0"></div>
            )}

            <div className="relative z-10 h-full flex flex-col">
                {resumePromptChapter && (
                    <div className="absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex justify-center items-center animate-fade-in">
                        <div className="bg-slate-800 p-8 rounded-2xl max-w-sm w-full border border-cyan-500 shadow-2xl shadow-cyan-500/20 flex flex-col items-center gap-4">
                            <h3 className="text-2xl font-bold">Resume Reading?</h3>
                            <p className="text-slate-300 text-center">
                                You have existing progress for "{resumePromptChapter.title}".
                            </p>
                            <div className="flex gap-4 mt-4">
                                <button onClick={handleResume} className="px-6 py-2 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700">Resume</button>
                                <button onClick={handleStartOver} className="px-6 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700">Start Over</button>
                            </div>
                        </div>
                    </div>
                )}
                {noContentMessage && <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-red-600 text-white text-lg font-bold px-6 py-3 rounded-full shadow-lg z-50">{noContentMessage}</div>}
                {step === 'LOADING_SEGMENTS' && <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-yellow-600 text-white text-lg font-bold px-6 py-3 rounded-full shadow-lg z-50 animate-pulse">{loadingMessage}</div>}
                {step !== 'READING' && step !== 'CHAPTER_SELECTION' && <h1 className="text-4xl sm:text-5xl font-bold text-cyan-400 text-center absolute top-6 left-1/2 -translate-x-1/2" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.7)' }}>Reading Arena</h1>}
                {step === 'READING' && (
                    <button
                        onClick={() => handleGoForward()}
                        className="absolute top-6 right-6 px-4 py-2 bg-slate-700 text-slate-300 font-bold rounded-full hover:bg-slate-600 z-50 shadow-sm"
                    >
                        Skip Mic ⏭️
                    </button>
                )}
                <div className="flex-grow flex flex-col justify-center overflow-auto">{renderContent()}</div>
            </div>
        </div>
    );
};