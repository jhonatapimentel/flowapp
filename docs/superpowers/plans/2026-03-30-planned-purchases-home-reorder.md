# Planned Purchases + Home Reorder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add planned purchases CRUD with deposit tracking (auto expense transactions), make all Home screen sections draggable for reorder, and add visibility toggles for optional sections.

**Architecture:** New PlannedPurchaseContext following DebtorContext pattern. UserContext extended with home section preferences. New DraggableSections component using react-native-gesture-handler + react-native-reanimated for long-press drag reorder. Home screen refactored to render sections dynamically from saved order.

**Tech Stack:** React Native, Expo, TypeScript, AsyncStorage, React Context API, react-native-gesture-handler, react-native-reanimated, i18n-js

**Spec:** `docs/superpowers/specs/2026-03-30-planned-purchases-home-reorder-design.md`

---

## File Structure

### New Files
| File | Responsibility |
|------|---------------|
| `src/context/PlannedPurchaseContext.tsx` | Purchase CRUD, deposit tracking, auto expense transaction |
| `src/components/DraggableSections.tsx` | Generic long-press drag-to-reorder wrapper for Home sections |

### Modified Files
| File | What Changes |
|------|-------------|
| `src/context/UserContext.tsx` | Add homeVisibleSections + homeSectionOrder prefs |
| `src/i18n/pt.ts` | Add ~23 new translation keys |
| `src/i18n/en.ts` | Add ~23 new translation keys |
| `app/_layout.tsx` | Add PlannedPurchaseProvider |
| `app/(tabs)/index.tsx` | Refactor to dynamic sections with drag reorder, add debtors + purchases sections |
| `app/(tabs)/profile.tsx` | Add Planned Purchases management + Home visibility toggles |

---

## Task 1: Add i18n keys

**Files:**
- Modify: `src/i18n/pt.ts`
- Modify: `src/i18n/en.ts`

- [ ] **Step 1: Add Portuguese keys**

In `src/i18n/pt.ts`, add before the `// Months` section:

```typescript
  // Planned Purchases
  plannedPurchases: 'Compras Planejadas',
  plannedPurchasesDesc: 'Gerenciar compras planejadas',
  addPurchase: 'Adicionar Compra',
  editPurchase: 'Editar Compra',
  purchaseName: 'Nome da compra',
  purchaseNamePlaceholder: 'ex: TV 70 polegadas',
  targetValue: 'Valor alvo',
  depositedAmount: 'Valor depositado',
  readyToBuy: 'Pronto para comprar',
  registerDeposit: 'Registrar Deposito',
  depositNote: 'Observacao',
  depositNotePlaceholder: 'ex: Deposito mensal',
  depositHistory: 'Historico de Depositos',
  noPurchases: 'Nenhuma compra planejada',
  noDeposits: 'Nenhum deposito registrado',
  deletePurchase: 'Excluir compra',
  confirmDeletePurchase: 'Tem certeza que deseja excluir esta compra e todos os seus depositos?',
  depositExceedsTarget: 'O valor excede o valor restante',
  purchaseDeposit: 'Deposito - %{name}',
  managePurchases: 'Gerenciar Compras',

  // Home Screen Settings
  homeScreen: 'Tela Inicial',
  homeScreenDesc: 'Personalizar secoes da tela inicial',
  showSavingsHome: 'Mostrar Cofrinhos no Inicio',
  showDebtorsHome: 'Mostrar Devedores no Inicio',
  showPurchasesHome: 'Mostrar Compras Planejadas no Inicio',
```

- [ ] **Step 2: Add English keys**

In `src/i18n/en.ts`, add before the `// Months` section:

```typescript
  // Planned Purchases
  plannedPurchases: 'Planned Purchases',
  plannedPurchasesDesc: 'Manage planned purchases',
  addPurchase: 'Add Purchase',
  editPurchase: 'Edit Purchase',
  purchaseName: 'Purchase name',
  purchaseNamePlaceholder: 'e.g., 70" TV',
  targetValue: 'Target value',
  depositedAmount: 'Deposited amount',
  readyToBuy: 'Ready to buy',
  registerDeposit: 'Register Deposit',
  depositNote: 'Note',
  depositNotePlaceholder: 'e.g., Monthly deposit',
  depositHistory: 'Deposit History',
  noPurchases: 'No planned purchases',
  noDeposits: 'No deposits registered',
  deletePurchase: 'Delete purchase',
  confirmDeletePurchase: 'Are you sure you want to delete this purchase and all deposits?',
  depositExceedsTarget: 'Amount exceeds remaining value',
  purchaseDeposit: 'Deposit - %{name}',
  managePurchases: 'Manage Purchases',

  // Home Screen Settings
  homeScreen: 'Home Screen',
  homeScreenDesc: 'Customize home screen sections',
  showSavingsHome: 'Show Savings on Home',
  showDebtorsHome: 'Show Debtors on Home',
  showPurchasesHome: 'Show Planned Purchases on Home',
```

- [ ] **Step 3: Commit**

```bash
git add src/i18n/pt.ts src/i18n/en.ts
git commit -m "feat: add i18n keys for planned purchases and home settings"
```

---

## Task 2: Create PlannedPurchaseContext

**Files:**
- Create: `src/context/PlannedPurchaseContext.tsx`

- [ ] **Step 1: Create the context file**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add src/context/PlannedPurchaseContext.tsx
git commit -m "feat: create PlannedPurchaseContext with CRUD and auto expense generation"
```

---

## Task 3: Extend UserContext with home preferences

**Files:**
- Modify: `src/context/UserContext.tsx`

- [ ] **Step 1: Add home preferences to UserContext**

Add the default constants after `DEFAULT_NOTIF_PREFS`:

```typescript
const DEFAULT_HOME_VISIBLE: Record<string, boolean> = {
  savings: true,
  debtors: true,
  purchases: true,
};

const DEFAULT_HOME_ORDER: string[] = [
  'balance', 'incomeExpenses', 'forecast', 'analysis', 'savings', 'debtors', 'purchases',
];
```

Add to `UserContextType` interface:

```typescript
  homeVisibleSections: Record<string, boolean>;
  setHomeVisibleSections: (sections: Record<string, boolean>) => Promise<void>;
  homeSectionOrder: string[];
  setHomeSectionOrder: (order: string[]) => Promise<void>;
```

Add to context default value:

```typescript
  homeVisibleSections: DEFAULT_HOME_VISIBLE,
  setHomeVisibleSections: async () => {},
  homeSectionOrder: DEFAULT_HOME_ORDER,
  setHomeSectionOrder: async () => {},
```

Add state in `UserProvider`:

```typescript
  const [homeVisibleSections, setHomeVisibleState] = useState<Record<string, boolean>>(DEFAULT_HOME_VISIBLE);
  const [homeSectionOrder, setHomeSectionOrderState] = useState<string[]>(DEFAULT_HOME_ORDER);
```

In `loadUser`, add to the `Promise.all` array:

```typescript
        AsyncStorage.getItem('@flow_home_visible_sections'),
        AsyncStorage.getItem('@flow_home_section_order'),
```

And add handling after existing loading:

```typescript
      if (savedHomeVisible) {
        try { setHomeVisibleState(JSON.parse(savedHomeVisible)); } catch {}
      }
      if (savedHomeOrder) {
        try {
          const parsed = JSON.parse(savedHomeOrder);
          // Merge with defaults to handle new sections added in updates
          const merged = DEFAULT_HOME_ORDER.filter((id) => parsed.includes(id));
          const extra = DEFAULT_HOME_ORDER.filter((id) => !parsed.includes(id));
          setHomeSectionOrderState([...merged.length > 0 ? parsed.filter((id: string) => DEFAULT_HOME_ORDER.includes(id)) : DEFAULT_HOME_ORDER, ...extra]);
        } catch {}
      }
```

Add setter functions:

```typescript
  async function handleSetHomeVisibleSections(sections: Record<string, boolean>) {
    setHomeVisibleState(sections);
    await AsyncStorage.setItem('@flow_home_visible_sections', JSON.stringify(sections));
  }

  async function handleSetHomeSectionOrder(order: string[]) {
    setHomeSectionOrderState(order);
    await AsyncStorage.setItem('@flow_home_section_order', JSON.stringify(order));
  }
```

Add to Provider value:

```typescript
        homeVisibleSections,
        setHomeVisibleSections: handleSetHomeVisibleSections,
        homeSectionOrder,
        setHomeSectionOrder: handleSetHomeSectionOrder,
```

- [ ] **Step 2: Commit**

```bash
git add src/context/UserContext.tsx
git commit -m "feat: add home section visibility and order preferences to UserContext"
```

---

## Task 4: Wire PlannedPurchaseProvider in root layout

**Files:**
- Modify: `app/_layout.tsx`

- [ ] **Step 1: Add import and provider**

Add import:
```typescript
import { PlannedPurchaseProvider } from '../src/context/PlannedPurchaseContext';
```

Update provider hierarchy — wrap `ThemedApp` with `PlannedPurchaseProvider` (inside `DebtorProvider`):

```typescript
              <DebtorProvider>
                <PlannedPurchaseProvider>
                  <ThemedApp />
                </PlannedPurchaseProvider>
              </DebtorProvider>
```

- [ ] **Step 2: Commit**

```bash
git add app/_layout.tsx
git commit -m "feat: wire PlannedPurchaseProvider into root layout"
```

---

## Task 5: Create DraggableSections component

**Files:**
- Create: `src/components/DraggableSections.tsx`

- [ ] **Step 1: Create the draggable sections component**

This component renders children sections in a given order and allows long-press drag to reorder. It uses react-native-gesture-handler and react-native-reanimated.

```typescript
import React, { useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';

interface SectionConfig {
  id: string;
  render: () => React.ReactNode;
}

interface DraggableSectionsProps {
  sections: SectionConfig[];
  order: string[];
  onReorder: (newOrder: string[]) => void;
}

const SPRING_CONFIG = { damping: 20, stiffness: 200 };

export default function DraggableSections({ sections, order, onReorder }: DraggableSectionsProps) {
  const [sectionHeights, setSectionHeights] = useState<Record<string, number>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [currentOrder, setCurrentOrder] = useState(order);
  const translateY = useSharedValue(0);
  const dragScale = useSharedValue(1);
  const dragZIndex = useSharedValue(0);
  const dragOpacity = useSharedValue(1);

  // Keep currentOrder in sync with prop
  React.useEffect(() => {
    setCurrentOrder(order);
  }, [order]);

  const handleLayout = useCallback((id: string, height: number) => {
    setSectionHeights((prev) => {
      if (prev[id] === height) return prev;
      return { ...prev, [id]: height };
    });
  }, []);

  const orderedSections = currentOrder
    .map((id) => sections.find((s) => s.id === id))
    .filter(Boolean) as SectionConfig[];

  function getOffsetForIndex(idx: number): number {
    let offset = 0;
    for (let i = 0; i < idx; i++) {
      offset += sectionHeights[currentOrder[i]] || 0;
    }
    return offset;
  }

  function findNewIndex(startIdx: number, dy: number): number {
    const startOffset = getOffsetForIndex(startIdx);
    const currentCenter = startOffset + (sectionHeights[currentOrder[startIdx]] || 0) / 2 + dy;

    let accumulated = 0;
    for (let i = 0; i < currentOrder.length; i++) {
      const h = sectionHeights[currentOrder[i]] || 0;
      if (currentCenter < accumulated + h / 2) return i;
      accumulated += h;
    }
    return currentOrder.length - 1;
  }

  return (
    <View>
      {orderedSections.map((section, index) => {
        const isActive = activeId === section.id;

        const gesture = Gesture.Pan()
          .activateAfterLongPress(400)
          .onStart(() => {
            runOnJS(setActiveId)(section.id);
            dragScale.value = withSpring(1.03, SPRING_CONFIG);
            dragZIndex.value = 100;
            dragOpacity.value = 0.9;
            translateY.value = 0;
          })
          .onUpdate((e) => {
            translateY.value = e.translationY;
            const startIdx = currentOrder.indexOf(section.id);
            const newIdx = findNewIndex(startIdx, e.translationY);
            if (newIdx !== startIdx) {
              const newOrder = [...currentOrder];
              newOrder.splice(startIdx, 1);
              newOrder.splice(newIdx, 0, section.id);
              runOnJS(setCurrentOrder)(newOrder);
              translateY.value = 0;
            }
          })
          .onEnd(() => {
            translateY.value = withSpring(0, SPRING_CONFIG);
            dragScale.value = withSpring(1, SPRING_CONFIG);
            dragZIndex.value = withTiming(0);
            dragOpacity.value = withTiming(1);
            runOnJS(setActiveId)(null);
            runOnJS(onReorder)(currentOrder);
          });

        const animatedStyle = useAnimatedStyle(() => {
          if (activeId !== section.id) {
            return { transform: [{ scale: 1 }, { translateY: 0 }], zIndex: 0, opacity: 1 };
          }
          return {
            transform: [
              { scale: dragScale.value },
              { translateY: translateY.value },
            ],
            zIndex: dragZIndex.value,
            opacity: dragOpacity.value,
          };
        });

        return (
          <GestureDetector key={section.id} gesture={gesture}>
            <Animated.View
              style={[styles.sectionWrap, animatedStyle]}
              onLayout={(e) => handleLayout(section.id, e.nativeEvent.layout.height)}
            >
              {section.render()}
            </Animated.View>
          </GestureDetector>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    width: '100%',
  },
});
```

- [ ] **Step 2: Commit**

```bash
git add src/components/DraggableSections.tsx
git commit -m "feat: create DraggableSections component with long-press drag reorder"
```

---

## Task 6: Refactor Home screen with dynamic sections, debtors, and purchases

**Files:**
- Modify: `app/(tabs)/index.tsx`

This is the largest task. The Home screen (currently 499 lines) needs to:
1. Import new contexts (useDebtors, usePlannedPurchases, useUser home prefs)
2. Wrap all existing sections into renderable functions
3. Add Debtors section with payment modal
4. Add Planned Purchases section with deposit modal
5. Use DraggableSections for reorder
6. Respect visibility toggles

- [ ] **Step 1: Add new imports**

Add at top of `app/(tabs)/index.tsx`:

```typescript
import { useDebtors, Debtor } from '../../src/context/DebtorContext';
import { usePlannedPurchases, PlannedPurchase } from '../../src/context/PlannedPurchaseContext';
import DraggableSections from '../../src/components/DraggableSections';
```

- [ ] **Step 2: Add new hook calls and state**

Inside `HomeScreen`, add after existing hook calls:

```typescript
  const { homeVisibleSections, homeSectionOrder, setHomeSectionOrder } = useUser();
  const {
    debtors, addPayment: addDebtorPayment, getPaidAmount: getDebtorPaidAmount,
    getRemainingAmount: getDebtorRemaining, isSettled: isDebtorSettled,
  } = useDebtors();
  const {
    purchases, addDeposit: addPurchaseDeposit, getDepositedAmount,
    getRemainingAmount: getPurchaseRemaining, isReady: isPurchaseReady,
  } = usePlannedPurchases();
```

Add state for debtor payment modal:

```typescript
  const [debtorPayModalVisible, setDebtorPayModalVisible] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [debtorPayAmount, setDebtorPayAmount] = useState('');
  const [debtorPayNote, setDebtorPayNote] = useState('');
```

Add state for purchase deposit modal:

```typescript
  const [purchaseDepositModalVisible, setPurchaseDepositModalVisible] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<PlannedPurchase | null>(null);
  const [purchaseDepositAmount, setPurchaseDepositAmount] = useState('');
  const [purchaseDepositNote, setPurchaseDepositNote] = useState('');
```

- [ ] **Step 3: Add modal handler functions**

```typescript
  function openDebtorPayModal(debtor: Debtor) {
    setSelectedDebtor(debtor);
    setDebtorPayAmount('');
    setDebtorPayNote('');
    setDebtorPayModalVisible(true);
  }

  async function handleDebtorPayment() {
    if (!selectedDebtor) return;
    const parsed = parseFloat(debtorPayAmount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    const remaining = getDebtorRemaining(selectedDebtor.id);
    if (parsed > remaining) return;
    const todayDate = new Date();
    const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
    await addDebtorPayment({
      debtorId: selectedDebtor.id,
      amount: parsed,
      date: dateStr,
      note: debtorPayNote.trim(),
    }, t('debtorPayment', { name: selectedDebtor.name }));
    setDebtorPayModalVisible(false);
  }

  function openPurchaseDepositModal(purchase: PlannedPurchase) {
    setSelectedPurchase(purchase);
    setPurchaseDepositAmount('');
    setPurchaseDepositNote('');
    setPurchaseDepositModalVisible(true);
  }

  async function handlePurchaseDeposit() {
    if (!selectedPurchase) return;
    const parsed = parseFloat(purchaseDepositAmount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    const remaining = getPurchaseRemaining(selectedPurchase.id);
    if (parsed > remaining) return;
    const todayDate = new Date();
    const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
    await addPurchaseDeposit({
      purchaseId: selectedPurchase.id,
      amount: parsed,
      date: dateStr,
      note: purchaseDepositNote.trim(),
    }, t('purchaseDeposit', { name: selectedPurchase.name }));
    setPurchaseDepositModalVisible(false);
  }
```

- [ ] **Step 4: Create section renderer functions**

Create render functions for each section. These wrap the existing JSX blocks that are currently inline in the return statement.

```typescript
  function renderBalance() {
    return (
      <GlassCard style={styles.balanceCard}>
        <Text style={[styles.balanceLabel, { color: c.onSurfaceVariant }]}>{t('totalBalance')}</Text>
        <Text style={[styles.balanceAmount, { color: c.onSurface }]}>
          R$ {confirmedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </Text>
      </GlassCard>
    );
  }

  function renderIncomeExpenses() {
    return (
      <View style={styles.cardsRow}>
        {/* ... existing income/expenses mini-cards JSX (lines 192-216) ... */}
      </View>
    );
  }

  function renderForecast() {
    return (
      <GlassCard style={styles.forecastCard}>
        {/* ... existing forecast JSX (lines 220-246) ... */}
      </GlassCard>
    );
  }

  function renderAnalysis() {
    return (
      <GlassCard style={styles.analysisCard}>
        {/* ... existing analysis JSX (lines 250-300) ... */}
      </GlassCard>
    );
  }

  function renderSavings() {
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Text style={styles.cofrinhoIcon}>🐷</Text>
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('savingsGoals')}</Text>
          </View>
        </View>
        {/* ... existing savings goals JSX (lines 310-343) ... */}
      </View>
    );
  }
```

Add new section renderers for debtors and purchases:

```typescript
  function renderDebtors() {
    const activeDebtors = debtors.filter((d) => !isDebtorSettled(d.id));
    if (activeDebtors.length === 0 && debtors.length === 0) return null;
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="people-outline" size={24} color={c.primary} />
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('debtors')}</Text>
          </View>
        </View>
        {debtors.map((debtor) => {
          const paid = getDebtorPaidAmount(debtor.id);
          const total = debtor.totalAmount;
          const progress = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
          const settled = isDebtorSettled(debtor.id);
          return (
            <TouchableOpacity key={debtor.id} activeOpacity={0.7} onPress={() => !settled && openDebtorPayModal(debtor)}>
              <GlassCard style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={[styles.debtorIconWrap, { backgroundColor: debtor.iconBg }]}>
                    <Ionicons name={debtor.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.debtorNameRow}>
                      <Text style={[styles.goalName, { color: c.onSurface }]}>{debtor.name}</Text>
                      {settled && (
                        <View style={[styles.readyBadge, { backgroundColor: c.primaryTint }]}>
                          <Text style={[styles.readyBadgeText, { color: c.primary }]}>{t('settled')}</Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={[styles.progressBarFill, { width: `${progress}%` }]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      />
                    </View>
                    <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                      R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <Text style={[styles.goalPercent, { color: c.primary }]}>{progress}%</Text>
                </View>
              </GlassCard>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }

  function renderPurchases() {
    if (purchases.length === 0) return null;
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="bag-outline" size={24} color={c.primary} />
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('plannedPurchases')}</Text>
          </View>
        </View>
        {purchases.map((purchase) => {
          const deposited = getDepositedAmount(purchase.id);
          const total = purchase.targetAmount;
          const progress = total > 0 ? Math.min(100, Math.round((deposited / total) * 100)) : 0;
          const ready = isPurchaseReady(purchase.id);
          return (
            <TouchableOpacity key={purchase.id} activeOpacity={0.7} onPress={() => !ready && openPurchaseDepositModal(purchase)}>
              <GlassCard style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={[styles.debtorIconWrap, { backgroundColor: purchase.iconBg }]}>
                    <Ionicons name={purchase.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.debtorNameRow}>
                      <Text style={[styles.goalName, { color: c.onSurface }]}>{purchase.name}</Text>
                      {ready && (
                        <View style={[styles.readyBadge, { backgroundColor: c.primaryTint }]}>
                          <Text style={[styles.readyBadgeText, { color: c.primary }]}>{t('readyToBuy')}</Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={[styles.progressBarFill, { width: `${progress}%` }]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      />
                    </View>
                    <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                      R$ {deposited.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <Text style={[styles.goalPercent, { color: c.primary }]}>{progress}%</Text>
                </View>
              </GlassCard>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }
```

- [ ] **Step 5: Build sections array and replace inline JSX with DraggableSections**

Create the sections config inside the component:

```typescript
  const ALWAYS_VISIBLE = ['balance', 'incomeExpenses', 'forecast', 'analysis'];
  const TOGGLEABLE = ['savings', 'debtors', 'purchases'];

  const sectionRenderers: Record<string, () => React.ReactNode> = {
    balance: renderBalance,
    incomeExpenses: renderIncomeExpenses,
    forecast: renderForecast,
    analysis: renderAnalysis,
    savings: renderSavings,
    debtors: renderDebtors,
    purchases: renderPurchases,
  };

  const visibleSections = homeSectionOrder.filter((id) => {
    if (ALWAYS_VISIBLE.includes(id)) return true;
    if (TOGGLEABLE.includes(id)) return homeVisibleSections[id] !== false;
    return false;
  });

  const sectionConfigs = visibleSections
    .map((id) => ({ id, render: sectionRenderers[id] }))
    .filter((s) => s.render);
```

Replace the body of the ScrollView (everything between the Period Navigation and the closing `</ScrollView>`) with:

```tsx
        <DraggableSections
          sections={sectionConfigs}
          order={visibleSections}
          onReorder={setHomeSectionOrder}
        />

        <View style={{ height: Spacing.xl }} />
```

Keep the Header and Period Navigation OUTSIDE and ABOVE DraggableSections (they are not reorderable).

- [ ] **Step 6: Add Debtor Payment Modal**

Add after the existing Deposit Modal:

```tsx
      {/* Debtor Payment Modal */}
      <Modal visible={debtorPayModalVisible} animationType="slide" transparent onRequestClose={() => setDebtorPayModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('registerPayment')}</Text>
              <TouchableOpacity onPress={() => setDebtorPayModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>
            {selectedDebtor && (
              <>
                <View style={[styles.depositGoalInfo, { backgroundColor: c.surfaceContainerLow }]}>
                  <View style={[styles.debtorIconWrap, { backgroundColor: selectedDebtor.iconBg, marginRight: Spacing.md }]}>
                    <Ionicons name={selectedDebtor.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.depositGoalName, { color: c.onSurface }]}>{selectedDebtor.name}</Text>
                    <Text style={[styles.depositGoalAmounts, { color: c.onSurfaceVariant }]}>
                      {t('remainingAmount')}: R$ {getDebtorRemaining(selectedDebtor.id).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
                <View style={styles.depositAmountRow}>
                  <Text style={[styles.depositCurrency, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.depositAmountInput, { color: c.onSurface }]}
                    value={debtorPayAmount} onChangeText={setDebtorPayAmount}
                    keyboardType="decimal-pad" placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant} autoFocus
                  />
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('paymentNote')}</Text>
                <TextInput
                  style={[styles.noteInput, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={debtorPayNote} onChangeText={setDebtorPayNote}
                  placeholder={t('paymentNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />
                <TouchableOpacity activeOpacity={0.8} onPress={handleDebtorPayment}>
                  <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.depositButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="cash-outline" size={20} color="#fff" />
                    <Text style={styles.depositButtonText}>{t('registerPayment')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
```

- [ ] **Step 7: Add Purchase Deposit Modal**

```tsx
      {/* Purchase Deposit Modal */}
      <Modal visible={purchaseDepositModalVisible} animationType="slide" transparent onRequestClose={() => setPurchaseDepositModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('registerDeposit')}</Text>
              <TouchableOpacity onPress={() => setPurchaseDepositModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>
            {selectedPurchase && (
              <>
                <View style={[styles.depositGoalInfo, { backgroundColor: c.surfaceContainerLow }]}>
                  <View style={[styles.debtorIconWrap, { backgroundColor: selectedPurchase.iconBg, marginRight: Spacing.md }]}>
                    <Ionicons name={selectedPurchase.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.depositGoalName, { color: c.onSurface }]}>{selectedPurchase.name}</Text>
                    <Text style={[styles.depositGoalAmounts, { color: c.onSurfaceVariant }]}>
                      {t('remainingAmount')}: R$ {getPurchaseRemaining(selectedPurchase.id).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
                <View style={styles.depositAmountRow}>
                  <Text style={[styles.depositCurrency, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.depositAmountInput, { color: c.onSurface }]}
                    value={purchaseDepositAmount} onChangeText={setPurchaseDepositAmount}
                    keyboardType="decimal-pad" placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant} autoFocus
                  />
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('depositNote')}</Text>
                <TextInput
                  style={[styles.noteInput, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={purchaseDepositNote} onChangeText={setPurchaseDepositNote}
                  placeholder={t('depositNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />
                <TouchableOpacity activeOpacity={0.8} onPress={handlePurchaseDeposit}>
                  <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.depositButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="cart-outline" size={20} color="#fff" />
                    <Text style={styles.depositButtonText}>{t('registerDeposit')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
```

- [ ] **Step 8: Add new styles**

Add to `StyleSheet.create`:

```typescript
  debtorIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  debtorNameRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.xs,
  },
  readyBadge: {
    paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: BorderRadius.full,
  },
  readyBadgeText: { fontSize: FontSize.xs, fontWeight: '700' },
  noteInput: {
    borderRadius: BorderRadius.md, padding: Spacing.md,
    fontSize: FontSize.md, marginBottom: Spacing.xxl,
  },
```

- [ ] **Step 9: Commit**

```bash
git add "app/(tabs)/index.tsx"
git commit -m "feat: refactor Home with draggable sections, add debtors and purchases"
```

---

## Task 7: Add Planned Purchases management to Profile

**Files:**
- Modify: `app/(tabs)/profile.tsx`

This task follows the exact same pattern as Task 8 from the previous plan (Debtors management). The implementer should:

1. Add import:
```typescript
import { usePlannedPurchases, PlannedPurchase, PlannedPurchaseDeposit } from '../../src/context/PlannedPurchaseContext';
```

2. Add `PURCHASE_ICONS` constant (same icons as `DEBTOR_ICONS` — reuse the existing constant or reference it):
```typescript
const PURCHASE_ICONS: { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }[] = [
  { icon: 'tv-outline', color: '#1565c0', bg: '#e3f2fd' },
  { icon: 'phone-portrait-outline', color: '#7b1fa2', bg: '#f3e5f5' },
  { icon: 'car-outline', color: '#c62828', bg: '#ffebee' },
  { icon: 'home-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'laptop-outline', color: '#00838f', bg: '#e0f7fa' },
  { icon: 'bicycle-outline', color: '#e65100', bg: '#fff3e0' },
  { icon: 'game-controller-outline', color: '#ad1457', bg: '#fce4ec' },
  { icon: 'camera-outline', color: '#283593', bg: '#e8eaf6' },
];
```

3. Add hook call, state variables (same pattern as debtors: `purchasesModalVisible`, `purchaseFormMode` with 4 views: list/form/detail/deposit, input states for purchase and deposit forms)

4. Add handler functions: `openPurchases`, `openPurchaseForm`, `openPurchaseDetail`, `openPurchaseDepositForm`, `handleSavePurchase`, `handleDeletePurchase`, `handleSavePurchaseDeposit`, `handleDeletePurchaseDeposit`

5. Add SettingItem in GlassCard (after Debtors):
```tsx
<View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
<SettingItem
  icon="bag-outline"
  title={t('plannedPurchases')}
  subtitle={t('plannedPurchasesDesc')}
  onPress={openPurchases}
  colors={c}
/>
```

6. Add Purchases Modal (same 4-view pattern as Debtors modal but using purchase terminology: "Pronto para comprar" badge instead of "Quitado", deposit instead of payment, negative amounts instead of positive)

7. Add any new styles needed (most already exist from debtor implementation)

8. Commit:
```bash
git add "app/(tabs)/profile.tsx"
git commit -m "feat: add Planned Purchases management to Profile screen"
```

---

## Task 8: Add Home visibility toggles to Profile

**Files:**
- Modify: `app/(tabs)/profile.tsx`

- [ ] **Step 1: Add state and hook for home settings**

The `useUser` hook already provides `homeVisibleSections` and `setHomeVisibleSections`. Add state for the modal:

```typescript
const [homeSettingsVisible, setHomeSettingsVisible] = useState(false);
```

- [ ] **Step 2: Add SettingItem for Home Screen customization**

Add after the Planned Purchases SettingItem, before Theme:

```tsx
<View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
<SettingItem
  icon="home-outline"
  title={t('homeScreen')}
  subtitle={t('homeScreenDesc')}
  onPress={() => setHomeSettingsVisible(true)}
  colors={c}
/>
```

- [ ] **Step 3: Add Home Settings Modal**

```tsx
{/* Home Settings Modal */}
<Modal visible={homeSettingsVisible} animationType="slide" transparent onRequestClose={() => setHomeSettingsVisible(false)}>
  <View style={styles.modalOverlay}>
    <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
      <View style={styles.modalHeader}>
        <TouchableOpacity onPress={() => setHomeSettingsVisible(false)}>
          <Ionicons name="close" size={24} color={c.onSurface} />
        </TouchableOpacity>
        <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('homeScreen')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.toggleItem}>
        <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showSavingsHome')}</Text>
        <Switch
          value={homeVisibleSections.savings !== false}
          onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, savings: val })}
          trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
          thumbColor={homeVisibleSections.savings !== false ? c.primary : c.onSurfaceVariant}
        />
      </View>
      <View style={styles.toggleItem}>
        <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showDebtorsHome')}</Text>
        <Switch
          value={homeVisibleSections.debtors !== false}
          onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, debtors: val })}
          trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
          thumbColor={homeVisibleSections.debtors !== false ? c.primary : c.onSurfaceVariant}
        />
      </View>
      <View style={styles.toggleItem}>
        <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showPurchasesHome')}</Text>
        <Switch
          value={homeVisibleSections.purchases !== false}
          onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, purchases: val })}
          trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
          thumbColor={homeVisibleSections.purchases !== false ? c.primary : c.onSurfaceVariant}
        />
      </View>
    </View>
  </View>
</Modal>
```

- [ ] **Step 4: Add styles**

```typescript
toggleItem: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  paddingVertical: Spacing.md,
},
toggleLabel: { fontSize: FontSize.lg, fontWeight: '500' },
```

Note: `Switch` is already imported in profile.tsx.

- [ ] **Step 5: Commit**

```bash
git add "app/(tabs)/profile.tsx"
git commit -m "feat: add Home screen visibility toggles to Profile"
```

---

## Task 9: Final verification

- [ ] **Step 1: Start the app and verify all features**

```bash
npm start
```

**Test checklist:**
1. Home: all existing sections render in default order
2. Home: long press any card, drag up/down, release — order persists
3. Home: close and reopen app — order is preserved
4. Profile > Compras Planejadas: add a purchase (name, amount, icon)
5. Profile > Compras Planejadas: view detail, register deposit
6. Verify deposit creates expense transaction in Calendar
7. Fill deposit to 100% — "Pronto para comprar" badge appears
8. Profile > Tela Inicial: toggle Cofrinhos off — disappears from Home
9. Profile > Tela Inicial: toggle Devedores off — disappears from Home
10. Profile > Tela Inicial: toggle Compras Planejadas off — disappears from Home
11. Home: debtors section shows, can register payment from Home
12. Home: purchases section shows, can deposit from Home
13. Switch language (PT/EN) — all new strings translate
14. Switch theme (light/dark) — all new UI adapts

- [ ] **Step 2: Commit any fixes**

```bash
git add -A
git commit -m "fix: adjustments from final verification"
```
