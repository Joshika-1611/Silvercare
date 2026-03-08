import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { Button, Card } from '../components/UI';
import { AlertTriangle, Phone, MapPin, ArrowLeft, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export function SOSPage({ user, onBack }: { user: User; onBack: () => void }) {
  const [status, setStatus] = useState<'sending' | 'sent' | 'error'>('sending');
  const [location, setLocation] = useState<string | null>(null);

  useEffect(() => {
    sendSOS();
  }, []);

  const sendSOS = async () => {
    let locStr = "Unknown Location";
    if (navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        locStr = `${pos.coords.latitude}, ${pos.coords.longitude}`;
        setLocation(locStr);
      } catch (e) {
        console.error("Geolocation failed", e);
      }
    }

    try {
      const res = await fetch('/api/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: locStr }),
      });
      if (res.ok) {
        setStatus('sent');
      } else {
        setStatus('error');
      }
    } catch (e) {
      setStatus('error');
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center space-y-8 text-center">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={cn(
          "w-48 h-48 rounded-full flex items-center justify-center shadow-2xl",
          status === 'sent' ? "bg-red-600 animate-pulse" : "bg-gray-200"
        )}
      >
        <AlertTriangle className="h-24 w-24 text-white" />
      </motion.div>

      <div className="space-y-4">
        {status === 'sending' && (
          <>
            <h2 className="text-4xl font-bold text-red-600">Sending SOS...</h2>
            <p className="text-xl text-gray-600">Contacting your caregiver and emergency services.</p>
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-red-600" />
          </>
        )}
        {status === 'sent' && (
          <>
            <h2 className="text-4xl font-bold text-red-600">SOS ALERT SENT!</h2>
            <p className="text-2xl font-bold text-gray-800">Help is on the way.</p>
            <p className="text-lg text-gray-600">Your caregiver has been notified of your location.</p>
            {location && (
              <div className="flex items-center justify-center gap-2 text-blue-600 font-bold text-xl">
                <MapPin /> {location}
              </div>
            )}
          </>
        )}
        {status === 'error' && (
          <>
            <h2 className="text-4xl font-bold text-red-600">Failed to send SOS</h2>
            <p className="text-xl text-gray-600">Please try calling your caregiver directly.</p>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 w-full max-w-md">
        <Button variant="danger" className="py-8 text-2xl flex gap-3">
          <Phone className="h-8 w-8" /> Call Caregiver
        </Button>
        <Button variant="secondary" onClick={onBack} className="py-6 text-xl flex gap-3">
          <ArrowLeft className="h-6 w-6" /> Back to Home
        </Button>
      </div>

      <Card className="bg-yellow-50 border-yellow-200 p-6">
        <p className="text-lg font-bold text-yellow-800">
          Tip: Stay where you are so help can find you easily.
        </p>
      </Card>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
