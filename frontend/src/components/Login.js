import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './Login.module.css';

const Login = ({ onLogin }) => {
    const [pesdeau, setPesdeau] = useState('');
    const [password, setPassword] = useState('');
    const [gender, setGender] = useState('');
    const [error, setError] = useState('');
    const [isPlaying, setIsPlaying] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        const utterance = new SpeechSynthesisUtterance("Hello! I am SpeakEase AI. Your personal English conversation coach.");
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);
        return () => window.speechSynthesis.cancel();
    }, []);

    const handleReplayVoice = () => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance("Hello! I am SpeakEase AI. Your personal English conversation coach.");
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!pesdeau.trim() || !password.trim()) {
            setError('Please fill in all fields');
            return;
        }
        if (isRegistering && !gender) {
            setError('Please select your gender');
            return;
        }

        try {
            const response = await axios.post('http://localhost:8000/api/auth.php', {
                pesdeau: pesdeau.trim(),
                password: password.trim(),
                gender: gender,
                action: isRegistering ? 'register' : 'login'
            });

            if (response.data.success) {
                onLogin({
                    pesdeau: pesdeau.trim(),
                    gender: response.data.gender || gender,
                    token: response.data.token
                });
            } else {
                setError(response.data.error || 'Authentication failed');
            }
        } catch (err) {
            console.error(err);
            setError('Server error. Please make sure the backend is running on port 8000');
        }
    };

    return (
        <div className={styles.loginContainer}>
            <div className={styles.loginCard}>
                <div className={styles.logoWrapper} onClick={handleReplayVoice}>
                    <div className={`${styles.logoAnimation} ${isPlaying ? styles.playing : ''}`}>
                        <div className={styles.soundWaves}>
                            <span></span><span></span><span></span><span></span><span></span>
                        </div>
                        <div className={styles.logoIcon}>
                            <i className="fas fa-microphone-alt" style={{ fontSize: '50px', color: '#00E5FF' }}></i>
                        </div>
                    </div>
                    <p className={styles.logoText}>SpeakEase AI</p>
                </div>

                <form onSubmit={handleSubmit} className={styles.loginForm}>
                    <div className={styles.formGroup}>
                        <label><i className="fas fa-user"></i> PESDEAU</label>
                        <input type="text" placeholder="Your pesdeau" value={pesdeau} onChange={(e) => setPesdeau(e.target.value)} required />
                    </div>

                    <div className={`${styles.formGroup} ${styles.passwordGroup}`}>
                        <label><i className="fas fa-lock"></i> PASWORD</label>
                        <div className={styles.passwordInputWrapper}>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className={styles.togglePassword}
                                onClick={() => setShowPassword(!showPassword)}
                                title={showPassword ? "Hide password" : "Show password"}
                            >
                                <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                            </button>
                        </div>
                    </div>

                    {isRegistering && (
                        <div className={styles.formGroup}>
                            <label><i className="fas fa-venus-mars"></i> GENDER</label>
                            <div className={styles.genderOptions}>
                                <label className={styles.genderOption}>
                                    <input type="radio" name="gender" value="Male" checked={gender === 'Male'} onChange={(e) => setGender(e.target.value)} />
                                    <span><i className="fas fa-mars"></i> MALE</span>
                                </label>
                                <label className={styles.genderOption}>
                                    <input type="radio" name="gender" value="Female" checked={gender === 'Female'} onChange={(e) => setGender(e.target.value)} />
                                    <span><i className="fas fa-venus"></i> FEMALE</span>
                                </label>
                                <label className={styles.genderOption}>
                                    <input type="radio" name="gender" value="Other" checked={gender === 'Other'} onChange={(e) => setGender(e.target.value)} />
                                    <span><i className="fas fa-genderless"></i> OTHER</span>
                                </label>
                            </div>
                        </div>
                    )}

                    {error && <div className={styles.errorMessage}>{error}</div>}

                    <button type="submit" className={styles.startBtn}>
                        <i className="fas fa-play"></i> {isRegistering ? 'Register' : 'Login'} <i className="fas fa-arrow-right"></i>
                    </button>

                    <div className={styles.toggleAuth}>
                        <span onClick={() => setIsRegistering(!isRegistering)}>
                            {isRegistering ? 'Already have an account? Login' : 'New user? Register'}
                        </span>
                    </div>
                </form>

                <div className={styles.featuresFooter}>
                    <div className={styles.featureItem}>
                        <i className="fas fa-comments"></i>
                        <span>Real Conversation</span>
                    </div>
                    <div className={styles.featureItem}>
                        <i className="fas fa-chart-line"></i>
                        <span>Instant Feedback</span>
                    </div>
                    <div className={styles.featureItem}>
                        <i className="fas fa-trophy"></i>
                        <span>Track Progress</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
