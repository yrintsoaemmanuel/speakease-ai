import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import ChatInterface from './components/ChatInterface';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('speakease_user');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      setUserData(user);
      setIsLoggedIn(true);
    }
  }, []);

  const handleLogin = (userInfo) => {
    const user = {
      name: userInfo.pesdeau,
      gender: userInfo.gender,
      token: userInfo.token,
      joinDate: new Date().toISOString()
    };
    setUserData(user);
    setIsLoggedIn(true);
    localStorage.setItem('speakease_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    localStorage.removeItem('speakease_user');
    setIsLoggedIn(false);
    setUserData(null);
  };

  return (
    <div className="app">
      {!isLoggedIn ? (
        <Login onLogin={handleLogin} />
      ) : (
        <ChatInterface userData={userData} onLogout={handleLogout} />
      )}
    </div>
  );
}

export default App;   // ← UN SEUL EXPORT
