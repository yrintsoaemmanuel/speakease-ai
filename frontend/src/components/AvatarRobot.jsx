import React from 'react';
import styles from './AvatarRobot.module.css';

const AvatarRobot = ({ isSpeaking, isThinking, emotion, variant = 'default' }) => {
  const isBackground = variant === 'background';

  const emotionClass =
    emotion === 'happy' ? styles.happy :
    (emotion === 'thinking' || isThinking) ? styles.thinking :
    emotion === 'confused' ? styles.confused :
    '';

  return (
    <div
      className={[
        styles.robotContainer,
        isBackground && styles.background,
        isSpeaking && styles.speaking,
        isThinking && styles.thinking,
      ].filter(Boolean).join(' ')}
    >
      <div className={`${styles.robotHead} ${emotionClass}`}>
        <div className={styles.face}>
          <div className={styles.eyes}>
            <div className={`${styles.eye} ${styles.leftEye}`}>
              <div className={styles.iris}></div>
            </div>
            <div className={`${styles.eye} ${styles.rightEye}`}>
              <div className={styles.iris}></div>
            </div>
          </div>
          <div className={`${styles.mouth} ${isSpeaking ? styles.speakingMouth : ''}`}>
            <div className={styles.smile}></div>
          </div>
        </div>
        <div className={styles.neonGlow}></div>
      </div>
      {!isBackground && (
        <div className={styles.statusBadge}>
          {isSpeaking ? '🔊 SPEAKING' : isThinking ? '💭 THINKING' : '⚡ ONLINE'}
        </div>
      )}
    </div>
  );
};

export default AvatarRobot;
