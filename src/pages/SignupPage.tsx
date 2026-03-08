import React, { useState } from 'react';
import { Button, Card, Input, Label } from '../components/UI';
import { User, Role } from '../types';

export function SignupPage({ onSignup, onGoToLogin }: { onSignup: (u: User) => void; onGoToLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('elderly');
  const [caregiverId, setCaregiverId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role, name, caregiver_id: caregiverId || null }),
    });
    if (res.ok) {
      onSignup(await res.json());
    } else {
      const data = await res.json();
      setError(data.error || 'Signup failed. Please try again.');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Card className="w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-8">Create Account</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label>Full Name</Label>
            <Input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="John Doe"
              required
            />
          </div>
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
          <div>
            <Label>I am a...</Label>
            <div className="grid grid-cols-2 gap-4">
              <Button 
                type="button"
                variant={role === 'elderly' ? 'primary' : 'secondary'} 
                onClick={() => setRole('elderly')}
                className="py-3"
              >
                Elderly User
              </Button>
              <Button 
                type="button"
                variant={role === 'caregiver' ? 'primary' : 'secondary'} 
                onClick={() => setRole('caregiver')}
                className="py-3"
              >
                Caregiver
              </Button>
            </div>
          </div>
          {role === 'elderly' && (
            <div>
              <Label>Caregiver ID (Optional)</Label>
              <Input 
                value={caregiverId} 
                onChange={e => setCaregiverId(e.target.value)} 
                placeholder="Enter ID if known"
              />
            </div>
          )}
          {error && <p className="text-red-600 font-bold text-center">{error}</p>}
          <Button type="submit" className="w-full">Sign Up</Button>
        </form>
        <div className="mt-8 text-center">
          <p className="text-gray-500 mb-4">Already have an account?</p>
          <Button variant="ghost" onClick={onGoToLogin} className="text-blue-600">Sign In</Button>
        </div>
      </Card>
    </div>
  );
}
