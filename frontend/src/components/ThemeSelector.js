import React, { useState } from 'react';
import styles from './ThemeSelector.module.css';

const ThemeSelector = ({ selectedTheme, onSelectTheme }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showAll, setShowAll] = useState(false);
    
    const themes = [
        { category: "PROFESSIONAL", items: ["Job Interview", "Business Meeting", "Presentation", "Negotiation", "Networking", "Email Writing", "Conference Call"] },
        { category: "TRAVEL", items: ["Airport", "Hotel Check-in", "Restaurant", "Sightseeing", "Shopping", "Emergency Situations", "Public Transport", "Renting a Car"] },
        { category: "DAILY LIFE", items: ["Grocery Store", "Doctor's Appointment", "Bank", "Post Office", "Hairdresser", "Pharmacy", "Gym"] },
        { category: "SOCIAL", items: ["Small Talk", "Party Conversation", "Dating", "Family Gathering", "Friends Meetup", "Phone Call"] },
        { category: "WORK", items: ["Team Meeting", "Project Discussion", "Client Call", "Performance Review", "Job Offer", "Resume Review", "Remote Work"] },
        { category: "EDUCATION", items: ["Class Discussion", "Study Group", "Exam Preparation", "University Application", "Scholarship Interview", "Research Presentation"] },
        { category: "TECHNOLOGY", items: ["Coding Discussion", "Tech Support", "Product Review", "Startup Pitch", "Software Demo", "IT Problem Solving"] },
        { category: "HEALTH", items: ["Fitness Talk", "Mental Health", "Nutrition Advice", "Meditation", "Yoga Class", "Therapy Session"] },
        { category: "ENTERTAINMENT", items: ["Movie Discussion", "Book Club", "Concert", "Gaming", "Art Exhibition", "Theater"] },
        { category: "FOOD", items: ["Cooking Class", "Wine Tasting", "Food Review", "Recipe Sharing", "Diet Planning"] },
        { category: "SPORTS", items: ["Football", "Basketball", "Tennis", "Swimming", "Running", "Workout"] },
        { category: "PETS", items: ["Dog Training", "Cat Care", "Vet Visit", "Pet Adoption"] },
        { category: "CARS", items: ["Car Buying", "Maintenance", "Driving Test", "Road Trip", "Motorcycle Talk"] },
        { category: "REAL ESTATE", items: ["Home Decoration", "Gardening", "DIY Projects", "Moving House", "Real Estate"] }
    ];
    
    const allThemes = themes.flatMap(cat => cat.items);
    
    const filterItems = (items) => {
        if (!searchTerm) return items;
        return items.filter(item => item.toLowerCase().includes(searchTerm.toLowerCase()));
    };
    
    return (
        <div className={styles.themeSelector}>
            <h3><i className="fas fa-comments"></i> Conversation Topics</h3>
            
            <div className={styles.searchBar}>
                <i className="fas fa-search"></i>
                <input
                    type="text"
                    placeholder="Search topics..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className={styles.themesList}>
                {!showAll ? (
                    themes.map((cat, idx) => {
                        const filtered = filterItems(cat.items);
                        if (filtered.length === 0) return null;
                        return (
                            <div key={idx} className={styles.themeCategory}>
                                <div className={styles.categoryTitle}>{cat.category}</div>
                                <div className={styles.categoryItems}>
                                    {filtered.map((theme, tIdx) => (
                                        <button
                                            key={tIdx}
                                            className={`${styles.themeBtn} ${selectedTheme === theme ? styles.active : ''}`}
                                            onClick={() => onSelectTheme(theme)}
                                        >
                                            {theme}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className={styles.allThemes}>
                        {filterItems(allThemes).map((theme, idx) => (
                            <button
                                key={idx}
                                className={`${styles.themeBtn} ${selectedTheme === theme ? styles.active : ''}`}
                                onClick={() => onSelectTheme(theme)}
                            >
                                {theme}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            
            <button className={styles.showAllBtn} onClick={() => setShowAll(!showAll)}>
                {showAll ? <i className="fas fa-folder-open"></i> : <i className="fas fa-list"></i>}
                {showAll ? " Show Categories" : " Show All Topics"}
            </button>
        </div>
    );
};

export default ThemeSelector;
