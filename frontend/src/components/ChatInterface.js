/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import ThemeSelector from './ThemeSelector';
import ProgressDashboard from './ProgressDashboard';
import VoiceInput from './VoiceInput';
import FeedbackPanel from './FeedbackPanel';
import MessageBubble from './MessageBubble';
import Avatar3D from './Avatar3D';
import { useAvatar3D } from '../hooks/useAvatar3D';
import styles from './ChatInterface.module.css';

const ChatInterface = ({ userData, onLogout }) => {
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedTheme, setSelectedTheme] = useState(null);
    const [showHelp, setShowHelp] = useState(false);
    const [showFeedback, setShowFeedback] = useState(true);
    const [mode, setMode] = useState('normal');
    const [currentFeedback, setCurrentFeedback] = useState(null);
    const [progress, setProgress] = useState({ fluency: 0, confidence: 0, totalInteractions: 0 });

    const {
        isSpeaking,
        isThinking,
        isListening,
        emotion,
        mouthOpen,
        speak,
        stopSpeaking,
        startThinking,
        stopThinking,
    } = useAvatar3D();

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        loadUserData();
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    };

    const loadUserData = async () => {
        try {
            const res = await axios.get(`http://localhost:8000/api/get_history.php?user=${userData.name}`);
            if (res.data?.history && res.data.history.length > 0) {
                setMessages(res.data.history.map((m, idx) => ({ ...m, id: Date.now() + idx })));
            } else {
                const welcomeMsg = `Hello ${userData.name}! Nice to meet you. How are you doing today?`;
                setMessages([{
                    id: Date.now(),
                    role: 'ai',
                    content: welcomeMsg,
                    timestamp: new Date(),
                    feedback: "Welcome to SpeakEase AI! Let's practice English together."
                }]);
                speak(welcomeMsg);
            }
            if (res.data?.progress) setProgress(res.data.progress);
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    };

    const replayText = (text) => {
        if (!text) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
    };

    const sendMessage = async (text) => {
        const messageText = text || inputText;
        if (!messageText?.trim()) return;

        const userMsg = messageText.trim();
        setInputText('');
        setCurrentFeedback(null);

        stopSpeaking();
        startThinking();

        setMessages(prev => [...prev, {
            id: Date.now(),
            role: 'user',
            content: userMsg,
            timestamp: new Date()
        }]);

        setIsLoading(true);

        try {
            const response = await axios.post('http://localhost:8000/api/chat.php', {
                message: userMsg,
                theme: selectedTheme || 'General Conversation',
                mode: mode,
                user: userData.name,
                history: messages.slice(-10).map(m => ({ role: m.role, content: m.content }))
            });

            if (response.data && response.data.reply) {
                const aiMessage = {
                    id: Date.now() + 1,
                    role: 'ai',
                    content: response.data.reply,
                    timestamp: new Date(),
                    feedback: response.data.feedback
                };
                setMessages(prev => [...prev, aiMessage]);

                stopThinking();
                speak(response.data.reply);

                if (response.data.feedback) {
                    setCurrentFeedback({
                        message: response.data.feedback,
                        grammarScore: { score: response.data.fluency_score || 60 },
                        suggestions: ["Keep practicing!", "Great effort!", "Try to use new vocabulary"]
                    });
                }

                setProgress(prev => ({
                    ...prev,
                    totalInteractions: (prev.totalInteractions || 0) + 1,
                    fluency: Math.min(100, (prev.fluency || 0) + (response.data.fluency_score || 5)),
                    confidence: Math.min(100, (prev.confidence || 0) + (response.data.confidence_score || 3))
                }));
            }
        } catch (error) {
            console.error('Error:', error);
            const errorMsg = "Hello! I'm here to help you practice English. What would you like to talk about?";
            const errorMessage = {
                id: Date.now() + 1,
                role: 'ai',
                content: errorMsg,
                timestamp: new Date(),
                feedback: "Let's continue our conversation!"
            };
            setMessages(prev => [...prev, errorMessage]);
            stopThinking();
            speak(errorMsg);
        } finally {
            setIsLoading(false);
            setTimeout(scrollToBottom, 100);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const handleVoiceTranscript = (transcript, send = false) => {
        if (transcript && transcript.trim()) {
            setInputText(transcript);
            if (send) {
                sendMessage(transcript);
            }
        }
    };

    const handleReplay = (content) => replayText(content);

    const handleImprove = async (content) => {
        setIsLoading(true);
        stopSpeaking();
        startThinking();
        try {
            const res = await axios.post('http://localhost:8000/api/chat.php', {
                message: `Can you help me improve this sentence: "${content}"`,
                theme: selectedTheme || 'General',
                mode: 'normal',
                user: userData.name,
                history: []
            });
            if (res.data?.reply) {
                const improvedMsg = {
                    id: Date.now(),
                    role: 'ai',
                    content: res.data.reply,
                    timestamp: new Date(),
                    feedback: res.data.feedback
                };
                setMessages(prev => [...prev, improvedMsg]);
                stopThinking();
                speak(res.data.reply);
            } else {
                stopThinking();
            }
        } catch (error) {
            console.error('Error improving message:', error);
            stopThinking();
        } finally {
            setIsLoading(false);
        }
    };

    const helpCategories = [
        { category: "Starters", phrases: ["I think that...", "In my opinion...", "From my perspective...", "I believe that..."] },
        { category: "Agreeing", phrases: ["I agree because...", "That's a good point...", "Absolutely, and...", "You're right about..."] },
        { category: "Asking", phrases: ["Could you explain more?", "What do you mean by...", "Can you give an example?", "How does that work?"] },
        { category: "Expressions", phrases: ["That's interesting!", "I see what you mean", "Let me think about that", "That makes sense"] }
    ];

    return (
        <div className={styles.chatInterface}>
            <div className={styles.chatHeader}>
                <div className={styles.headerLeft}>
                    <div className={styles.userInfo}>
                        <span className={styles.userAvatar}>
                            {userData.gender === 'Male' ? <i className="fas fa-mars"></i> :
                             userData.gender === 'Female' ? <i className="fas fa-venus"></i> :
                             <i className="fas fa-genderless"></i>}
                        </span>
                        <div className={styles.userDetails}>
                            <span className={styles.userName}>{userData.name}</span>
                            <span className={styles.userAge}><i className="fas fa-birthday-cake"></i> {userData.age} years</span>
                        </div>
                    </div>
                </div>
                <div className={styles.headerCenter}>
                    <div className={styles.modeSelector}>
                        <button className={`${styles.modeBtn} ${mode === 'normal' ? styles.active : ''}`} onClick={() => setMode('normal')}>
                            <i className="fas fa-peace"></i> Normal
                        </button>
                        <button className={`${styles.modeBtn} ${mode === 'pressure' ? styles.active : ''}`} onClick={() => setMode('pressure')}>
                            <i className="fas fa-bolt"></i> Pressure
                        </button>
                    </div>
                </div>
                <div className={styles.headerRight}>
                    <button onClick={onLogout} className={styles.logoutBtn}>
                        <i className="fas fa-sign-out-alt"></i> Logout
                    </button>
                </div>
            </div>

            <div className={styles.chatMain}>
                <div className={styles.chatSidebar}>
                    <ThemeSelector selectedTheme={selectedTheme} onSelectTheme={setSelectedTheme} />
                    <ProgressDashboard progress={progress} userData={userData} />
                </div>

                <div className={styles.chatArea}>
                    {/* Avatar 3D placé dans la conversation */}
                    <div className={styles.avatarContainer}>
                        <Avatar3D
                            isSpeaking={isSpeaking}
                            isThinking={isThinking}
                            isListening={isListening}
                            emotion={emotion}
                            mouthOpen={mouthOpen}
                        />
                    </div>

                    <div className={styles.messagesContainer}>
                        {messages.map((msg, index) => (
                            <MessageBubble
                                key={msg.id || index}
                                message={msg}
                                isUser={msg.role === 'user'}
                                userGender={userData.gender}
                                onReplay={() => handleReplay(msg.content)}
                                onImprove={() => handleImprove(msg.content)}
                                isSpeaking={false}
                            />
                        ))}
                        {isLoading && (
                            <div className={styles.messageAiLoading}>
                                <div className={styles.messageAvatar}><i className="fas fa-robot"></i></div>
                                <div className={styles.typingIndicator}>
                                    <span></span><span></span><span></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {showFeedback && currentFeedback && (
                        <div className={styles.feedbackContainer}>
                            <FeedbackPanel
                                feedback={currentFeedback.message}
                                grammarScore={currentFeedback.grammarScore}
                                suggestions={currentFeedback.suggestions}
                            />
                        </div>
                    )}

                    <div className={styles.inputArea}>
                        <button className={styles.helpBtn} onClick={() => setShowHelp(!showHelp)} title="Need help?">
                            <i className="fas fa-question-circle"></i>
                        </button>

                        <button
                            className={`${styles.feedbackToggleBtn} ${showFeedback ? styles.active : ''}`}
                            onClick={() => setShowFeedback(!showFeedback)}
                            title={showFeedback ? "Hide feedback" : "Show feedback"}
                        >
                            <i className="fas fa-comment-dots"></i>
                            <span>Feedback</span>
                        </button>

                        {showHelp && (
                            <div className={styles.helpDropdown}>
                                {helpCategories.map((cat, idx) => (
                                    <div key={idx} className={styles.helpCategory}>
                                        <div className={styles.helpCategoryTitle}>{cat.category}</div>
                                        {cat.phrases.map((phrase, pIdx) => (
                                            <div key={pIdx} className={styles.helpPhrase} onClick={() => {
                                                setInputText(phrase);
                                                setShowHelp(false);
                                                inputRef.current?.focus();
                                            }}>
                                                {phrase}
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}

                        <textarea
                            ref={inputRef}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Type your message here..."
                            disabled={isLoading}
                            rows={1}
                        />

                        <VoiceInput onTranscript={handleVoiceTranscript} disabled={isLoading} />

                        <button className={styles.sendBtn} onClick={() => sendMessage()} disabled={isLoading || !inputText.trim()}>
                            <i className="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatInterface;
