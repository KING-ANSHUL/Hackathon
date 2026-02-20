import { useState, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';

export const useAudioRecorder = () => {
    const [isRecording, setIsRecording] = useState(false);
    const mediaRecorder = useRef<MediaRecorder | null>(null);
    const audioChunks = useRef<BlobPart[]>([]);

    const startRecording = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder.current = new MediaRecorder(stream);
            audioChunks.current = [];

            mediaRecorder.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunks.current.push(event.data);
                }
            };

            mediaRecorder.current.start();
            setIsRecording(true);
        } catch (error) {
            console.error("Error accessing microphone:", error);
            throw error;
        }
    }, []);

    const stopRecording = useCallback((): Promise<string> => {
        return new Promise((resolve) => {
            if (!mediaRecorder.current) {
                resolve("");
                return;
            }

            mediaRecorder.current.onstop = () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.readAsDataURL(audioBlob);
                reader.onloadend = () => {
                    const base64data = reader.result as string;
                    // remove data prefix
                    const base64 = base64data.split(',')[1];
                    resolve(base64);
                };
                
                setIsRecording(false);
                mediaRecorder.current?.stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.current.stop();
        });
    }, []);

    const abortRecording = useCallback(() => {
        if (mediaRecorder.current && isRecording) {
            mediaRecorder.current.onstop = null; // Prevent handling resolving
            mediaRecorder.current.stop();
            mediaRecorder.current.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
        }
    }, [isRecording]);

    return { isRecording, startRecording, stopRecording, abortRecording };
};

export const transcribeAudioWithGemini = async (base64Audio: string): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
                {
                    role: 'user',
                    parts: [
                        { inlineData: { data: base64Audio, mimeType: 'audio/webm' } },
                        { text: "Please transcribe this audio exactly. Just give the raw transcription, and nothing else. If there is no speech, return an empty string." }
                    ]
                }
            ],
            config: {
                temperature: 0.1
            }
        });

        return response.text.trim();
    } catch (e) {
        console.error("Audio transcription failed:", e);
        return "";
    }
};
