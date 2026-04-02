import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTransactions } from './TransactionContext';

export interface Planner {
  id: string;
  name: string;
  icon: string;
  iconBg: string;
  showOnHome: boolean;
  deadline?: string;
}

export interface PlannerItem {
  id: string;
  plannerId: string;
  name: string;
  estimatedAmount: number;
  actualAmount?: number;
  isPaid: boolean;
  createdTransaction: boolean;
  note?: string;
}

interface PlannerContextType {
  planners: Planner[];
  items: PlannerItem[];
  isLoading: boolean;
  addPlanner: (planner: Omit<Planner, 'id'>) => Promise<void>;
  updatePlanner: (id: string, data: Partial<Omit<Planner, 'id'>>) => Promise<void>;
  deletePlanner: (id: string) => Promise<void>;
  addItem: (item: Omit<PlannerItem, 'id' | 'isPaid' | 'createdTransaction'>) => Promise<void>;
  updateItem: (id: string, data: Partial<Omit<PlannerItem, 'id'>>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  markAsPaid: (itemId: string, actualAmount: number, createTransaction: boolean, transactionName: string) => Promise<void>;
  getEstimatedTotal: (plannerId: string) => number;
  getActualTotal: (plannerId: string) => number;
  getPaidCount: (plannerId: string) => number;
  getItemCount: (plannerId: string) => number;
  getItemsForPlanner: (plannerId: string) => PlannerItem[];
  getHomePlannerCount: () => number;
}

const PLANNERS_KEY = '@flow_planners';
const ITEMS_KEY = '@flow_planner_items';

const PlannerContext = createContext<PlannerContextType>({
  planners: [],
  items: [],
  isLoading: true,
  addPlanner: async () => {},
  updatePlanner: async () => {},
  deletePlanner: async () => {},
  addItem: async () => {},
  updateItem: async () => {},
  deleteItem: async () => {},
  markAsPaid: async () => {},
  getEstimatedTotal: () => 0,
  getActualTotal: () => 0,
  getPaidCount: () => 0,
  getItemCount: () => 0,
  getItemsForPlanner: () => [],
  getHomePlannerCount: () => 0,
});

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const [planners, setPlanners] = useState<Planner[]>([]);
  const [items, setItems] = useState<PlannerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addTransaction } = useTransactions();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [plannerData, itemData] = await Promise.all([
        AsyncStorage.getItem(PLANNERS_KEY),
        AsyncStorage.getItem(ITEMS_KEY),
      ]);
      if (plannerData) {
        const parsed: Planner[] = JSON.parse(plannerData);
        const needsMigration = parsed.some((p) => p.showOnHome === undefined);
        const migrated = parsed.map((p) => ({
          ...p,
          showOnHome: p.showOnHome ?? false,
        }));
        setPlanners(migrated);
        if (needsMigration) {
          await AsyncStorage.setItem(PLANNERS_KEY, JSON.stringify(migrated));
        }
      }
      if (itemData) setItems(JSON.parse(itemData));
    } finally {
      setIsLoading(false);
    }
  }

  async function persistPlanners(updated: Planner[]) {
    setPlanners(updated);
    await AsyncStorage.setItem(PLANNERS_KEY, JSON.stringify(updated));
  }

  async function persistItems(updated: PlannerItem[]) {
    setItems(updated);
    await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(updated));
  }

  async function addPlanner(planner: Omit<Planner, 'id'>) {
    const newPlanner: Planner = { ...planner, id: Date.now().toString() };
    await persistPlanners([...planners, newPlanner]);
  }

  async function updatePlanner(id: string, data: Partial<Omit<Planner, 'id'>>) {
    await persistPlanners(planners.map((p) => (p.id === id ? { ...p, ...data } : p)));
  }

  async function deletePlanner(id: string) {
    await persistPlanners(planners.filter((p) => p.id !== id));
    await persistItems(items.filter((i) => i.plannerId !== id));
  }

  async function addItem(item: Omit<PlannerItem, 'id' | 'isPaid' | 'createdTransaction'>) {
    const newItem: PlannerItem = { ...item, id: Date.now().toString(), isPaid: false, createdTransaction: false };
    await persistItems([...items, newItem]);
  }

  async function updateItem(id: string, data: Partial<Omit<PlannerItem, 'id'>>) {
    await persistItems(items.map((i) => (i.id === id ? { ...i, ...data } : i)));
  }

  async function deleteItem(id: string) {
    await persistItems(items.filter((i) => i.id !== id));
  }

  async function markAsPaid(itemId: string, actualAmount: number, createTx: boolean, transactionName: string) {
    await persistItems(
      items.map((i) =>
        i.id === itemId
          ? { ...i, isPaid: true, actualAmount, createdTransaction: createTx }
          : i
      ),
    );

    if (createTx) {
      const todayDate = new Date();
      const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
      await addTransaction({
        name: transactionName,
        description: '',
        amount: -actualAmount,
        date: dateStr,
        icon: 'clipboard-outline',
        iconBg: '#e8eaf6',
        recurrence: 'none',
        confirmed: true,
        tagIds: [],
      });
    }
  }

  const getEstimatedTotal = useCallback(
    (plannerId: string) =>
      items.filter((i) => i.plannerId === plannerId).reduce((sum, i) => sum + i.estimatedAmount, 0),
    [items],
  );

  const getActualTotal = useCallback(
    (plannerId: string) =>
      items.filter((i) => i.plannerId === plannerId && i.isPaid).reduce((sum, i) => sum + (i.actualAmount ?? 0), 0),
    [items],
  );

  const getPaidCount = useCallback(
    (plannerId: string) =>
      items.filter((i) => i.plannerId === plannerId && i.isPaid).length,
    [items],
  );

  const getItemCount = useCallback(
    (plannerId: string) =>
      items.filter((i) => i.plannerId === plannerId).length,
    [items],
  );

  const getItemsForPlanner = useCallback(
    (plannerId: string) => items.filter((i) => i.plannerId === plannerId),
    [items],
  );

  const getHomePlannerCount = useCallback(
    () => planners.filter((p) => p.showOnHome).length,
    [planners],
  );

  return (
    <PlannerContext.Provider
      value={{
        planners,
        items,
        isLoading,
        addPlanner,
        updatePlanner,
        deletePlanner,
        addItem,
        updateItem,
        deleteItem,
        markAsPaid,
        getEstimatedTotal,
        getActualTotal,
        getPaidCount,
        getItemCount,
        getItemsForPlanner,
        getHomePlannerCount,
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner() {
  return useContext(PlannerContext);
}
