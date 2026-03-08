import React, { useState, useEffect } from 'react';
import { User, Role } from './types';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ElderlyDashboard } from './pages/ElderlyDashboard';
import { CaregiverDashboard } from './pages/CaregiverDashboard';
import { SOSPage } from './pages/SOSPage';
import { Loader2, LogOut, Heart } from 'lucide-react';
import { Button } from './components/UI';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<'login' | 'signup' | 'dashboard' | 'sos'>('login');

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          setUser(data);
          setPage('dashboard');
        }
        setLoading(false);
      });
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setPage('login');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-blue-100">
      {/* Header */}
      {user && (
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-xl">
              <Heart className="text-white h-6 w-6 fill-current" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">CareCompanion</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-gray-900 font-bold">Hello, {user.name}</span>
              <span className="text-xs text-gray-500 font-mono bg-gray-100 px-2 py-0.5 rounded">ID: {user.id}</span>
            </div>
            <Button variant="ghost" onClick={handleLogout} className="px-3 py-2 text-sm">
              <LogOut className="h-5 w-5 mr-2" />
              Logout
            </Button>
          </div>
        </header>
      )}

      <main className="max-w-4xl mx-auto p-4 pb-24">
        {page === 'login' && (
          <LoginPage 
            onLogin={(u) => { setUser(u); setPage('dashboard'); }} 
            onGoToSignup={() => setPage('signup')} 
          />
        )}
        {page === 'signup' && (
          <SignupPage 
            onSignup={(u) => { setUser(u); setPage('dashboard'); }} 
            onGoToLogin={() => setPage('login')} 
          />
        )}
        {page === 'dashboard' && user && (
          user.role === 'elderly' 
            ? <ElderlyDashboard user={user} onGoToSOS={() => setPage('sos')} />
            : <CaregiverDashboard user={user} />
        )}
        {page === 'sos' && user && (
          <SOSPage user={user} onBack={() => setPage('dashboard')} />
        )}
      </main>

      {/* Bottom Nav for Mobile (Elderly) */}
      {user && user.role === 'elderly' && page === 'dashboard' && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 flex justify-center">
          <Button 
            variant="danger" 
            className="w-full max-w-md h-20 text-2xl uppercase tracking-widest"
            onClick={() => setPage('sos')}
          >
            Emergency SOS
          </Button>
        </div>
      )}
    </div>
  );
}
