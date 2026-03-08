export type Role = 'elderly' | 'caregiver';

export interface User {
  id: number;
  email: string;
  role: Role;
  name: string;
  phone?: string;
  caregiver_id?: number;
}

export interface Medicine {
  id: number;
  user_id: number;
  name: string;
  dosage: string;
  time: string;
  frequency: string;
  taken_today: boolean;
  user_name?: string;
}

export interface Appointment {
  id: number;
  user_id: number;
  title: string;
  date: string;
  time: string;
  location?: string;
  user_name?: string;
}

export interface MoodLog {
  id: number;
  user_id: number;
  mood: 'happy' | 'sad' | 'neutral';
  timestamp: string;
  user_name?: string;
}

export interface SOSAlert {
  id: number;
  user_id: number;
  location: string;
  timestamp: string;
  resolved: boolean;
  user_name?: string;
  user_phone?: string;
}
