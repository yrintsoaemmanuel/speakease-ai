// src/components/AvatarEmotion.jsx
import React from 'react';


const emotions = {
  happy: { icon: '😊', label: 'Happy' },
  thinking: { icon: '🤔', label: 'Thinking' },
  encouraging: { icon: '🎉', label: 'Encouraging' },
  neutral: { icon: '😐', label: 'Neutral' },
  confused: { icon: '😕', label: 'Confused' }
};

const AvatarEmotion = ({ emotion }) => {
  const current = emotions[emotion] || emotions.neutral;
  return (
    <div className="avatar-emotion">
      <span className="emotion-icon">{current.icon}</span>
      <span className="emotion-label">{current.label}</span>
    </div>
  );
};

export default AvatarEmotion;
