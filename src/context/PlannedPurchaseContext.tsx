import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTransactions } from './TransactionContext';

export interface PlannedPurchase {
  id: string;
  name: string;
  targetAmount: number;
  description: string;
  date: string;
  icon: string;
  iconBg: string;
}

export interface PlannedPurchaseDeposit {
  id: string;
  purchaseId: string;
  amount: number;
  date: string;
  note: string;
}

interface PlannedPurchaseContextType {
  purchases: PlannedPurchase[];
  deposits: PlannedPurchaseDeposit[];
  isLoading: boolean;
  addPurchase: (purchase: Omit<PlannedPurchase, 'id'>) => Promise<void>;
  updatePurchase: (id: string, data: Partial<Omit<PlannedPurchase, 'id'>>) => Promise<void>;
  deletePurchase: (id: string) => Promise<void>;
  addDeposit: (deposit: Omit<PlannedPurchaseDeposit, 'id'>, transactionName?: string) => Promise<void>;
  deleteDeposit: (id: string) => Promise<void>;
  getDepositedAmount: (purchaseId: string) => number;
  getRemainingAmount: (purchaseId: string) => number;
  isReady: (purchaseId: string) => boolean;
  getDepositsForPurchase: (purchaseId: string) => PlannedPurchaseDeposit[];
}

const PURCHASES_KEY = '@flow_planned_purchases';
const DEPOSITS_KEY = '@flow_planned_purchase_deposits';

const PlannedPurchaseContext = createContext<PlannedPurchaseContextType>({
  purchases: [],
  deposits: [],
  isLoading: true,
  addPurchase: async () => {},
  updatePurchase: async () => {},
  deletePurchase: async () => {},
  addDeposit: async () => {},
  deleteDeposit: async () => {},
  getDepositedAmount: () => 0,
  getRemainingAmount: () => 0,
  isReady: () => false,
  getDepositsForPurchase: () => [],
});

export function PlannedPurchaseProvider({ children }: { children: React.ReactNode }) {
  const [purchases, setPurchases] = useState<PlannedPurchase[]>([]);
  const [deposits, setDeposits] = useState<PlannedPurchaseDeposit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addTransaction } = useTransactions();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [purchaseData, depositData] = await Promise.all([
        AsyncStorage.getItem(PURCHASES_KEY),
        AsyncStorage.getItem(DEPOSITS_KEY),
      ]);
      if (purchaseData) setPurchases(JSON.parse(purchaseData));
      if (depositData) setDeposits(JSON.parse(depositData));
    } finally {
      setIsLoading(false);
    }
  }

  async function persistPurchases(updated: PlannedPurchase[]) {
    setPurchases(updated);
    await AsyncStorage.setItem(PURCHASES_KEY, JSON.stringify(updated));
  }

  async function persistDeposits(updated: PlannedPurchaseDeposit[]) {
    setDeposits(updated);
    await AsyncStorage.setItem(DEPOSITS_KEY, JSON.stringify(updated));
  }

  async function addPurchase(purchase: Omit<PlannedPurchase, 'id'>) {
    const newPurchase: PlannedPurchase = { ...purchase, id: Date.now().toString() };
    await persistPurchases([...purchases, newPurchase]);
  }

  async function updatePurchase(id: string, data: Partial<Omit<PlannedPurchase, 'id'>>) {
    await persistPurchases(purchases.map((p) => (p.id === id ? { ...p, ...data } : p)));
  }

  async function deletePurchase(id: string) {
    await persistPurchases(purchases.filter((p) => p.id !== id));
    await persistDeposits(deposits.filter((d) => d.purchaseId !== id));
  }

  async function addDeposit(deposit: Omit<PlannedPurchaseDeposit, 'id'>, transactionName?: string) {
    const newDeposit: PlannedPurchaseDeposit = { ...deposit, id: Date.now().toString() };
    await persistDeposits([...deposits, newDeposit]);

    const purchase = purchases.find((p) => p.id === deposit.purchaseId);
    if (purchase) {
      await addTransaction({
        name: transactionName || `Deposito - ${purchase.name}`,
        description: deposit.note || '',
        amount: -deposit.amount,
        date: deposit.date,
        icon: 'cart-outline',
        iconBg: '#e8f5e9',
        recurrence: 'none',
        confirmed: true,
        tagIds: [],
      });
    }
  }

  async function deleteDeposit(id: string) {
    await persistDeposits(deposits.filter((d) => d.id !== id));
  }

  const getDepositedAmount = useCallback(
    (purchaseId: string) =>
      deposits.filter((d) => d.purchaseId === purchaseId).reduce((sum, d) => sum + d.amount, 0),
    [deposits],
  );

  const getRemainingAmount = useCallback(
    (purchaseId: string) => {
      const purchase = purchases.find((p) => p.id === purchaseId);
      if (!purchase) return 0;
      return purchase.targetAmount - getDepositedAmount(purchaseId);
    },
    [purchases, getDepositedAmount],
  );

  const isReady = useCallback(
    (purchaseId: string) => getRemainingAmount(purchaseId) <= 0,
    [getRemainingAmount],
  );

  const getDepositsForPurchase = useCallback(
    (purchaseId: string) => deposits.filter((d) => d.purchaseId === purchaseId),
    [deposits],
  );

  return (
    <PlannedPurchaseContext.Provider
      value={{
        purchases,
        deposits,
        isLoading,
        addPurchase,
        updatePurchase,
        deletePurchase,
        addDeposit,
        deleteDeposit,
        getDepositedAmount,
        getRemainingAmount,
        isReady,
        getDepositsForPurchase,
      }}
    >
      {children}
    </PlannedPurchaseContext.Provider>
  );
}

export function usePlannedPurchases() {
  return useContext(PlannedPurchaseContext);
}
