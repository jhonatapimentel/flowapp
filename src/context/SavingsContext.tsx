import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SavingsGoal {
  id: string;
  name: string;
  icon: string;        // emoji
  targetAmount: number;
  currentAmount: number;
}

interface SavingsContextType {
  goals: SavingsGoal[];
  isLoading: boolean;
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => Promise<void>;
  updateGoal: (id: string, updates: Partial<Omit<SavingsGoal, 'id'>>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
}

const STORAGE_KEY = '@flow_savings_goals';

const SavingsContext = createContext<SavingsContextType>({
  goals: [],
  isLoading: true,
  addGoal: async () => {},
  updateGoal: async () => {},
  deleteGoal: async () => {},
});

export function SavingsProvider({ children }: { children: React.ReactNode }) {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, []);

  async function loadGoals() {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) setGoals(JSON.parse(data));
    } finally {
      setIsLoading(false);
    }
  }

  async function persist(updated: SavingsGoal[]) {
    setGoals(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  async function addGoal(goal: Omit<SavingsGoal, 'id'>) {
    const newGoal: SavingsGoal = { ...goal, id: Date.now().toString() };
    await persist([...goals, newGoal]);
  }

  async function updateGoal(id: string, updates: Partial<Omit<SavingsGoal, 'id'>>) {
    const updated = goals.map((g) => (g.id === id ? { ...g, ...updates } : g));
    await persist(updated);
  }

  async function deleteGoal(id: string) {
    await persist(goals.filter((g) => g.id !== id));
  }

  return (
    <SavingsContext.Provider value={{ goals, isLoading, addGoal, updateGoal, deleteGoal }}>
      {children}
    </SavingsContext.Provider>
  );
}

export function useSavings() {
  return useContext(SavingsContext);
}
