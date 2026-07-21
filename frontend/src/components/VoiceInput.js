// src/components/VoiceInput.js
import React, { useState, useRef, useEffect } from 'react';
import styles from './VoiceInput.module.css';

const VoiceInput = ({ onTranscript, disabled }) => {
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);
  const silenceTimeoutRef = useRef(null);
  const lastTranscriptRef = useRef('');
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        if (!isMountedRef.current) return;
        setIsRecording(true);
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        lastTranscriptRef.current = '';
      };

      recognition.onresult = (event) => {
        if (!isMountedRef.current) return;
        let final = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) final += event.results[i][0].transcript;
          else interim += event.results[i][0].transcript;
        }
        const transcript = final || interim;
        if (transcript.trim()) {
          lastTranscriptRef.current = transcript.trim();
          onTranscript(lastTranscriptRef.current, false);
        }
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = setTimeout(() => {
          if (lastTranscriptRef.current && isMountedRef.current) {
            onTranscript(lastTranscriptRef.current, true);
            lastTranscriptRef.current = '';
            recognition.stop();
          }
        }, 2000);
      };

      recognition.onerror = (event) => {
        if (!isMountedRef.current) return;
        console.error('Speech error:', event.error);
        if (event.error === 'not-allowed') alert('Please allow microphone access.');
        setIsRecording(false);
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
      };

      recognition.onend = () => {
        if (!isMountedRef.current) return;
        setIsRecording(false);
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        if (lastTranscriptRef.current) {
          onTranscript(lastTranscriptRef.current, true);
          lastTranscriptRef.current = '';
        }
      };

      recognitionRef.current = recognition;
    } else {
      console.warn("Speech recognition not supported.");
    }

    return () => {
      isMountedRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
        recognitionRef.current = null;
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }
    };
  }, [onTranscript]);

  const startRecording = () => {
    if (disabled || !recognitionRef.current) return;
    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error("Microphone error:", error);
    }
  };

  return (
    <div className={styles.container}>
      <button
        className={`${styles.recordBtn} ${isRecording ? styles.recording : ''}`}
        onClick={startRecording}
        disabled={disabled}
        title="Speak"
      >
        <i className="fas fa-microphone-alt"></i>
        {isRecording && (
          <div className={styles.wave}>
            <span></span><span></span><span></span>
          </div>
        )}
      </button>
      {isRecording && (
        <div className={styles.visualizer}>
          <div className={styles.bars}>
            {[...Array(12)].map((_, i) => (
              <div key={i} className={styles.bar}></div>
            ))}
          </div>
          <p>🎙️ Listening... (silence will auto‑send)</p>
        </div>
      )}
    </div>
  );
};

export default VoiceInput;
