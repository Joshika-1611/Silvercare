import React, { useState } from 'react';
import { Button, Card, Input, Label } from '../components/UI';
import { User } from '../types';

export function LoginPage({ onLogin, onGoToSignup }: { onLogin: (u: User) => void; onGoToSignup: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      onLogin(await res.json());
    } else {
      setError('Invalid email or password');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Card className="w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-8">Welcome Back</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label>Email Address</Label>
            <Input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              placeholder="name@example.com"
              required
            />
          </div>
          <div>
            <Label>Password</Label>
            <Input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="••••••••"
              required
            />
          </div>
          {error && <p className="text-red-600 font-bold text-center">{error}</p>}
          <Button type="submit" className="w-full">Sign In</Button>
        </form>
        <div className="mt-8 text-center">
          <p className="text-gray-500 mb-4">Don't have an account?</p>
          <Button variant="ghost" onClick={onGoToSignup} className="text-blue-600">Create Account</Button>
        </div>
      </Card>
    </div>
  );
}
