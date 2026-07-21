// src/hooks/useAvatar.js
import { useState, useEffect, useRef, useCallback } from 'react';

const useAvatar = () => {
  const [emotion, setEmotion] = useState('neutral');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [eyeBlink, setEyeBlink] = useState(false);
  const currentUtteranceRef = useRef(null);

  // Clignotement automatique des yeux
  useEffect(() => {
    const interval = setInterval(() => {
      setEyeBlink(true);
      setTimeout(() => setEyeBlink(false), 150);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Animation de la bouche pendant la parole
  useEffect(() => {
    let interval;
    if (isSpeaking) {
      interval = setInterval(() => {
        setMouthOpen(Math.random() * 0.8 + 0.2);
      }, 120);
    } else {
      setMouthOpen(0);
    }
    return () => clearInterval(interval);
  }, [isSpeaking]);

  // Parler avec synthèse vocale
  const speak = useCallback((text, onEnd) => {
    if (!text) return;
    if (currentUtteranceRef.current) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.onstart = () => {
      setIsSpeaking(true);
      setEmotion('happy');
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setEmotion('neutral');
      if (onEnd) onEnd();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setEmotion('confused');
    };
    currentUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  // Arrêter la parole
  const stopSpeaking = useCallback(() => {
    if (currentUtteranceRef.current) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  // Changer l’émotion
  const setEmotionState = useCallback((newEmotion) => {
    setEmotion(newEmotion);
  }, []);

  // Démarrer / arrêter la réflexion
  const startThinking = useCallback(() => {
    setIsThinking(true);
    setEmotion('thinking');
  }, []);

  const stopThinking = useCallback(() => {
    setIsThinking(false);
    setEmotion('neutral');
  }, []);

  return {
    emotion,
    isSpeaking,
    isThinking,
    mouthOpen,
    eyeBlink,
    speak,
    stopSpeaking,
    setEmotion: setEmotionState,
    startThinking,
    stopThinking
  };
};

export default useAvatar;
