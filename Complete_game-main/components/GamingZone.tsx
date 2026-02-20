import React, { useState } from 'react';
import { GameType } from '../types';
import { GameMap } from './GameMap';
import { FlappyBirdGame } from './games/FlappyBirdGame';
import { MemoryGame } from './games/MemoryGame';
import { ColorMatchGame } from './games/ColorMatchGame';
import { ReactionGame } from './games/ReactionGame';

interface GamingZoneProps {
    onBackToHome: () => void;
    remainingTime: number;
    maxTime: number;
}

export const GamingZone: React.FC<GamingZoneProps> = ({ onBackToHome, remainingTime, maxTime }) => {
    const [activeGame, setActiveGame] = useState<GameType | null>(null);

    const isGameOver = remainingTime <= 0;

    const renderActiveGame = () => {
        switch (activeGame) {
            case GameType.FlappyBird:
                return <FlappyBirdGame isGameOver={isGameOver} />;
            case GameType.Memory:
                return <MemoryGame isGameOver={isGameOver} />;
            case GameType.ColorMatch:
                return <ColorMatchGame isGameOver={isGameOver} />;
            case GameType.Reaction:
                return <ReactionGame isGameOver={isGameOver} />;
            default:
                return null;
        }
    };

    if (!activeGame) {
        return (
            <div className="relative h-full w-full">
                <GameMap
                    onSelectGame={(game) => setActiveGame(game)}
                    remainingTime={remainingTime}
                    maxTime={maxTime}
                />
                <button
                    onClick={onBackToHome}
                    className="fixed top-4 left-4 z-[100] px-4 py-2 bg-white text-black font-semibold rounded-lg shadow hover:bg-slate-200 transition-colors"
                >
                    Back to Home
                </button>
            </div>
        );
    }

    return (
        <div className="relative h-screen w-screen bg-slate-900">
            {renderActiveGame()}
            <button
                onClick={() => setActiveGame(null)}
                className="fixed top-4 left-4 z-[100] px-4 py-2 bg-red-500 text-white font-semibold rounded-lg shadow hover:bg-red-400 transition-colors"
            >
                Exit Game
            </button>
        </div>
    );
};
