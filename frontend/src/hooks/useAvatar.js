import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

const useAvatar = () => {
  const [emotion, setEmotion] = useState('neutral');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [eyeBlink, setEyeBlink] = useState(false);

  // Audio system references
  const audioRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Auto-blinking effect
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setEyeBlink(true);
      setTimeout(() => setEyeBlink(false), 120);
    }, 3200);

    return () => clearInterval(blinkInterval);
  }, []);

  // Web Audio Analyser Loop to calculate real-time voice volume amplitude
  const analyzeVoiceAmplitude = useCallback(() => {
    const analyser = analyserRef.current;
    const audio = audioRef.current;

    if (!analyser || !audio || audio.paused) {
      setMouthOpen(0);
      return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const runAnalysis = () => {
      if (audio.paused || audio.ended) {
        setMouthOpen(0);
        return;
      }
      
      analyser.getByteFrequencyData(dataArray);
      
      // Focus on vocal frequency range (lower to mid frequency bins)
      let sum = 0;
      const binsToUse = Math.min(bufferLength, 32); 
      for (let i = 0; i < binsToUse; i++) {
        sum += dataArray[i];
      }
      const average = sum / binsToUse;
      
      // Map volume amplitude (0 - 255) to mouthOpen ratio (0.0 - 1.0)
      // Standard spoken voice RMS peak ranges around 40-70 decibels
      const mouthRatio = Math.min(1, average / 40);
      setMouthOpen(mouthRatio);
      
      animationFrameRef.current = requestAnimationFrame(runAnalysis);
    };

    runAnalysis();
  }, []);

  // Set up Audio element and hook cleanups
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    audio.onplay = () => {
      setIsSpeaking(true);
      setEmotion('explaining');
      analyzeVoiceAmplitude();
    };

    audio.onended = () => {
      setIsSpeaking(false);
      setMouthOpen(0);
      setEmotion('neutral');
    };

    audio.onerror = (e) => {
      console.warn("Audio playback ended or failed:", e);
      setIsSpeaking(false);
      setMouthOpen(0);
      setEmotion('neutral');
    };

    return () => {
      audio.pause();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [analyzeVoiceAmplitude]);

  // Lazy initialize AudioContext on user gesture
  const initAudioContext = () => {
    if (typeof window === 'undefined') return;
    try {
      if (!audioContextRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.55;

          const source = ctx.createMediaElementSource(audioRef.current);
          source.connect(analyser);
          analyser.connect(ctx.destination);

          audioContextRef.current = ctx;
          analyserRef.current = analyser;
          sourceRef.current = source;
        }
      }

      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
    } catch (e) {
      console.warn("Could not load Web Audio API constraints:", e);
    }
  };

  // Speaks using backend TTS API
  const speak = useCallback(async (text, onEnd) => {
    if (!text) return;
    initAudioContext();

    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);

      setIsSpeaking(true);
      
      // Fetch text-to-speech stream from backend
      // We route to /api/tts which proxies to port 8000
      const response = await axios.post('/api/tts', { text }, { responseType: 'blob' });
      const audioBlob = response.data;
      const audioUrl = URL.createObjectURL(audioBlob);

      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        
        // Listen once for custom end callback
        if (onEnd) {
          const originalEnd = audioRef.current.onended;
          audioRef.current.onended = () => {
            setIsSpeaking(false);
            setMouthOpen(0);
            setEmotion('neutral');
            onEnd();
            audioRef.current.onended = originalEnd; // restore
          };
        }

        audioRef.current.play().catch(err => {
          console.warn("Autoplay blocked by browser settings. Interactive tap required:", err);
          setIsSpeaking(false);
        });
      }
    } catch (err) {
      console.error("Text to speech API error:", err);
      setIsSpeaking(false);
      setEmotion('neutral');
      
      // Fallback: Local speech synthesis
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 0.95;
        
        utterance.onstart = () => {
          setIsSpeaking(true);
          setEmotion('explaining');
          
          // Basic interval lip-sync fallback
          let toggle = false;
          const lipSyncInterval = setInterval(() => {
            setMouthOpen(toggle ? 0.6 : 0.1);
            toggle = !toggle;
          }, 150);
          utterance._interval = lipSyncInterval;
        };

        utterance.onend = () => {
          setIsSpeaking(false);
          setMouthOpen(0);
          setEmotion('neutral');
          clearInterval(utterance._interval);
          if (onEnd) onEnd();
        };

        utterance.onerror = () => {
          setIsSpeaking(false);
          setMouthOpen(0);
          setEmotion('neutral');
          clearInterval(utterance._interval);
        };

        // Select male voice
        const voices = window.speechSynthesis.getVoices();
        const maleVoice = voices.find(v => 
          v.lang.startsWith('en') && 
          (v.name.includes('David') || v.name.includes('Male') || v.name.includes('Google UK English Male'))
        );
        if (maleVoice) utterance.voice = maleVoice;

        window.speechSynthesis.speak(utterance);
      }
    }
  }, []);

  // Stops any active audio streaming instantly (Voice Interruption)
  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    setIsSpeaking(false);
    setMouthOpen(0);
    setEmotion('neutral');
  }, []);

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
    setEmotion,
    startThinking,
    stopThinking
  };
};

export default useAvatar;
