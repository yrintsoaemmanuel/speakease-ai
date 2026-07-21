import React, { useState } from 'react';
import styles from './MessageBubble.module.css';

const MessageBubble = ({ message, isUser, userGender, onReplay, onImprove, isSpeaking }) => {
    const [showOptions, setShowOptions] = useState(false);
    
    if (!message || !message.content) return null;
    
    const getAvatar = () => {
        if (isUser) {
            return userGender === 'Male' ? <i className="fas fa-user-circle"></i> : 
                   userGender === 'Female' ? <i className="fas fa-user-circle"></i> : 
                   <i className="fas fa-user-astronaut"></i>;
        }
        return <i className="fas fa-robot"></i>;
    };
    
    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    
    return (
        <div className={`${styles.messageBubble} ${isUser ? styles.user : styles.ai} ${isSpeaking ? styles.speaking : ''}`}>
            <div className={styles.messageAvatar}>
                {getAvatar()}
                {isSpeaking && !isUser && <div className={styles.speakingWave}><span></span><span></span><span></span></div>}
            </div>
            
            <div className={styles.messageWrapper}>
                <div className={styles.bubbleContent}>
                    <div className={styles.messageText}>
                        {message.content}
                    </div>
                    
                    {message.feedback && !isUser && (
                        <div className={styles.messageFeedback}>
                            <i className="fas fa-info-circle"></i>
                            <span className={styles.feedbackText}>{message.feedback}</span>
                        </div>
                    )}
                    
                    <div className={styles.messageMeta}>
                        <span className={styles.messageTime}>
                            <i className="far fa-clock"></i> {formatTime(message.timestamp)}
                        </span>
                        
                        {isUser && (
                            <div className={styles.messageActions}>
                                <button className={styles.actionBtn} onClick={() => setShowOptions(!showOptions)}>
                                    <i className="fas fa-ellipsis-h"></i>
                                </button>
                                
                                {showOptions && (
                                    <div className={styles.actionMenu}>
                                        <button onClick={() => onReplay && onReplay()}>
                                            <i className="fas fa-repeat"></i> Replay
                                        </button>
                                        <button onClick={() => onImprove && onImprove()}>
                                            <i className="fas fa-magic"></i> Improve
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MessageBubble;
