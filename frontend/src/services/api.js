import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

export const sendChatMessage = async (message, theme, mode, user, history) => {
    const response = await axios.post(`${API_BASE}/chat.php`, {
        message, theme, mode, user, history
    });
    return response.data;
};

export const getHistory = async (user) => {
    const response = await axios.get(`${API_BASE}/get_history.php?user=${user}`);
    return response.data;
};

export const saveProgress = async (user, progress, sessionData) => {
    const response = await axios.post(`${API_BASE}/save_progress.php`, {
        user, progress, sessionData
    });
    return response.data;
};

export const getFeedback = async (message, user) => {
    const response = await axios.post(`${API_BASE}/feedback.php`, { message, user });
    return response.data;
};

export default axios;
