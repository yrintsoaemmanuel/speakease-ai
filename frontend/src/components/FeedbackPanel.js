import React from 'react';
import styles from './FeedbackPanel.module.css';

const FeedbackPanel = ({ feedback, grammarScore, suggestions }) => {
    if (!feedback) return null;

    return (
        <div className={styles.feedbackPanel}>
            <div className={styles.feedbackHeader}>
                <i className="fas fa-pen-fancy"></i>
                <h4>Instant Feedback</h4>
            </div>

            <div className={styles.feedbackMessage}>
                {feedback}
            </div>

            {grammarScore && (
                <div className={styles.scoreItem}>
                    <span><i className="fas fa-spell-check"></i> Grammar Score: {grammarScore.score}%</span>
                    <div className={styles.scoreBar}>
                        <div className={styles.scoreFill} style={{ width: `${grammarScore.score}%` }}></div>
                    </div>
                </div>
            )}

            {suggestions && suggestions.length > 0 && (
                <div className={styles.suggestions}>
                    <div className={styles.suggestionsTitle}>
                        <i className="fas fa-lightbulb"></i> Suggestions:
                    </div>
                    <ul>
                        {suggestions.map((s, i) => (
                            <li key={i}><i className="fas fa-chevron-right"></i> {s}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default FeedbackPanel;
