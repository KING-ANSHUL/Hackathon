import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { MicrophoneIcon } from './icons/MicrophoneIcon';
import { usePILL, emitEvent } from '../src/pill/store/PILLProvider';
import { selectPracticeWords } from '../src/pill/content/contentSelector';

import { useAudioRecorder, transcribeAudioWithGemini } from './hooks/useAudioRecorder';

type Step = 'LEVEL_SELECTION' | 'LOADING' | 'INSTRUCTIONS' | 'GAME';
type FeedbackState = 'CORRECT' | 'INCORRECT_RETRY' | 'INCORRECT_FINAL';
type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Random';

interface VocabVaultGameProps {
  onBack: (completed: boolean) => void;
  addTime: (seconds: number) => void;
}

export const VocabVaultGame: React.FC<VocabVaultGameProps> = ({ onBack, addTime }) => {
  const { profile, wordBank } = usePILL();
  const [step, setStep] = useState<Step>('LOADING');
  const [words, setWords] = useState<string[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);
  const hasProcessed = useRef(false);
  const { isRecording: isRecognitionActive, startRecording, stopRecording, abortRecording } = useAudioRecorder();

  const cleanWord = (word: string) => word.trim().toLowerCase().replace(/[.,?!]/g, '');

  const fetchPracticeWords = useCallback(() => {
    if (!profile) return;
    setIsLoading(true);
    setError(null);
    setStep('LOADING');

    setTimeout(() => {
      const selected = selectPracticeWords(profile, wordBank, 10);
      if (selected && selected.length > 0) {
        setWords(selected);
        setCurrentWordIndex(0);
        setFeedback(null);
        setAttemptCount(0);
        setStep('INSTRUCTIONS');
      } else {
        setError('Could not find words to practice.');
        setStep('LEVEL_SELECTION');
      }
      setIsLoading(false);
    }, 500);
  }, [profile, wordBank]);

  useEffect(() => {
    // Auto-start fetch when mounting
    if (step === 'LOADING' && profile && words.length === 0) {
      fetchPracticeWords();
    }
  }, [step, profile, words, fetchPracticeWords]);

  const handleLevelSelect = (level: Difficulty) => {
    fetchPracticeWords();
  };

  const handleSuccess = useCallback(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    abortRecording();

    const currentW = words[currentWordIndex];
    emitEvent({ type: 'WORD_ATTEMPT', payload: { word: currentW } });
    emitEvent({ type: 'WORD_RESULT', payload: { word: currentW, result: 'GREEN' } });

    setFeedback('CORRECT');
  }, [abortRecording, words, currentWordIndex]);

  const handleFailure = useCallback((reason: 'timeout' | 'wrong') => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    abortRecording();

    const currentW = words[currentWordIndex];
    emitEvent({ type: 'WORD_ATTEMPT', payload: { word: currentW } });

    if (reason === 'timeout') {
      emitEvent({ type: 'WORD_RESULT', payload: { word: currentW, result: 'YELLOW' } });
      setFeedback('INCORRECT_RETRY');
    } else {
      emitEvent({ type: 'WORD_RESULT', payload: { word: currentW, result: 'RED' } });
      setFeedback('INCORRECT_FINAL');
    }
  }, [abortRecording, words, currentWordIndex]);

  const handleToggleRecognition = useCallback(async () => {
    if (step !== 'GAME' || feedback) return;
    if (isRecognitionActive) {
      const audioBase64 = await stopRecording();
      if (!audioBase64) {
        handleFailure('timeout');
        return;
      }

      const transcript = await transcribeAudioWithGemini(audioBase64);
      const targetWord = cleanWord(words[currentWordIndex]);

      if (cleanWord(transcript).includes(targetWord)) {
        handleSuccess();
      } else {
        handleFailure('wrong');
      }
    } else {
      hasProcessed.current = false;
      try {
        setRecognitionError(null);
        await startRecording();
      } catch (e: any) {
        setRecognitionError("Mic could not be started.");
      }
    }
  }, [isRecognitionActive, startRecording, stopRecording, handleSuccess, handleFailure, step, feedback, words, currentWordIndex]);

  useEffect(() => {
    return () => abortRecording();
  }, [abortRecording]);

  const moveToNextWord = useCallback(() => {
    setFeedback(null);
    setAttemptCount(0);
    if (currentWordIndex < words.length - 1) {
      setCurrentWordIndex(prevIndex => prevIndex + 1);
    } else {
      setStep('LEVEL_SELECTION');
      setWords([]);
      setCurrentWordIndex(0);
    }
  }, [currentWordIndex, words.length]);

  const changeLevel = useCallback(() => {
    setStep('LEVEL_SELECTION');
    setWords([]);
    setCurrentWordIndex(0);
    setFeedback(null);
    setAttemptCount(0);
  }, []);

  const handleTryAgain = useCallback(() => {
    setFeedback(null);
  }, []);

  useEffect(() => {
    if (step === 'INSTRUCTIONS') {
      const timer = setTimeout(() => {
        setStep('GAME');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const renderFeedbackContent = () => {
    switch (feedback) {
      case 'CORRECT':
        return (
          <div className="text-center animate-fade-in">
            <p className="text-3xl font-bold text-green-400 mb-4">Correct!</p>
            <div className="flex gap-4">
              <button onClick={moveToNextWord} className="px-6 py-3 bg-cyan-600 rounded-lg font-bold text-lg hover:bg-cyan-700 transition-colors">Next Word</button>
              <button onClick={changeLevel} className="px-6 py-3 bg-indigo-600 rounded-lg font-bold text-lg hover:bg-indigo-700 transition-colors">Change Level</button>
            </div>
          </div>
        );
      case 'INCORRECT_RETRY':
        return (
          <div className="text-center animate-fade-in">
            <p className="text-3xl font-bold text-yellow-400 mb-4">Not quite, give it another shot!</p>
            <div className="flex flex-wrap justify-center gap-4">
              <button onClick={handleTryAgain} className="px-6 py-3 bg-yellow-600 rounded-lg font-bold text-lg hover:bg-yellow-700 transition-colors">Try Again</button>
              <button onClick={moveToNextWord} className="px-6 py-3 bg-cyan-600 rounded-lg font-bold text-lg hover:bg-cyan-700 transition-colors">Next Word</button>
              <button onClick={changeLevel} className="px-6 py-3 bg-indigo-600 rounded-lg font-bold text-lg hover:bg-indigo-700 transition-colors">Change Level</button>
            </div>
          </div>
        );
      case 'INCORRECT_FINAL':
        return (
          <div className="text-center animate-fade-in">
            <p className="text-3xl font-bold text-red-500 mb-4">Oops! The word was "{words[currentWordIndex]}"</p>
            <div className="flex gap-4">
              <button onClick={moveToNextWord} className="px-6 py-3 bg-cyan-600 rounded-lg font-bold text-lg hover:bg-cyan-700 transition-colors">Next Word</button>
              <button onClick={changeLevel} className="px-6 py-3 bg-indigo-600 rounded-lg font-bold text-lg hover:bg-indigo-700 transition-colors">Change Level</button>
            </div>
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center animate-fade-in text-center h-full">
            <button onClick={handleToggleRecognition} className={`flex items-center gap-3 text-2xl px-6 py-4 rounded-full text-white transition-colors ${isRecognitionActive ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-cyan-600 hover:bg-cyan-500'}`}>
              <MicrophoneIcon />
              <span>
                {isRecognitionActive ? 'Stop Recording' : 'Click to Speak'}
              </span>
            </button>
          </div>
        );
    }
  }

  const renderContent = () => {
    switch (step) {
      case 'LEVEL_SELECTION':
        return (
          <div className="p-8 text-center">
            <h2 className="text-3xl font-bold text-cyan-400 mb-6">Select a Difficulty</h2>
            {error && <p className="text-red-400 mb-4">{error}</p>}
            <div className="flex flex-wrap justify-center gap-4">
              {(['Easy', 'Medium', 'Hard', 'Random'] as Difficulty[]).map(level => (
                <button key={level} onClick={() => handleLevelSelect(level)} className="px-8 py-4 bg-slate-800 rounded-lg font-bold text-2xl hover:bg-cyan-700 transition-colors transform hover:scale-105">
                  {level}
                </button>
              ))}
            </div>
          </div>
        );
      case 'LOADING':
        return <div className="text-center text-slate-300 animate-pulse text-2xl">Brewing some words...</div>;
      case 'INSTRUCTIONS':
        return (
          <div className="p-8 text-center animate-fade-in">
            <h2 className="text-3xl font-bold text-cyan-400 mb-6">Get Ready!</h2>
            <p className="text-xl">Words will appear one by one. Read each one aloud as you see it.</p>
          </div>
        );
      case 'GAME':
        return (
          <div className="flex flex-col items-center justify-center gap-12 h-full">
            <p className="text-7xl font-extrabold" style={{ textShadow: '3px 3px 10px rgba(0,0,0,0.5)' }}>
              {words.length > 0 ? words[currentWordIndex] : ''}
            </p>
            <div className="h-24">
              {renderFeedbackContent()}
            </div>
            {recognitionError && <p className="text-red-500 mt-4">{recognitionError}</p>}
          </div>
        );
    }
  };

  return (
    <div className="w-full h-full bg-purple-900 text-white relative flex flex-col justify-center animate-fade-in p-4">
      <h1 className="text-4xl sm:text-5xl font-bold text-cyan-400 text-center absolute top-6 left-1/2 -translate-x-1/2" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.7)' }}>Vocab Vault</h1>
      <button onClick={() => onBack(false)} className="absolute top-6 left-6 text-slate-300 hover:text-white transition-colors z-20 font-bold flex items-center gap-2">
        <span className="text-2xl">&larr;</span> Back
      </button>
      {step === 'GAME' && (
        <button
          onClick={() => handleFailure('timeout')}
          className="absolute top-6 right-6 px-4 py-2 bg-slate-700 text-slate-300 font-bold rounded-full hover:bg-slate-600 z-50 shadow-sm"
        >
          Skip Mic ⏭️
        </button>
      )}
      <div className="flex-grow flex flex-col justify-center">
        {renderContent()}
      </div>
    </div>
  );
};