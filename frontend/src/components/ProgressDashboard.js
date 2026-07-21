import React from 'react';
import styles from './ProgressDashboard.module.css';

const ProgressDashboard = ({ progress, userData, sessions }) => {
    const fluency = progress.fluency || 0;
    const confidence = progress.confidence || 0;
    const total = progress.totalInteractions || 0;
    
    const getLevel = () => {
        const avg = (fluency + confidence) / 2;
        if (avg >= 80) return { name: "Advanced", icon: <i className="fas fa-crown"></i> };
        if (avg >= 60) return { name: "Upper Intermediate", icon: <i className="fas fa-star"></i> };
        if (avg >= 40) return { name: "Intermediate", icon: <i className="fas fa-chart-line"></i> };
        if (avg >= 20) return { name: "Elementary", icon: <i className="fas fa-seedling"></i> };
        return { name: "Beginner", icon: <i className="fas fa-egg"></i> };
    };
    
    const level = getLevel();
    
    return (
        <div className={styles.progressDashboard}>
            <h3><i className="fas fa-chart-simple"></i> Your Progress</h3>
            
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <i className="fas fa-comments"></i>
                    <div className={styles.statValue}>{total}</div>
                    <div className={styles.statLabel}>Conversations</div>
                </div>
                <div className={styles.statCard}>
                    <i className="fas fa-tachometer-alt"></i>
                    <div className={styles.statValue}>{fluency}%</div>
                    <div className={styles.statLabel}>Fluency</div>
                    <div className={styles.progressBar}>
                        <div className={styles.progressFill} style={{ width: `${fluency}%`, background: 'linear-gradient(90deg, #4ADE80, #86EFAC)' }}></div>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <i className="fas fa-arrow-up"></i>
                    <div className={styles.statValue}>{confidence}%</div>
                    <div className={styles.statLabel}>Confidence</div>
                    <div className={styles.progressBar}>
                        <div className={styles.progressFill} style={{ width: `${confidence}%`, background: 'linear-gradient(90deg, #00E5FF, #E040FB)' }}></div>
                    </div>
                </div>
            </div>
            
            <div className={styles.levelInfo}>
                <div className={styles.levelBadge}>
                    {level.icon} {level.name}
                </div>
                <div className={styles.levelMessage}>
                    {fluency < 30 ? "Keep practicing! You're making progress 💪" :
                     fluency < 60 ? "Great job! You're improving fast 🚀" :
                     "Excellent! You're becoming fluent! 🌟"}
                </div>
            </div>
            
            <div className={styles.sessionInfo}>
                <i className="fas fa-user"></i> {userData.name} &nbsp;|&nbsp;
                <i className="fas fa-calendar"></i> {userData.age} years
            </div>
        </div>
    );
};

export default ProgressDashboard;
