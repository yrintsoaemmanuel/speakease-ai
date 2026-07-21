import { useState, useEffect, useRef, useCallback } from 'react';

export const useAvatar3D = () => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [emotion, setEmotion] = useState('neutral');
  const [mouthOpen, setMouthOpen] = useState(0);
  const utteranceRef = useRef(null);

  const speak = useCallback((text) => {
    if (!text) return;
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 0.9;
    utterance.onstart = () => {
      setIsSpeaking(true);
      setEmotion('speaking');
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setEmotion('neutral');
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setEmotion('confused');
    };
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (utteranceRef.current) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setEmotion('neutral');
  }, []);

  const startThinking = useCallback(() => { setIsThinking(true); setEmotion('thinking'); }, []);
  const stopThinking = useCallback(() => { setIsThinking(false); setEmotion('neutral'); }, []);

  useEffect(() => {
    let interval;
    if (isSpeaking) {
      interval = setInterval(() => {
        const level = Math.random() * 0.8 + 0.1;
        setMouthOpen(level);
      }, 50);
    } else {
      setMouthOpen(0);
    }
    return () => clearInterval(interval);
  }, [isSpeaking]);

  return {
    isSpeaking,
    isThinking,
    isListening,
    emotion,
    mouthOpen,
    speak,
    stopSpeaking,
    startThinking,
    stopThinking,
    setEmotion,
  };
};
