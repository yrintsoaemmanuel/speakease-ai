import React, { useRef, useEffect, useState } from 'react';
import styles from './Avatar.module.css';

const Avatar = ({ isSpeaking, isThinking, emotion, mouthOpen, eyeBlink }) => {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTime(prev => prev + 0.02), 50);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let active = true;

    const draw = () => {
      if (!active) return;
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // --- Holographic background ---
      const bg = ctx.createRadialGradient(w/2, h/2, 10, w/2, h/2, w/2);
      bg.addColorStop(0, 'rgba(10, 30, 60, 0.2)');
      bg.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // --- Energy rings (Idle animation) ---
      for (let ring = 0; ring < 3; ring++) {
        const radius = w/2 * 0.75 + Math.sin(time * 0.5 + ring) * 10;
        ctx.beginPath();
        ctx.arc(w/2, h/2, radius, 0, Math.PI*2);
        ctx.strokeStyle = `rgba(0, 229, 255, ${0.1 + ring * 0.06})`;
        ctx.lineWidth = 1.5 - ring * 0.3;
        ctx.setLineDash([5, 10]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // --- Floating particles (always) ---
      for (let i = 0; i < 40; i++) {
        const angle = time * 0.6 + i * 1.2;
        const dist = w/2 * 0.65 + Math.sin(time * 0.8 + i) * 20;
        const x = w/2 + Math.cos(angle) * dist;
        const y = h/2 + Math.sin(angle) * dist * 0.7;
        const size = 1.5 + Math.sin(time + i) * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, size), 0, Math.PI*2);
        ctx.fillStyle = `rgba(0, 229, 255, ${0.2 + Math.sin(time + i) * 0.15})`;
        ctx.fill();
      }

      // --- Human face (semi‑robotic) ---
      ctx.shadowBlur = 20;
      ctx.shadowColor = 'rgba(0, 229, 255, 0.2)';
      ctx.beginPath();
      ctx.ellipse(w/2, h/2 - 5, w/2 * 0.5, h/2 * 0.62, 0, 0, Math.PI*2);
      const faceGrad = ctx.createRadialGradient(w/2 - 15, h/2 - 25, 20, w/2, h/2, w/2);
      faceGrad.addColorStop(0, 'rgba(210, 225, 240, 0.45)');
      faceGrad.addColorStop(0.6, 'rgba(170, 195, 215, 0.3)');
      faceGrad.addColorStop(1, 'rgba(130, 160, 180, 0.15)');
      ctx.fillStyle = faceGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // --- Holographic circuits (forehead) ---
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 0.8;
      const circuitTime = time * 0.3;
      for (let i = 0; i < 5; i++) {
        const cx = w/2 + Math.sin(circuitTime + i) * 20;
        const cy = h/2 - 35 + i * 6;
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy);
        ctx.lineTo(cx + 15, cy + 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 6);
        ctx.lineTo(cx + 10, cy + 2);
        ctx.stroke();
      }

      // --- Digital grid overlay ---
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
      ctx.lineWidth = 0.5;
      for (let i = -4; i <= 4; i++) {
        const y = h/2 + i * 14;
        ctx.beginPath();
        ctx.moveTo(w/2 - 30, y);
        ctx.lineTo(w/2 + 30, y);
        ctx.stroke();
      }
      for (let i = -4; i <= 4; i++) {
        const x = w/2 + i * 18;
        ctx.beginPath();
        ctx.moveTo(x, h/2 - 28);
        ctx.lineTo(x, h/2 + 28);
        ctx.stroke();
      }

      // --- Eyes (glowing blue, blink) ---
      const eyeY = h/2 - 10;
      const eyeLX = w/2 - 18, eyeRX = w/2 + 18;
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#00E5FF';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.ellipse(eyeLX, eyeY, 10, 12, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(eyeRX, eyeY, 10, 12, 0, 0, Math.PI*2);
      ctx.fill();
      const irisSize = eyeBlink ? 2 : 6;
      ctx.fillStyle = '#00E5FF';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(eyeLX, eyeY, irisSize, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eyeRX, eyeY, irisSize, 0, Math.PI*2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(eyeLX-2, eyeY-3, 2, 0, Math.PI*2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eyeRX-2, eyeY-3, 2, 0, Math.PI*2);
      ctx.fill();

      // --- Eyebrows (slight curve) ---
      ctx.strokeStyle = 'rgba(50, 70, 90, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeLX-12, eyeY-14);
      ctx.lineTo(eyeLX+8, eyeY-16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(eyeRX+12, eyeY-14);
      ctx.lineTo(eyeRX-8, eyeY-16);
      ctx.stroke();

      // --- Mouth (lip sync) ---
      const mouthY = h/2 + 16;
      if (mouthOpen > 0) {
        ctx.beginPath();
        ctx.ellipse(w/2, mouthY, 14, 5 + mouthOpen * 9, 0, 0, Math.PI*2);
        ctx.fillStyle = '#E040FB';
        ctx.fill();
        // tongue
        ctx.fillStyle = '#ff7b9c';
        ctx.beginPath();
        ctx.ellipse(w/2, mouthY + 2, 8, 3 + mouthOpen * 3, 0, 0, Math.PI*2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(w/2, mouthY-1, 7, 0.1, Math.PI-0.1);
        ctx.fillStyle = '#E040FB';
        ctx.fill();
        ctx.strokeStyle = '#E040FB';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(w/2-12, mouthY-1);
        ctx.quadraticCurveTo(w/2, mouthY-4, w/2+12, mouthY-1);
        ctx.stroke();
      }

      // --- Smile lines (soft) ---
      ctx.strokeStyle = 'rgba(150, 180, 200, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w/2-20, mouthY+5);
      ctx.quadraticCurveTo(w/2-30, mouthY+2, w/2-35, mouthY-2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w/2+20, mouthY+5);
      ctx.quadraticCurveTo(w/2+30, mouthY+2, w/2+35, mouthY-2);
      ctx.stroke();

      // --- Emotion indicator (Font Awesome icon drawn on canvas) ---
      // We use emojis here only because canvas text rendering of FontAwesome is complex;
      // in the UI we use FontAwesome. For canvas we keep simple Unicode.
      const emotionIcon = {
        happy: '😊',
        thinking: '🤔',
        encouraging: '🎉',
        confused: '😕',
        neutral: '✨'
      }[emotion] || '✨';
      ctx.font = "20px 'Segoe UI Emoji'";
      ctx.fillStyle = '#FFB830';
      ctx.fillText(emotionIcon, w-24, 24);

      // --- Label "SYNAPSE‑X PRIME" ---
      ctx.font = "bold 8px 'Courier New'";
      ctx.fillStyle = 'rgba(0, 229, 255, 0.7)';
      ctx.textAlign = 'center';
      ctx.fillText('SYNAPSE‑X PRIME', w/2, h-8);
      ctx.textAlign = 'left';

      animRef.current = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      active = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [mouthOpen, eyeBlink, emotion, isSpeaking, isThinking, time]);

  return (
    <div className={`${styles.container} ${isSpeaking ? styles.speaking : ''} ${isThinking ? styles.thinking : ''}`}>
      <canvas ref={canvasRef} width="170" height="180" className={styles.canvas} />
      <div className={styles.status}>
        {isSpeaking ? <><i className="fas fa-microphone-alt"></i> SPEAKING</> : 
         isThinking ? <><i className="fas fa-brain"></i> THINKING</> : 
         <><i className="fas fa-bolt"></i> ONLINE</>}
      </div>
    </div>
  );
};

export default Avatar;
