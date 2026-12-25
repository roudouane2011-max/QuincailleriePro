import React, { useState, useEffect } from 'react';
import { UserSession } from '../preload/electron-api';
import { LoginView } from './components/LoginView';
import { MainShell } from './components/MainShell';
import { ChangePasswordModal } from './components/ChangePasswordModal';

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mustChangePassword, setMustChangePassword] = useState(false);

  useEffect(() => {
    // Check saved theme
    const savedTheme = (localStorage.getItem('qp_theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Check existing active user session
    if (window.electronAPI) {
      window.electronAPI.getCurrentUser().then((user) => {
        if (user) {
          setCurrentUser(user);
          if (user.requiresPasswordChange) {
            setMustChangePassword(true);
          }
        }
      }).catch(console.error);
    }

    const handleTestLogin = (e: any) => {
      if (e.detail) {
        setCurrentUser(e.detail);
      }
    };

    const handleTestShowChangePassword = () => {
      setMustChangePassword(true);
    };

    const handleTestHideChangePassword = () => {
      setMustChangePassword(false);
    };

    const handleTestSetTheme = (e: any) => {
      const targetTheme = e.detail === 'light' ? 'light' : 'dark';
      setTheme(targetTheme);
      localStorage.setItem('qp_theme', targetTheme);
      document.documentElement.setAttribute('data-theme', targetTheme);
    };

    window.addEventListener('test:login-success', handleTestLogin);
    window.addEventListener('test:show-change-password', handleTestShowChangePassword);
    window.addEventListener('test:hide-change-password', handleTestHideChangePassword);
    window.addEventListener('test:set-theme', handleTestSetTheme);

    return () => {
      window.removeEventListener('test:login-success', handleTestLogin);
      window.removeEventListener('test:show-change-password', handleTestShowChangePassword);
      window.removeEventListener('test:hide-change-password', handleTestHideChangePassword);
      window.removeEventListener('test:set-theme', handleTestSetTheme);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('qp_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const handleLoginSuccess = (user: UserSession) => {
    setCurrentUser(user);
    if (user.requiresPasswordChange) {
      setMustChangePassword(true);
    }
  };

  const handleLogout = async () => {
    if (window.electronAPI) {
      await window.electronAPI.logout();
    }
    setCurrentUser(null);
    setMustChangePassword(false);
  };

  return (
    <>
      {!currentUser ? (
        <LoginView
          onLoginSuccess={handleLoginSuccess}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <>
          <MainShell
            user={currentUser}
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          {mustChangePassword && (
            <ChangePasswordModal
              user={currentUser}
              onSuccess={() => {
                setMustChangePassword(false);
                if (currentUser) {
                  currentUser.requiresPasswordChange = false;
                }
              }}
              onCancel={() => {
                setMustChangePassword(false);
                if (currentUser) {
                  currentUser.requiresPasswordChange = false;
                }
              }}
            />
          )}
        </>
      )}
    </>
  );
};

export default App;
