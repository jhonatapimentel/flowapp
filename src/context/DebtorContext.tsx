import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTransactions } from './TransactionContext';

export interface Debtor {
  id: string;
  name: string;
  totalAmount: number;
  description: string;
  date: string;
  icon: string;
  iconBg: string;
}

export interface DebtorPayment {
  id: string;
  debtorId: string;
  amount: number;
  date: string;
  note: string;
}

interface DebtorContextType {
  debtors: Debtor[];
  payments: DebtorPayment[];
  isLoading: boolean;
  addDebtor: (debtor: Omit<Debtor, 'id'>) => Promise<void>;
  updateDebtor: (id: string, data: Partial<Omit<Debtor, 'id'>>) => Promise<void>;
  deleteDebtor: (id: string) => Promise<void>;
  addPayment: (payment: Omit<DebtorPayment, 'id'>, transactionName?: string) => Promise<void>;
  deletePayment: (id: string) => Promise<void>;
  getPaidAmount: (debtorId: string) => number;
  getRemainingAmount: (debtorId: string) => number;
  isSettled: (debtorId: string) => boolean;
  getPaymentsForDebtor: (debtorId: string) => DebtorPayment[];
}

const DEBTORS_KEY = '@flow_debtors';
const PAYMENTS_KEY = '@flow_debtor_payments';

const DebtorContext = createContext<DebtorContextType>({
  debtors: [],
  payments: [],
  isLoading: true,
  addDebtor: async () => {},
  updateDebtor: async () => {},
  deleteDebtor: async () => {},
  addPayment: async () => {},
  deletePayment: async () => {},
  getPaidAmount: () => 0,
  getRemainingAmount: () => 0,
  isSettled: () => false,
  getPaymentsForDebtor: () => [],
});

export function DebtorProvider({ children }: { children: React.ReactNode }) {
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [payments, setPayments] = useState<DebtorPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { addTransaction } = useTransactions();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [debtorData, paymentData] = await Promise.all([
        AsyncStorage.getItem(DEBTORS_KEY),
        AsyncStorage.getItem(PAYMENTS_KEY),
      ]);
      if (debtorData) setDebtors(JSON.parse(debtorData));
      if (paymentData) setPayments(JSON.parse(paymentData));
    } finally {
      setIsLoading(false);
    }
  }

  async function persistDebtors(updated: Debtor[]) {
    setDebtors(updated);
    await AsyncStorage.setItem(DEBTORS_KEY, JSON.stringify(updated));
  }

  async function persistPayments(updated: DebtorPayment[]) {
    setPayments(updated);
    await AsyncStorage.setItem(PAYMENTS_KEY, JSON.stringify(updated));
  }

  async function addDebtor(debtor: Omit<Debtor, 'id'>) {
    const newDebtor: Debtor = { ...debtor, id: Date.now().toString() };
    await persistDebtors([...debtors, newDebtor]);
  }

  async function updateDebtor(id: string, data: Partial<Omit<Debtor, 'id'>>) {
    await persistDebtors(debtors.map((d) => (d.id === id ? { ...d, ...data } : d)));
  }

  async function deleteDebtor(id: string) {
    await persistDebtors(debtors.filter((d) => d.id !== id));
    await persistPayments(payments.filter((p) => p.debtorId !== id));
  }

  async function addPayment(payment: Omit<DebtorPayment, 'id'>, transactionName?: string) {
    const newPayment: DebtorPayment = { ...payment, id: Date.now().toString() };
    await persistPayments([...payments, newPayment]);

    const debtor = debtors.find((d) => d.id === payment.debtorId);
    if (debtor) {
      await addTransaction({
        name: transactionName || `Pagamento - ${debtor.name}`,
        description: payment.note || '',
        amount: payment.amount,
        date: payment.date,
        icon: 'cash-outline',
        iconBg: '#e8f5e9',
        recurrence: 'none',
        confirmed: true,
        tagIds: [],
      });
    }
  }

  async function deletePayment(id: string) {
    await persistPayments(payments.filter((p) => p.id !== id));
  }

  const getPaidAmount = useCallback(
    (debtorId: string) =>
      payments.filter((p) => p.debtorId === debtorId).reduce((sum, p) => sum + p.amount, 0),
    [payments],
  );

  const getRemainingAmount = useCallback(
    (debtorId: string) => {
      const debtor = debtors.find((d) => d.id === debtorId);
      if (!debtor) return 0;
      return debtor.totalAmount - getPaidAmount(debtorId);
    },
    [debtors, getPaidAmount],
  );

  const isSettled = useCallback(
    (debtorId: string) => getRemainingAmount(debtorId) <= 0,
    [getRemainingAmount],
  );

  const getPaymentsForDebtor = useCallback(
    (debtorId: string) => payments.filter((p) => p.debtorId === debtorId),
    [payments],
  );

  return (
    <DebtorContext.Provider
      value={{
        debtors,
        payments,
        isLoading,
        addDebtor,
        updateDebtor,
        deleteDebtor,
        addPayment,
        deletePayment,
        getPaidAmount,
        getRemainingAmount,
        isSettled,
        getPaymentsForDebtor,
      }}
    >
      {children}
    </DebtorContext.Provider>
  );
}

export function useDebtors() {
  return useContext(DebtorContext);
}
