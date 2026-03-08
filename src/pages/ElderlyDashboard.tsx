import React, { useState, useEffect } from 'react';
import { User, Medicine, Appointment, MoodLog } from '../types';
import { Button, Card, Label } from '../components/UI';
import { Pill, Calendar, Smile, Mic, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function ElderlyDashboard({ user, onGoToSOS }: { user: User; onGoToSOS: () => void }) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [mood, setMood] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [medsRes, appsRes] = await Promise.all([
        fetch('/api/medicines'),
        fetch('/api/appointments')
      ]);
      
      const meds = medsRes.ok ? await medsRes.json() : [];
      const apps = appsRes.ok ? await appsRes.json() : [];
      
      setMedicines(Array.isArray(meds) ? meds : []);
      setAppointments(Array.isArray(apps) ? apps : []);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setMedicines([]);
      setAppointments([]);
    }
  };

  const handleTakeMedicine = async (id: number) => {
    await fetch(`/api/medicines/${id}/take`, { method: 'PATCH' });
    setMedicines(prev => prev.map(m => m.id === id ? { ...m, taken_today: true } : m));
  };

  const handleMood = async (m: 'happy' | 'sad' | 'neutral') => {
    await fetch('/api/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood: m }),
    });
    setMood(m);
    setTimeout(() => setMood(null), 3000);
  };

  const startVoiceCommand = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Voice commands are not supported in this browser.");
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = async (event: any) => {
      const text = event.results[0][0].transcript;
      const res = await fetch('/api/ai/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      handleAIAction(data);
    };
    recognition.start();
  };

  const handleAIAction = (data: any) => {
    if (data.action === 'CHECK_MEDICINES') {
      const remaining = medicines.filter(m => !m.taken_today);
      setAiResponse(remaining.length > 0 
        ? `You still need to take: ${remaining.map(m => m.name).join(', ')}`
        : "You have taken all your medicines for today!");
    } else if (data.action === 'SOS') {
      onGoToSOS();
    } else {
      setAiResponse("I've processed your request. " + (data.action || ""));
    }
    setTimeout(() => setAiResponse(null), 5000);
  };

  return (
    <div className="space-y-8 pb-32">
      {/* Voice Assistant Floating Button */}
      <div className="fixed bottom-32 right-6 z-50 flex flex-col items-center gap-2">
        <span className="bg-white px-3 py-1 rounded-full text-sm font-bold shadow-sm border border-gray-100 text-blue-600">Voice Help</span>
        <Button 
          onClick={startVoiceCommand}
          className={cn(
            "h-20 w-20 rounded-full shadow-2xl flex items-center justify-center p-0",
            isListening ? "bg-red-500 animate-pulse" : "bg-blue-600"
          )}
        >
          <Mic className="h-10 w-10 text-white" />
        </Button>
      </div>

      <AnimatePresence>
        {aiResponse && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-56 left-6 right-6 z-50 bg-blue-600 text-white p-6 rounded-3xl shadow-2xl text-xl font-bold"
          >
            {aiResponse}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Medication Section */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <Pill className="h-8 w-8 text-blue-600" />
          <h2 className="text-3xl font-bold">Medicines</h2>
        </div>
        <div className="grid gap-4">
          {medicines.length === 0 && (
            <Card className="text-center py-12 text-gray-500 text-xl">
              No medicines scheduled.
            </Card>
          )}
          {medicines.map(med => (
            <Card key={med.id} className={cn(
              "flex items-center justify-between transition-all",
              med.taken_today ? "bg-green-50 border-green-200" : "bg-white"
            )}>
              <div className="flex items-center gap-4">
                <div className={cn(
                  "p-4 rounded-2xl",
                  med.taken_today ? "bg-green-200 text-green-700" : "bg-blue-100 text-blue-600"
                )}>
                  <Clock className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold">{med.name}</h3>
                  <p className="text-lg text-gray-600">{med.dosage} • {med.time}</p>
                </div>
              </div>
              {med.taken_today ? (
                <CheckCircle2 className="h-10 w-10 text-green-600" />
              ) : (
                <Button onClick={() => handleTakeMedicine(med.id)} className="bg-green-600 hover:bg-green-700">
                  Take Now
                </Button>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* Appointments Section */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <Calendar className="h-8 w-8 text-purple-600" />
          <h2 className="text-3xl font-bold">Appointments</h2>
        </div>
        <div className="grid gap-4">
          {appointments.length === 0 && (
            <Card className="text-center py-12 text-gray-500 text-xl">
              No upcoming appointments.
            </Card>
          )}
          {appointments.map(app => (
            <Card key={app.id} className="flex items-center gap-4">
              <div className="bg-purple-100 text-purple-600 p-4 rounded-2xl">
                <Calendar className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-2xl font-bold">{app.title}</h3>
                <p className="text-lg text-gray-600">{app.date} at {app.time}</p>
                {app.location && <p className="text-md text-gray-500">{app.location}</p>}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Mood Tracker */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <Smile className="h-8 w-8 text-orange-500" />
          <h2 className="text-3xl font-bold">How are you feeling?</h2>
        </div>
        <Card className="grid grid-cols-3 gap-4 p-4">
          <button 
            onClick={() => handleMood('happy')}
            className={cn(
              "flex flex-col items-center gap-2 p-4 rounded-2xl transition-all",
              mood === 'happy' ? "bg-green-100 scale-105" : "hover:bg-gray-50"
            )}
          >
            <span className="text-5xl">😊</span>
            <span className="text-xl font-bold">Happy</span>
          </button>
          <button 
            onClick={() => handleMood('neutral')}
            className={cn(
              "flex flex-col items-center gap-2 p-4 rounded-2xl transition-all",
              mood === 'neutral' ? "bg-orange-100 scale-105" : "hover:bg-gray-50"
            )}
          >
            <span className="text-5xl">😐</span>
            <span className="text-xl font-bold">Neutral</span>
          </button>
          <button 
            onClick={() => handleMood('sad')}
            className={cn(
              "flex flex-col items-center gap-2 p-4 rounded-2xl transition-all",
              mood === 'sad' ? "bg-blue-100 scale-105" : "hover:bg-gray-50"
            )}
          >
            <span className="text-5xl">😔</span>
            <span className="text-xl font-bold">Sad</span>
          </button>
        </Card>
      </section>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
