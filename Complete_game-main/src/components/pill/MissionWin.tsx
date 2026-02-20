import React from 'react';
import { usePILL } from '../../pill/store/PILLProvider';

export const MissionWin: React.FC<{ onReturnToHome: () => void, onArcade: () => void }> = ({ onReturnToHome, onArcade }) => {
    const { ringStateDaily } = usePILL();

    const handleClaim = () => {
        // Logic for claiming arcade tokens
        onReturnToHome();
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#ffd32a' }}>
            <h1>Mission Complete! 🌟</h1>
            <p style={{ fontSize: '1.2rem', margin: '20px 0' }}>
                You earned points and progressed your rings today!
            </p>

            {ringStateDaily?.points && (
                <h2 style={{ color: '#2f3640' }}>Total Points: {ringStateDaily.points}</h2>
            )}

            <div style={{ marginTop: '30px', display: 'flex', gap: '20px' }}>
                <button
                    onClick={handleClaim}
                    style={{ padding: '15px 30px', fontSize: '1.2rem', backgroundColor: '#fff', color: '#2f3640', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Return Home
                </button>
                <button
                    onClick={onArcade}
                    style={{ padding: '15px 30px', fontSize: '1.2rem', backgroundColor: '#e84118', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                    Play Arcade Games
                </button>
            </div>
        </div>
    );
};
