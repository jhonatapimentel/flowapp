import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Transaction {
  id: string;
  name: string;
  description: string;
  amount: number;
  date: string;   // "YYYY-MM-DD"
  icon: string;
  iconBg: string;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  confirmed: boolean;
  cardId?: string;
  parentId?: string;     // Links materialized instance to its recurring source
  skipped?: boolean;     // Skip marker for deleted single occurrences
  isVirtual?: boolean;   // Runtime-only: marks projected instances
  sourceId?: string;     // Runtime-only: source transaction ID for virtual instances
  installmentTotal?: number;       // Total number of installments (e.g. 20)
  installmentCurrent?: number;     // Current installment number (e.g. 1)
  installmentAmountType?: 'total' | 'perInstallment';  // How the user entered the amount
  tagIds?: string[];
}

interface TransactionContextType {
  transactions: Transaction[];
  isLoading: boolean;
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  updateTransaction: (id: string, data: Partial<Omit<Transaction, 'id'>>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  toggleConfirmed: (id: string) => Promise<void>;
  materializeRecurring: (virtualTx: Transaction) => Promise<void>;
  deleteOnlyThis: (virtualTx: Transaction) => Promise<void>;
  updateOnlyThis: (virtualTx: Transaction, data: Partial<Omit<Transaction, 'id'>>) => Promise<void>;
  deleteThisAndFuture: (tx: Transaction) => Promise<void>;
  updateThisAndFuture: (tx: Transaction, data: Partial<Omit<Transaction, 'id'>>) => Promise<void>;
  getTransactionsForDate: (year: number, month: number, day: number) => Transaction[];
  getTransactionsForMonth: (year: number, month: number) => Transaction[];
  getTransactionsForYear: (year: number) => Transaction[];
}

const STORAGE_KEY = '@flow_transactions';

const TransactionContext = createContext<TransactionContextType>({
  transactions: [],
  isLoading: true,
  addTransaction: async () => {},
  updateTransaction: async () => {},
  deleteTransaction: async () => {},
  toggleConfirmed: async () => {},
  materializeRecurring: async () => {},
  deleteOnlyThis: async () => {},
  updateOnlyThis: async () => {},
  deleteThisAndFuture: async () => {},
  updateThisAndFuture: async () => {},
  getTransactionsForDate: () => [],
  getTransactionsForMonth: () => [],
  getTransactionsForYear: () => [],
});

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, []);

  async function loadTransactions() {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        const migrated = parsed.map((tx: any) => ({
          ...tx,
          confirmed: tx.confirmed ?? true,
        }));
        setTransactions(migrated);
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function persist(updated: Transaction[]) {
    setTransactions(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  async function addTransaction(tx: Omit<Transaction, 'id'>) {
    const newTx: Transaction = { ...tx, id: Date.now().toString() };
    await persist([newTx, ...transactions]);
  }

  async function updateTransaction(id: string, data: Partial<Omit<Transaction, 'id'>>) {
    await persist(transactions.map((tx) =>
      tx.id === id ? { ...tx, ...data } : tx
    ));
  }

  async function deleteTransaction(id: string) {
    await persist(transactions.filter((tx) => tx.id !== id));
  }

  async function toggleConfirmed(id: string) {
    await persist(transactions.map((tx) =>
      tx.id === id ? { ...tx, confirmed: !tx.confirmed } : tx
    ));
  }

  async function materializeRecurring(virtualTx: Transaction) {
    if (!virtualTx.isVirtual || !virtualTx.sourceId) return;
    const { isVirtual: _v, sourceId, id: _id, ...rest } = virtualTx;
    const newTx: Transaction = {
      ...rest,
      id: Date.now().toString(),
      recurrence: 'none',
      confirmed: true,
      parentId: sourceId,
    };
    await persist([newTx, ...transactions]);
  }

  async function deleteOnlyThis(virtualTx: Transaction) {
    if (!virtualTx.isVirtual || !virtualTx.sourceId) return;
    const marker: Transaction = {
      id: Date.now().toString(),
      name: '', description: '', amount: 0,
      date: virtualTx.date,
      icon: virtualTx.icon, iconBg: virtualTx.iconBg,
      recurrence: 'none', confirmed: true,
      parentId: virtualTx.sourceId,
      skipped: true,
    };
    await persist([marker, ...transactions]);
  }

  async function updateOnlyThis(virtualTx: Transaction, data: Partial<Omit<Transaction, 'id'>>) {
    if (!virtualTx.isVirtual || !virtualTx.sourceId) return;
    const { isVirtual: _v, sourceId, id: _id, ...rest } = virtualTx;
    const newTx: Transaction = {
      ...rest, ...data,
      id: Date.now().toString(),
      recurrence: 'none', confirmed: false,
      parentId: sourceId,
    };
    await persist([newTx, ...transactions]);
  }

  async function deleteThisAndFuture(tx: Transaction) {
    const sourceId = tx.isVirtual && tx.sourceId ? tx.sourceId : tx.id;
    if (!tx.isVirtual) {
      await persist(transactions.filter((t) => t.id !== sourceId));
      return;
    }
    await persist(transactions.map((t) =>
      t.id === sourceId ? { ...t, recurrence: 'none' as const } : t
    ));
  }

  async function updateThisAndFuture(tx: Transaction, data: Partial<Omit<Transaction, 'id'>>) {
    const sourceId = tx.isVirtual && tx.sourceId ? tx.sourceId : tx.id;
    await persist(transactions.map((t) =>
      t.id === sourceId ? { ...t, ...data } : t
    ));
  }

  // Helper: get all transactions for a month including recurring projections
  const getExpandedTransactionsForMonth = useCallback(
    (year: number, month: number): Transaction[] => {
      const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
      const daysInMonth = new Date(year, month + 1, 0).getDate();

      // All entries in this month (including skip markers for materializedSourceIds)
      const allInMonth = transactions.filter((tx) => tx.date.startsWith(prefix));

      // Build set of source IDs that already have materialized copies (or skips) in this month
      const materializedSourceIds = new Set(
        allInMonth.filter((tx) => tx.parentId).map((tx) => tx.parentId!)
      );

      // Visible direct matches (excluding skip markers)
      const direct = allInMonth.filter((tx) => !tx.skipped);

      // Source transactions that are directly in this month don't need projection
      const directIds = new Set(direct.map((tx) => tx.id));

      // Generate projections for recurring transactions
      const projections: Transaction[] = [];

      for (const tx of transactions) {
        if (tx.recurrence === 'none') continue;
        if (directIds.has(tx.id)) continue;
        if (materializedSourceIds.has(tx.id)) continue;

        const parts = tx.date.split('-');
        const txY = parseInt(parts[0]);
        const txM = parseInt(parts[1]) - 1; // 0-based
        const txD = parseInt(parts[2]);

        // Must be from before the target month
        if (txY > year || (txY === year && txM >= month)) continue;

        const baseInstallment = tx.installmentCurrent || 1;
        const hasInstallments = !!tx.installmentTotal;

        switch (tx.recurrence) {
          case 'monthly': {
            const monthsDiff = (year - txY) * 12 + (month - txM);
            const instCurrent = baseInstallment + monthsDiff;
            if (hasInstallments && instCurrent > tx.installmentTotal!) break;
            const day = Math.min(txD, daysInMonth);
            const projDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            projections.push({
              ...tx,
              id: `${tx.id}_r_${year}${String(month + 1).padStart(2, '0')}`,
              date: projDate,
              confirmed: false,
              isVirtual: true,
              sourceId: tx.id,
              ...(hasInstallments && { installmentCurrent: instCurrent }),
            });
            break;
          }
          case 'yearly': {
            if (txM === month) {
              const yearsDiff = year - txY;
              const instCurrent = baseInstallment + yearsDiff;
              if (hasInstallments && instCurrent > tx.installmentTotal!) break;
              const day = Math.min(txD, daysInMonth);
              const projDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              projections.push({
                ...tx,
                id: `${tx.id}_r_${year}`,
                date: projDate,
                confirmed: false,
                isVirtual: true,
                sourceId: tx.id,
                ...(hasInstallments && { installmentCurrent: instCurrent }),
              });
            }
            break;
          }
          case 'weekly': {
            const txDate = new Date(txY, txM, txD);
            for (let d = 1; d <= daysInMonth; d++) {
              const checkDate = new Date(year, month, d);
              const diffDays = Math.round((checkDate.getTime() - txDate.getTime()) / 86400000);
              if (diffDays > 0 && diffDays % 7 === 0) {
                const weeksDiff = diffDays / 7;
                const instCurrent = baseInstallment + weeksDiff;
                if (hasInstallments && instCurrent > tx.installmentTotal!) continue;
                const projDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                projections.push({
                  ...tx,
                  id: `${tx.id}_r_${projDate}`,
                  date: projDate,
                  confirmed: false,
                  isVirtual: true,
                  sourceId: tx.id,
                  ...(hasInstallments && { installmentCurrent: instCurrent }),
                });
              }
            }
            break;
          }
          case 'daily': {
            const txDate = new Date(txY, txM, txD);
            for (let d = 1; d <= daysInMonth; d++) {
              const checkDate = new Date(year, month, d);
              if (checkDate > txDate) {
                const daysDiff = Math.round((checkDate.getTime() - txDate.getTime()) / 86400000);
                const instCurrent = baseInstallment + daysDiff;
                if (hasInstallments && instCurrent > tx.installmentTotal!) continue;
                const projDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                projections.push({
                  ...tx,
                  id: `${tx.id}_r_${projDate}`,
                  date: projDate,
                  confirmed: false,
                  isVirtual: true,
                  sourceId: tx.id,
                  ...(hasInstallments && { installmentCurrent: instCurrent }),
                });
              }
            }
            break;
          }
        }
      }

      return [...direct, ...projections];
    },
    [transactions],
  );

  const getTransactionsForDate = useCallback(
    (year: number, month: number, day: number) => {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return getExpandedTransactionsForMonth(year, month).filter((tx) => tx.date === dateStr);
    },
    [getExpandedTransactionsForMonth],
  );

  const getTransactionsForMonth = useCallback(
    (year: number, month: number) => {
      return getExpandedTransactionsForMonth(year, month)
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    [getExpandedTransactionsForMonth],
  );

  const getTransactionsForYear = useCallback(
    (year: number) => {
      const all: Transaction[] = [];
      const seen = new Set<string>();
      for (let m = 0; m < 12; m++) {
        for (const tx of getExpandedTransactionsForMonth(year, m)) {
          if (!seen.has(tx.id)) {
            seen.add(tx.id);
            all.push(tx);
          }
        }
      }
      return all.sort((a, b) => b.date.localeCompare(a.date));
    },
    [getExpandedTransactionsForMonth],
  );

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        isLoading,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        toggleConfirmed,
        materializeRecurring,
        deleteOnlyThis,
        updateOnlyThis,
        deleteThisAndFuture,
        updateThisAndFuture,
        getTransactionsForDate,
        getTransactionsForMonth,
        getTransactionsForYear,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  return useContext(TransactionContext);
}
