import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CreditCard {
  id: string;
  name: string;
  lastDigits: string;
  limit: number;
  closingDay: number;
  dueDay: number;
  color: string;
}

interface CardContextType {
  cards: CreditCard[];
  isLoading: boolean;
  addCard: (card: Omit<CreditCard, 'id'>) => Promise<void>;
  updateCard: (id: string, data: Partial<Omit<CreditCard, 'id'>>) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
}

const STORAGE_KEY = '@flow_cards';

const CardContext = createContext<CardContextType>({
  cards: [],
  isLoading: true,
  addCard: async () => {},
  updateCard: async () => {},
  deleteCard: async () => {},
});

export function CardProvider({ children }: { children: React.ReactNode }) {
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadCards();
  }, []);

  async function loadCards() {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) setCards(JSON.parse(data));
    } finally {
      setIsLoading(false);
    }
  }

  async function persist(updated: CreditCard[]) {
    setCards(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  async function addCard(card: Omit<CreditCard, 'id'>) {
    const newCard: CreditCard = { ...card, id: Date.now().toString() };
    await persist([...cards, newCard]);
  }

  async function updateCard(id: string, data: Partial<Omit<CreditCard, 'id'>>) {
    await persist(cards.map((c) => (c.id === id ? { ...c, ...data } : c)));
  }

  async function deleteCard(id: string) {
    await persist(cards.filter((c) => c.id !== id));
  }

  return (
    <CardContext.Provider value={{ cards, isLoading, addCard, updateCard, deleteCard }}>
      {children}
    </CardContext.Provider>
  );
}

export function useCards() {
  return useContext(CardContext);
}
