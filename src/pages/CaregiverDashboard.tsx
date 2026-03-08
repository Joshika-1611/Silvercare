import React, { useState, useEffect } from 'react';
import { User, Medicine, Appointment, MoodLog, SOSAlert } from '../types';
import { Button, Card, Label, Input } from '../components/UI';
import { Users, Pill, Calendar, AlertCircle, TrendingUp, Plus, CheckCircle2, XCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function CaregiverDashboard({ user }: { user: User }) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [sosAlerts, setSosAlerts] = useState<SOSAlert[]>([]);
  const [showAddModal, setShowAddModal] = useState<'medicine' | 'appointment' | null>(null);

  // Form states
  const [newMed, setNewMed] = useState({ name: '', dosage: '', time: '', frequency: 'Daily', target_user_id: '' });
  const [newApp, setNewApp] = useState({ title: '', date: '', time: '', location: '', target_user_id: '' });

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll for SOS alerts
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [medsRes, appsRes, moodsRes, sosRes] = await Promise.all([
        fetch('/api/medicines'),
        fetch('/api/appointments'),
        fetch('/api/mood'),
        fetch('/api/sos')
      ]);
      
      const meds = medsRes.ok ? await medsRes.json() : [];
      const apps = appsRes.ok ? await appsRes.json() : [];
      const moods = moodsRes.ok ? await moodsRes.json() : [];
      const sos = sosRes.ok ? await sosRes.json() : [];
      
      setMedicines(Array.isArray(meds) ? meds : []);
      setAppointments(Array.isArray(apps) ? apps : []);
      setMoodLogs(Array.isArray(moods) ? moods : []);
      setSosAlerts(Array.isArray(sos) ? sos : []);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setMedicines([]);
      setAppointments([]);
      setMoodLogs([]);
      setSosAlerts([]);
    }
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/medicines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMed),
    });
    setShowAddModal(null);
    fetchData();
  };

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApp),
    });
    setShowAddModal(null);
    fetchData();
  };

  const handleDeleteMedicine = async (id: number) => {
    if (!confirm("Are you sure you want to delete this medicine?")) return;
    await fetch(`/api/medicines/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const handleDeleteAppointment = async (id: number) => {
    if (!confirm("Are you sure you want to delete this appointment?")) return;
    await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const moodData = moodLogs.slice(0, 7).reverse().map(log => ({
    time: new Date(log.timestamp).toLocaleDateString(),
    mood: log.mood === 'happy' ? 3 : log.mood === 'neutral' ? 2 : 1
  }));

  return (
    <div className="space-y-8">
      {/* SOS Alerts Section */}
      {sosAlerts.length > 0 && (
        <section className="animate-bounce">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
            <h2 className="text-3xl font-bold text-red-600">Active SOS Alerts!</h2>
          </div>
          <div className="grid gap-4">
            {sosAlerts.map(alert => (
              <Card key={alert.id} className="bg-red-50 border-red-200 border-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-red-700">{alert.user_name} is in trouble!</h3>
                    <p className="text-lg text-red-600">Location: {alert.location}</p>
                    <p className="text-md text-red-500">Phone: {alert.user_phone}</p>
                  </div>
                  <Button variant="danger" className="animate-none">Call Now</Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Button onClick={() => setShowAddModal('medicine')} className="py-6 flex gap-2">
          <Plus /> Add Medicine
        </Button>
        <Button onClick={() => setShowAddModal('appointment')} className="py-6 flex gap-2 bg-purple-600 hover:bg-purple-700">
          <Plus /> Add Appointment
        </Button>
      </div>

      {medicines.length === 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <h3 className="text-xl font-bold text-blue-800 mb-2">Getting Started</h3>
          <p className="text-blue-700 mb-4">
            To monitor an elderly family member, they need to link to your account. 
            Give them your <strong>User ID: {user.id}</strong> (found in the top right).
          </p>
          <ul className="list-disc list-inside text-blue-600 space-y-1">
            <li>They should enter this ID when they sign up.</li>
            <li>Once linked, their health data will appear here automatically.</li>
            <li>You can then add medicines and appointments for them using the buttons above.</li>
          </ul>
        </Card>
      )}

      {/* Adherence Overview */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <TrendingUp className="h-8 w-8 text-blue-600" />
          <h2 className="text-3xl font-bold">Health Adherence</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <h3 className="text-xl font-bold mb-4">Medication Status</h3>
            <div className="space-y-3">
              {medicines.length === 0 && (
                <p className="text-gray-500 text-center py-4">No patients linked or no medicines added.</p>
              )}
              {medicines.map(med => (
                <div key={med.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl group">
                  <div className="flex-1">
                    <p className="font-bold">{med.user_name}</p>
                    <p className="text-sm text-gray-600">{med.name} - {med.time}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {med.taken_today ? (
                      <CheckCircle2 className="text-green-600 h-5 w-5" />
                    ) : (
                      <XCircle className="text-red-400 h-5 w-5" />
                    )}
                    <button 
                      onClick={() => handleDeleteMedicine(med.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                    >
                      <XCircle className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="text-xl font-bold mb-4">Mood Trends</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={moodData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" hide />
                  <YAxis domain={[1, 3]} ticks={[1, 2, 3]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="mood" stroke="#3b82f6" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </section>

      {/* Add Medicine Modal */}
      {showAddModal === 'medicine' && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <h2 className="text-2xl font-bold mb-6">Add New Medication</h2>
            <form onSubmit={handleAddMedicine} className="space-y-4">
              <div>
                <Label>Patient User ID</Label>
                <Input value={newMed.target_user_id} onChange={e => setNewMed({...newMed, target_user_id: e.target.value})} placeholder="User ID" required />
              </div>
              <div>
                <Label>Medicine Name</Label>
                <Input value={newMed.name} onChange={e => setNewMed({...newMed, name: e.target.value})} placeholder="e.g. Aspirin" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Dosage</Label>
                  <Input value={newMed.dosage} onChange={e => setNewMed({...newMed, dosage: e.target.value})} placeholder="e.g. 1 pill" required />
                </div>
                <div>
                  <Label>Time</Label>
                  <Input type="time" value={newMed.time} onChange={e => setNewMed({...newMed, time: e.target.value})} required />
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <Button type="button" variant="secondary" onClick={() => setShowAddModal(null)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1">Add</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Add Appointment Modal */}
      {showAddModal === 'appointment' && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <h2 className="text-2xl font-bold mb-6">Schedule Appointment</h2>
            <form onSubmit={handleAddAppointment} className="space-y-4">
              <div>
                <Label>Patient User ID</Label>
                <Input value={newApp.target_user_id} onChange={e => setNewApp({...newApp, target_user_id: e.target.value})} placeholder="User ID" required />
              </div>
              <div>
                <Label>Title</Label>
                <Input value={newApp.title} onChange={e => setNewApp({...newApp, title: e.target.value})} placeholder="e.g. Dentist" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Date</Label>
                  <Input type="date" value={newApp.date} onChange={e => setNewApp({...newApp, date: e.target.value})} required />
                </div>
                <div>
                  <Label>Time</Label>
                  <Input type="time" value={newApp.time} onChange={e => setNewApp({...newApp, time: e.target.value})} required />
                </div>
              </div>
              <div>
                <Label>Location</Label>
                <Input value={newApp.location} onChange={e => setNewApp({...newApp, location: e.target.value})} placeholder="Clinic Address" />
              </div>
              <div className="flex gap-4 pt-4">
                <Button type="button" variant="secondary" onClick={() => setShowAddModal(null)} className="flex-1">Cancel</Button>
                <Button type="submit" className="flex-1">Schedule</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
