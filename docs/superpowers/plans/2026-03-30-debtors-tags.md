# Debtors CRUD + Transaction Tags Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add debtor management (CRUD + payment tracking with auto-generated income transactions) and a tag system for categorizing transactions (predefined + custom tags with colors, multiple per transaction).

**Architecture:** Two new React Contexts (TagContext, DebtorContext) following the existing SavingsContext/CardContext pattern. Tags are stored centrally and referenced by ID from transactions. Debtors have their own payment history; each payment auto-creates an income transaction. Both features surface in the Profile screen, and tags integrate into the Calendar transaction form and listing.

**Tech Stack:** React Native, Expo, TypeScript, AsyncStorage, React Context API, i18n-js

**Spec:** `docs/superpowers/specs/2026-03-30-debtors-tags-design.md`

---

## File Structure

### New Files
| File | Responsibility |
|------|---------------|
| `src/context/TagContext.tsx` | Tag CRUD, predefined tag seeding, AsyncStorage persistence |
| `src/context/DebtorContext.tsx` | Debtor CRUD, payment tracking, auto income transaction generation |

### Modified Files
| File | What Changes |
|------|-------------|
| `src/context/TransactionContext.tsx` | Add `tagIds?: string[]` to Transaction interface |
| `src/i18n/pt.ts` | Add ~30 new translation keys for debtors + tags |
| `src/i18n/en.ts` | Add ~30 new translation keys for debtors + tags |
| `app/_layout.tsx` | Add TagProvider and DebtorProvider to provider hierarchy |
| `app/(tabs)/profile.tsx` | Add Debtors section and Tags section with modals |
| `app/(tabs)/calendar.tsx` | Add tag selector to transaction form, tag badges in transaction list |

---

## Task 1: Add i18n keys for debtors and tags

**Files:**
- Modify: `src/i18n/pt.ts:166-182`
- Modify: `src/i18n/en.ts:166-182`

- [ ] **Step 1: Add Portuguese translation keys**

In `src/i18n/pt.ts`, add new keys before the `// Months` section (before line 169):

```typescript
  // Debtors
  debtors: 'Devedores',
  debtorsDesc: 'Gerenciar devedores',
  addDebtor: 'Adicionar Devedor',
  editDebtor: 'Editar Devedor',
  debtorName: 'Nome do devedor',
  debtorNamePlaceholder: 'ex: Joao',
  totalDebt: 'Valor da divida',
  remainingAmount: 'Valor restante',
  paidAmount: 'Valor pago',
  settled: 'Quitado',
  registerPayment: 'Registrar Pagamento',
  paymentNote: 'Observacao',
  paymentNotePlaceholder: 'ex: Pagamento parcial',
  paymentHistory: 'Historico de Pagamentos',
  noDebtors: 'Nenhum devedor cadastrado',
  noPayments: 'Nenhum pagamento registrado',
  deleteDebtor: 'Excluir devedor',
  confirmDeleteDebtor: 'Tem certeza que deseja excluir este devedor e todos os seus pagamentos?',
  paymentExceedsDebt: 'O valor excede a divida restante',
  debtorPayment: 'Pagamento - %{name}',
  manageDebtors: 'Gerenciar Devedores',

  // Tags
  tags: 'Tags',
  tagsDesc: 'Gerenciar categorias',
  addTag: 'Adicionar Tag',
  editTag: 'Editar Tag',
  tagName: 'Nome da tag',
  tagNamePlaceholder: 'ex: Alimentacao',
  tagColor: 'Cor',
  noTags: 'Nenhuma tag cadastrada',
  deleteTag: 'Excluir tag',
  confirmDeleteTag: 'Tem certeza que deseja excluir esta tag?',
  cannotDeleteDefault: 'Tags padrao nao podem ser excluidas',
  selectTags: 'TAGS',
  createTag: 'Criar nova tag',
  manageTags: 'Gerenciar Tags',
  'tag.food': 'Alimentacao',
  'tag.transport': 'Transporte',
  'tag.leisure': 'Lazer',
  'tag.health': 'Saude',
  'tag.housing': 'Moradia',
  'tag.education': 'Educacao',
  'tag.shopping': 'Compras',
  'tag.work': 'Trabalho',
```

- [ ] **Step 2: Add English translation keys**

In `src/i18n/en.ts`, add the same keys before the `// Months` section (before line 169):

```typescript
  // Debtors
  debtors: 'Debtors',
  debtorsDesc: 'Manage debtors',
  addDebtor: 'Add Debtor',
  editDebtor: 'Edit Debtor',
  debtorName: 'Debtor name',
  debtorNamePlaceholder: 'e.g., John',
  totalDebt: 'Debt amount',
  remainingAmount: 'Remaining amount',
  paidAmount: 'Paid amount',
  settled: 'Settled',
  registerPayment: 'Register Payment',
  paymentNote: 'Note',
  paymentNotePlaceholder: 'e.g., Partial payment',
  paymentHistory: 'Payment History',
  noDebtors: 'No debtors registered',
  noPayments: 'No payments registered',
  deleteDebtor: 'Delete debtor',
  confirmDeleteDebtor: 'Are you sure you want to delete this debtor and all payments?',
  paymentExceedsDebt: 'Amount exceeds remaining debt',
  debtorPayment: 'Payment - %{name}',
  manageDebtors: 'Manage Debtors',

  // Tags
  tags: 'Tags',
  tagsDesc: 'Manage categories',
  addTag: 'Add Tag',
  editTag: 'Edit Tag',
  tagName: 'Tag name',
  tagNamePlaceholder: 'e.g., Food',
  tagColor: 'Color',
  noTags: 'No tags registered',
  deleteTag: 'Delete tag',
  confirmDeleteTag: 'Are you sure you want to delete this tag?',
  cannotDeleteDefault: 'Default tags cannot be deleted',
  selectTags: 'TAGS',
  createTag: 'Create new tag',
  manageTags: 'Manage Tags',
  'tag.food': 'Food',
  'tag.transport': 'Transport',
  'tag.leisure': 'Leisure',
  'tag.health': 'Health',
  'tag.housing': 'Housing',
  'tag.education': 'Education',
  'tag.shopping': 'Shopping',
  'tag.work': 'Work',
```

- [ ] **Step 3: Commit**

```bash
git add src/i18n/pt.ts src/i18n/en.ts
git commit -m "feat: add i18n keys for debtors and tags features"
```

---

## Task 2: Add `tagIds` to Transaction interface

**Files:**
- Modify: `src/context/TransactionContext.tsx`

- [ ] **Step 1: Add tagIds field to Transaction interface**

In `src/context/TransactionContext.tsx`, find the `Transaction` interface and add `tagIds` after `installmentAmountType`:

```typescript
  installmentAmountType?: 'total' | 'perInstallment';
  tagIds?: string[];
```

- [ ] **Step 2: Verify the app still starts**

```bash
npm start
```

Expected: No TypeScript errors, app compiles. The field is optional so nothing breaks.

- [ ] **Step 3: Commit**

```bash
git add src/context/TransactionContext.tsx
git commit -m "feat: add tagIds field to Transaction interface"
```

---

## Task 3: Create TagContext

**Files:**
- Create: `src/context/TagContext.tsx`

- [ ] **Step 1: Create TagContext with full CRUD and predefined tag seeding**

Create `src/context/TagContext.tsx`:

```typescript
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Tag {
  id: string;
  name: string;
  color: string;
  isDefault: boolean;
}

interface TagContextType {
  tags: Tag[];
  isLoading: boolean;
  addTag: (tag: Omit<Tag, 'id' | 'isDefault'>) => Promise<void>;
  updateTag: (id: string, data: Partial<Omit<Tag, 'id' | 'isDefault'>>) => Promise<void>;
  deleteTag: (id: string) => Promise<void>;
  getTagsByIds: (ids: string[]) => Tag[];
}

const STORAGE_KEY = '@flow_tags';
const INIT_KEY = '@flow_tags_initialized';

const DEFAULT_TAGS: Omit<Tag, 'id'>[] = [
  { name: 'tag.food', color: '#4CAF50', isDefault: true },
  { name: 'tag.transport', color: '#2196F3', isDefault: true },
  { name: 'tag.leisure', color: '#9C27B0', isDefault: true },
  { name: 'tag.health', color: '#F44336', isDefault: true },
  { name: 'tag.housing', color: '#FF9800', isDefault: true },
  { name: 'tag.education', color: '#00BCD4', isDefault: true },
  { name: 'tag.shopping', color: '#E91E63', isDefault: true },
  { name: 'tag.work', color: '#607D8B', isDefault: true },
];

const TagContext = createContext<TagContextType>({
  tags: [],
  isLoading: true,
  addTag: async () => {},
  updateTag: async () => {},
  deleteTag: async () => {},
  getTagsByIds: () => [],
});

export function TagProvider({ children }: { children: React.ReactNode }) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTags();
  }, []);

  async function loadTags() {
    try {
      const initialized = await AsyncStorage.getItem(INIT_KEY);
      if (!initialized) {
        const seeded: Tag[] = DEFAULT_TAGS.map((t, i) => ({
          ...t,
          id: (Date.now() + i).toString(),
        }));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        await AsyncStorage.setItem(INIT_KEY, 'true');
        setTags(seeded);
      } else {
        const data = await AsyncStorage.getItem(STORAGE_KEY);
        if (data) setTags(JSON.parse(data));
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function persist(updated: Tag[]) {
    setTags(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  async function addTag(tag: Omit<Tag, 'id' | 'isDefault'>) {
    const newTag: Tag = { ...tag, id: Date.now().toString(), isDefault: false };
    await persist([...tags, newTag]);
  }

  async function updateTag(id: string, data: Partial<Omit<Tag, 'id' | 'isDefault'>>) {
    await persist(tags.map((t) => (t.id === id ? { ...t, ...data } : t)));
  }

  async function deleteTag(id: string) {
    const tag = tags.find((t) => t.id === id);
    if (tag?.isDefault) return;
    await persist(tags.filter((t) => t.id !== id));
  }

  function getTagsByIds(ids: string[]): Tag[] {
    return tags.filter((t) => ids.includes(t.id));
  }

  return (
    <TagContext.Provider value={{ tags, isLoading, addTag, updateTag, deleteTag, getTagsByIds }}>
      {children}
    </TagContext.Provider>
  );
}

export function useTags() {
  return useContext(TagContext);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/context/TagContext.tsx
git commit -m "feat: create TagContext with CRUD and predefined tag seeding"
```

---

## Task 4: Create DebtorContext

**Files:**
- Create: `src/context/DebtorContext.tsx`

- [ ] **Step 1: Create DebtorContext with full CRUD and payment tracking**

Create `src/context/DebtorContext.tsx`:

```typescript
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
  addPayment: (payment: Omit<DebtorPayment, 'id'>) => Promise<void>;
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

  async function addPayment(payment: Omit<DebtorPayment, 'id'>) {
    const newPayment: DebtorPayment = { ...payment, id: Date.now().toString() };
    await persistPayments([...payments, newPayment]);

    const debtor = debtors.find((d) => d.id === payment.debtorId);
    if (debtor) {
      await addTransaction({
        name: `Pagamento - ${debtor.name}`,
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
```

- [ ] **Step 2: Commit**

```bash
git add src/context/DebtorContext.tsx
git commit -m "feat: create DebtorContext with CRUD and auto income generation"
```

---

## Task 5: Wire up providers in root layout

**Files:**
- Modify: `app/_layout.tsx`

- [ ] **Step 1: Add TagProvider and DebtorProvider to provider hierarchy**

In `app/_layout.tsx`, add imports and wrap providers:

```typescript
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { UserProvider, useUser } from '../src/context/UserContext';
import { TagProvider } from '../src/context/TagContext';
import { TransactionProvider } from '../src/context/TransactionContext';
import { SavingsProvider } from '../src/context/SavingsContext';
import { CardProvider } from '../src/context/CardContext';
import { DebtorProvider } from '../src/context/DebtorContext';

function ThemedApp() {
  const { themeMode } = useUser();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <UserProvider>
      <TagProvider>
        <TransactionProvider>
          <SavingsProvider>
            <CardProvider>
              <DebtorProvider>
                <ThemedApp />
              </DebtorProvider>
            </CardProvider>
          </SavingsProvider>
        </TransactionProvider>
      </TagProvider>
    </UserProvider>
  );
}
```

- [ ] **Step 2: Verify the app starts with new providers**

```bash
npm start
```

Expected: App starts without errors. Predefined tags should be seeded to AsyncStorage on first load.

- [ ] **Step 3: Commit**

```bash
git add app/_layout.tsx
git commit -m "feat: wire TagProvider and DebtorProvider into root layout"
```

---

## Task 6: Add tag selector to transaction form (Calendar)

**Files:**
- Modify: `app/(tabs)/calendar.tsx`

- [ ] **Step 1: Add tag imports and state**

At the top of `calendar.tsx`, add the import:

```typescript
import { useTags, Tag } from '../../src/context/TagContext';
```

Inside the `CalendarScreen` component, add after other hook calls:

```typescript
const { tags, getTagsByIds } = useTags();
```

Add state for selected tags, after the existing state declarations (around line 102):

```typescript
const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
```

- [ ] **Step 2: Reset tags in the modal open/close logic**

In the function that resets the form (when opening modal for new transaction), add:

```typescript
setSelectedTagIds([]);
```

In `fillEditModal` (where existing transaction data fills the form for editing), add:

```typescript
setSelectedTagIds(tx.tagIds || []);
```

- [ ] **Step 3: Include tagIds in handleConfirm data**

In the `handleConfirm` function, add `tagIds` to the `data` object (around line 229-241):

```typescript
const data = {
  name: txName.trim(),
  description: txDesc.trim(),
  amount: finalAmount,
  date: buildDateStr(txYear, txMonth, txDay),
  icon: iconOpt.icon,
  iconBg: iconOpt.lightBg,
  recurrence: txRecurrence,
  cardId: txCardId || undefined,
  installmentTotal: installmentEnabled ? instCount : undefined,
  installmentCurrent: installmentEnabled ? 1 : undefined,
  installmentAmountType: installmentEnabled ? installmentAmountType : undefined,
  tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
};
```

- [ ] **Step 4: Add tag selector UI in the transaction modal**

Add the tag selector section right after the Card Selector block and before the Amount section (between lines 644 and 647). This goes after the closing `</>` of the card selector and before `{/* Amount */}`:

```tsx
{/* Tag Selector */}
<Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectTags')}</Text>
<ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tagPicker}>
  {tags.map((tag) => {
    const isSelected = selectedTagIds.includes(tag.id);
    const displayName = tag.isDefault ? t(tag.name) : tag.name;
    return (
      <TouchableOpacity
        key={tag.id}
        onPress={() => {
          setSelectedTagIds((prev) =>
            isSelected ? prev.filter((id) => id !== tag.id) : [...prev, tag.id],
          );
        }}
        style={[
          styles.tagOption,
          { backgroundColor: tag.color + '20' },
          isSelected && { borderWidth: 2, borderColor: tag.color },
        ]}
      >
        <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
        <Text style={[styles.tagOptionText, { color: c.onSurface }]}>{displayName}</Text>
      </TouchableOpacity>
    );
  })}
</ScrollView>
```

- [ ] **Step 5: Add tag badge display in transaction list**

In the `renderTransactionCard` function, add tag badges after the card badge block (after line 357, right before the closing `</View>` of `txInfo`):

```tsx
{tx.tagIds && tx.tagIds.length > 0 && (
  <View style={styles.txTagsRow}>
    {getTagsByIds(tx.tagIds).map((tag) => (
      <View key={tag.id} style={[styles.txTagBadge, { backgroundColor: tag.color + '20' }]}>
        <View style={[styles.txTagDot, { backgroundColor: tag.color }]} />
        <Text style={[styles.txTagText, { color: tag.color }]}>
          {tag.isDefault ? t(tag.name) : tag.name}
        </Text>
      </View>
    ))}
  </View>
)}
```

- [ ] **Step 6: Add styles for tag components**

Add to the `StyleSheet.create` at the bottom of `calendar.tsx`:

```typescript
tagPicker: { marginBottom: Spacing.md },
tagOption: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: Spacing.md,
  paddingVertical: Spacing.sm,
  borderRadius: BorderRadius.full,
  marginRight: Spacing.sm,
  gap: Spacing.xs,
},
tagDot: { width: 8, height: 8, borderRadius: 4 },
tagOptionText: { fontSize: FontSize.sm, fontWeight: '500' },
txTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
txTagBadge: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 6,
  paddingVertical: 2,
  borderRadius: BorderRadius.full,
  gap: 3,
},
txTagDot: { width: 6, height: 6, borderRadius: 3 },
txTagText: { fontSize: 10, fontWeight: '600' },
```

- [ ] **Step 7: Commit**

```bash
git add app/(tabs)/calendar.tsx
git commit -m "feat: add tag selector to transaction form and tag badges in list"
```

---

## Task 7: Add Tags management section to Profile

**Files:**
- Modify: `app/(tabs)/profile.tsx`

- [ ] **Step 1: Add tag imports and state**

Add import at top of `profile.tsx`:

```typescript
import { useTags, Tag } from '../../src/context/TagContext';
```

Inside the component, add after other hook calls:

```typescript
const { tags, addTag, updateTag, deleteTag } = useTags();
```

Add state variables for the tags modal:

```typescript
const [tagsModalVisible, setTagsModalVisible] = useState(false);
const [tagFormMode, setTagFormMode] = useState<'list' | 'form'>('list');
const [editingTag, setEditingTag] = useState<Tag | null>(null);
const [tagNameInput, setTagNameInput] = useState('');
const [tagColorInput, setTagColorInput] = useState('#4CAF50');
```

Add a TAG_COLORS constant near the CARD_COLORS constant:

```typescript
const TAG_COLORS = [
  '#4CAF50', '#2196F3', '#9C27B0', '#F44336',
  '#FF9800', '#00BCD4', '#E91E63', '#607D8B',
  '#795548', '#3F51B5',
];
```

- [ ] **Step 2: Add tag management functions**

```typescript
function openTags() {
  setTagsModalVisible(true);
  setTagFormMode('list');
  setEditingTag(null);
}

function openTagForm(tag?: Tag) {
  if (tag) {
    setEditingTag(tag);
    setTagNameInput(tag.isDefault ? t(tag.name) : tag.name);
    setTagColorInput(tag.color);
  } else {
    setEditingTag(null);
    setTagNameInput('');
    setTagColorInput('#4CAF50');
  }
  setTagFormMode('form');
}

async function handleSaveTag() {
  if (!tagNameInput.trim()) return;
  if (editingTag) {
    await updateTag(editingTag.id, { name: tagNameInput.trim(), color: tagColorInput });
  } else {
    await addTag({ name: tagNameInput.trim(), color: tagColorInput });
  }
  setTagFormMode('list');
  setEditingTag(null);
}

function handleDeleteTag(tag: Tag) {
  if (tag.isDefault) {
    Alert.alert(t('cannotDeleteDefault'));
    return;
  }
  Alert.alert(t('deleteTag'), t('confirmDeleteTag'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('deleteTag'), style: 'destructive', onPress: () => deleteTag(tag.id) },
  ]);
}
```

- [ ] **Step 3: Add Tags SettingItem in the GlassCard settings list**

In the JSX, add the Tags SettingItem after the Cards SettingItem block (after line 354):

```tsx
<View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
<SettingItem
  icon="pricetags-outline"
  title={t('tags')}
  subtitle={t('tagsDesc')}
  onPress={openTags}
  colors={c}
/>
```

- [ ] **Step 4: Add Tags Modal**

Add the modal JSX after the existing Cards modal (at the end of the component, before the final closing tags):

```tsx
{/* Tags Modal */}
<Modal visible={tagsModalVisible} animationType="slide" transparent onRequestClose={() => setTagsModalVisible(false)}>
  <View style={styles.modalOverlay}>
    <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
      <View style={styles.modalHeader}>
        <TouchableOpacity onPress={() => {
          if (tagFormMode === 'form') setTagFormMode('list');
          else setTagsModalVisible(false);
        }}>
          <Ionicons name={tagFormMode === 'form' ? 'arrow-back' : 'close'} size={24} color={c.onSurface} />
        </TouchableOpacity>
        <Text style={[styles.modalTitle, { color: c.onSurface }]}>
          {tagFormMode === 'form' ? (editingTag ? t('editTag') : t('addTag')) : t('manageTags')}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {tagFormMode === 'list' ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {tags.length === 0 ? (
            <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noTags')}</Text>
          ) : (
            tags.map((tag) => (
              <Swipeable
                key={tag.id}
                renderRightActions={() =>
                  !tag.isDefault ? (
                    <TouchableOpacity
                      style={[styles.swipeAction, styles.swipeDeleteAction]}
                      onPress={() => handleDeleteTag(tag)}
                    >
                      <Ionicons name="trash-outline" size={22} color="#fff" />
                    </TouchableOpacity>
                  ) : null
                }
                overshootRight={false}
              >
                <TouchableOpacity
                  style={styles.tagListItem}
                  onPress={() => openTagForm(tag)}
                  activeOpacity={0.6}
                >
                  <View style={[styles.tagListDot, { backgroundColor: tag.color }]} />
                  <Text style={[styles.tagListName, { color: c.onSurface }]}>
                    {tag.isDefault ? t(tag.name) : tag.name}
                  </Text>
                  {tag.isDefault && (
                    <View style={[styles.defaultBadge, { backgroundColor: c.primaryTint }]}>
                      <Text style={[styles.defaultBadgeText, { color: c.primary }]}>default</Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                </TouchableOpacity>
              </Swipeable>
            ))
          )}
          <TouchableOpacity
            style={[styles.addButton, { borderColor: c.primary }]}
            onPress={() => openTagForm()}
          >
            <Ionicons name="add" size={20} color={c.primary} />
            <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addTag')}</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('tagName')}</Text>
          <TextInput
            style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
            value={tagNameInput}
            onChangeText={setTagNameInput}
            placeholder={t('tagNamePlaceholder')}
            placeholderTextColor={c.onSurfaceVariant}
          />

          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('tagColor')}</Text>
          <View style={styles.colorPicker}>
            {TAG_COLORS.map((color) => (
              <TouchableOpacity
                key={color}
                onPress={() => setTagColorInput(color)}
                style={[
                  styles.colorOption,
                  { backgroundColor: color },
                  tagColorInput === color && { borderWidth: 3, borderColor: c.onSurface },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity activeOpacity={0.8} onPress={handleSaveTag} style={{ marginTop: Spacing.xl }}>
            <LinearGradient
              colors={[c.gradient.start, c.gradient.end]}
              style={styles.confirmButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.confirmButtonText}>{t('save')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  </View>
</Modal>
```

- [ ] **Step 5: Add styles for tag management**

Add to the `StyleSheet.create`:

```typescript
tagListItem: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: Spacing.md,
  paddingHorizontal: Spacing.lg,
  gap: Spacing.md,
},
tagListDot: { width: 16, height: 16, borderRadius: 8 },
tagListName: { flex: 1, fontSize: FontSize.lg, fontWeight: '500' },
defaultBadge: {
  paddingHorizontal: Spacing.sm,
  paddingVertical: 2,
  borderRadius: BorderRadius.full,
},
defaultBadgeText: { fontSize: FontSize.xs, fontWeight: '600' },
colorPicker: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: Spacing.md,
  marginBottom: Spacing.lg,
},
colorOption: {
  width: 40,
  height: 40,
  borderRadius: 20,
},
```

Note: The `profile.tsx` file needs to also import `Swipeable` from `react-native-gesture-handler/Swipeable` for swipe-to-delete on tags. Add at top:

```typescript
import Swipeable from 'react-native-gesture-handler/Swipeable';
```

Also add the `useTranslation` `t` function usage — it's already imported.

- [ ] **Step 6: Commit**

```bash
git add app/(tabs)/profile.tsx
git commit -m "feat: add Tags management section to Profile screen"
```

---

## Task 8: Add Debtors management section to Profile

**Files:**
- Modify: `app/(tabs)/profile.tsx`

- [ ] **Step 1: Add debtor imports and state**

Add import at top:

```typescript
import { useDebtors, Debtor, DebtorPayment } from '../../src/context/DebtorContext';
```

Inside the component, add after other hook calls:

```typescript
const {
  debtors, addDebtor, updateDebtor, deleteDebtor,
  addPayment, deletePayment, getPaidAmount, getRemainingAmount,
  isSettled, getPaymentsForDebtor,
} = useDebtors();
```

Add state variables:

```typescript
const [debtorsModalVisible, setDebtorsModalVisible] = useState(false);
const [debtorFormMode, setDebtorFormMode] = useState<'list' | 'form' | 'detail' | 'payment'>('list');
const [editingDebtor, setEditingDebtor] = useState<Debtor | null>(null);
const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
const [debtorNameInput, setDebtorNameInput] = useState('');
const [debtorAmountInput, setDebtorAmountInput] = useState('');
const [debtorDescInput, setDebtorDescInput] = useState('');
const [debtorIconIdx, setDebtorIconIdx] = useState(0);
const [paymentAmountInput, setPaymentAmountInput] = useState('');
const [paymentNoteInput, setPaymentNoteInput] = useState('');
```

Add a DEBTOR_ICONS constant near the EMOJI_OPTIONS:

```typescript
const DEBTOR_ICONS: { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }[] = [
  { icon: 'person-outline', color: '#1565c0', bg: '#e3f2fd' },
  { icon: 'people-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'business-outline', color: '#e65100', bg: '#fff3e0' },
  { icon: 'home-outline', color: '#7b1fa2', bg: '#f3e5f5' },
  { icon: 'car-outline', color: '#c62828', bg: '#ffebee' },
  { icon: 'construct-outline', color: '#00838f', bg: '#e0f7fa' },
  { icon: 'cash-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'restaurant-outline', color: '#e65100', bg: '#fff3e0' },
];
```

- [ ] **Step 2: Add debtor management functions**

```typescript
function openDebtors() {
  setDebtorsModalVisible(true);
  setDebtorFormMode('list');
  setEditingDebtor(null);
  setSelectedDebtor(null);
}

function openDebtorForm(debtor?: Debtor) {
  if (debtor) {
    setEditingDebtor(debtor);
    setDebtorNameInput(debtor.name);
    setDebtorAmountInput(String(debtor.totalAmount));
    setDebtorDescInput(debtor.description);
    const idx = DEBTOR_ICONS.findIndex((o) => o.icon === debtor.icon);
    setDebtorIconIdx(idx >= 0 ? idx : 0);
  } else {
    setEditingDebtor(null);
    setDebtorNameInput('');
    setDebtorAmountInput('');
    setDebtorDescInput('');
    setDebtorIconIdx(0);
  }
  setDebtorFormMode('form');
}

function openDebtorDetail(debtor: Debtor) {
  setSelectedDebtor(debtor);
  setDebtorFormMode('detail');
}

function openPaymentForm() {
  setPaymentAmountInput('');
  setPaymentNoteInput('');
  setDebtorFormMode('payment');
}

async function handleSaveDebtor() {
  const parsed = parseFloat(debtorAmountInput.replace(',', '.'));
  if (!debtorNameInput.trim() || isNaN(parsed) || parsed <= 0) return;
  const iconOpt = DEBTOR_ICONS[debtorIconIdx];
  if (editingDebtor) {
    await updateDebtor(editingDebtor.id, {
      name: debtorNameInput.trim(),
      totalAmount: parsed,
      description: debtorDescInput.trim(),
      icon: iconOpt.icon,
      iconBg: iconOpt.bg,
    });
  } else {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    await addDebtor({
      name: debtorNameInput.trim(),
      totalAmount: parsed,
      description: debtorDescInput.trim(),
      date: dateStr,
      icon: iconOpt.icon,
      iconBg: iconOpt.bg,
    });
  }
  setDebtorFormMode('list');
  setEditingDebtor(null);
}

function handleDeleteDebtor(debtor: Debtor) {
  Alert.alert(t('deleteDebtor'), t('confirmDeleteDebtor'), [
    { text: t('cancel'), style: 'cancel' },
    {
      text: t('deleteDebtor'),
      style: 'destructive',
      onPress: async () => {
        await deleteDebtor(debtor.id);
        setDebtorFormMode('list');
        setSelectedDebtor(null);
      },
    },
  ]);
}

async function handleSavePayment() {
  if (!selectedDebtor) return;
  const parsed = parseFloat(paymentAmountInput.replace(',', '.'));
  if (isNaN(parsed) || parsed <= 0) return;
  const remaining = getRemainingAmount(selectedDebtor.id);
  if (parsed > remaining) {
    Alert.alert(t('paymentExceedsDebt'));
    return;
  }
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  await addPayment({
    debtorId: selectedDebtor.id,
    amount: parsed,
    date: dateStr,
    note: paymentNoteInput.trim(),
  });
  setDebtorFormMode('detail');
}

function handleDeletePayment(payment: DebtorPayment) {
  Alert.alert(t('deleteTransaction'), payment.note || t('registerPayment'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('deleteTransaction'), style: 'destructive', onPress: () => deletePayment(payment.id) },
  ]);
}
```

- [ ] **Step 3: Add Debtors SettingItem in the GlassCard settings list**

Add after the Tags SettingItem (added in Task 7):

```tsx
<View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
<SettingItem
  icon="people-outline"
  title={t('debtors')}
  subtitle={t('debtorsDesc')}
  onPress={openDebtors}
  colors={c}
/>
```

- [ ] **Step 4: Add Debtors Modal with list, form, detail, and payment views**

Add the modal after the Tags modal:

```tsx
{/* Debtors Modal */}
<Modal visible={debtorsModalVisible} animationType="slide" transparent onRequestClose={() => setDebtorsModalVisible(false)}>
  <View style={styles.modalOverlay}>
    <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
      <View style={styles.modalHeader}>
        <TouchableOpacity onPress={() => {
          if (debtorFormMode === 'form' || debtorFormMode === 'detail') setDebtorFormMode('list');
          else if (debtorFormMode === 'payment') setDebtorFormMode('detail');
          else setDebtorsModalVisible(false);
        }}>
          <Ionicons name={debtorFormMode === 'list' ? 'close' : 'arrow-back'} size={24} color={c.onSurface} />
        </TouchableOpacity>
        <Text style={[styles.modalTitle, { color: c.onSurface }]}>
          {debtorFormMode === 'form'
            ? (editingDebtor ? t('editDebtor') : t('addDebtor'))
            : debtorFormMode === 'detail'
              ? selectedDebtor?.name ?? ''
              : debtorFormMode === 'payment'
                ? t('registerPayment')
                : t('manageDebtors')}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* LIST VIEW */}
      {debtorFormMode === 'list' && (
        <ScrollView showsVerticalScrollIndicator={false}>
          {debtors.length === 0 ? (
            <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noDebtors')}</Text>
          ) : (
            debtors.map((debtor) => {
              const paid = getPaidAmount(debtor.id);
              const total = debtor.totalAmount;
              const progress = total > 0 ? paid / total : 0;
              const settled = isSettled(debtor.id);
              return (
                <TouchableOpacity
                  key={debtor.id}
                  style={styles.debtorListItem}
                  onPress={() => openDebtorDetail(debtor)}
                  activeOpacity={0.6}
                >
                  <View style={[styles.debtorIcon, { backgroundColor: debtor.iconBg }]}>
                    <Ionicons name={debtor.icon as keyof typeof Ionicons.glyphMap} size={20} color={DEBTOR_ICONS.find((o) => o.icon === debtor.icon)?.color || c.onSurface} />
                  </View>
                  <View style={styles.debtorInfo}>
                    <View style={styles.debtorNameRow}>
                      <Text style={[styles.debtorName, { color: c.onSurface }]}>{debtor.name}</Text>
                      {settled && (
                        <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                          <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('settled')}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: c.primary }]} />
                    </View>
                    <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                      R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                </TouchableOpacity>
              );
            })
          )}
          <TouchableOpacity
            style={[styles.addButton, { borderColor: c.primary }]}
            onPress={() => openDebtorForm()}
          >
            <Ionicons name="add" size={20} color={c.primary} />
            <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addDebtor')}</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* FORM VIEW */}
      {debtorFormMode === 'form' && (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('debtorName')}</Text>
          <TextInput
            style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
            value={debtorNameInput}
            onChangeText={setDebtorNameInput}
            placeholder={t('debtorNamePlaceholder')}
            placeholderTextColor={c.onSurfaceVariant}
          />

          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('description')}</Text>
          <TextInput
            style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
            value={debtorDescInput}
            onChangeText={setDebtorDescInput}
            placeholder={t('descriptionPlaceholder')}
            placeholderTextColor={c.onSurfaceVariant}
          />

          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectIcon')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconPicker}>
            {DEBTOR_ICONS.map((opt, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => setDebtorIconIdx(idx)}
                style={[
                  styles.iconOption,
                  { backgroundColor: opt.bg },
                  debtorIconIdx === idx && { borderWidth: 2, borderColor: c.primary },
                ]}
              >
                <Ionicons name={opt.icon} size={20} color={opt.color} />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('totalDebt')}</Text>
          <View style={styles.amountRow}>
            <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
            <TextInput
              style={[styles.amountInput, { color: c.onSurface }]}
              value={debtorAmountInput}
              onChangeText={setDebtorAmountInput}
              keyboardType="decimal-pad"
              placeholder="0,00"
              placeholderTextColor={c.onSurfaceVariant}
            />
          </View>

          <TouchableOpacity activeOpacity={0.8} onPress={handleSaveDebtor} style={{ marginTop: Spacing.xl }}>
            <LinearGradient
              colors={[c.gradient.start, c.gradient.end]}
              style={styles.confirmButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.confirmButtonText}>{t('save')}</Text>
            </LinearGradient>
          </TouchableOpacity>

          {editingDebtor && (
            <TouchableOpacity
              style={[styles.deleteButton, { borderColor: c.expenseRed }]}
              onPress={() => handleDeleteDebtor(editingDebtor)}
            >
              <Text style={[styles.deleteButtonText, { color: c.expenseRed }]}>{t('deleteDebtor')}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      {/* DETAIL VIEW */}
      {debtorFormMode === 'detail' && selectedDebtor && (() => {
        const paid = getPaidAmount(selectedDebtor.id);
        const remaining = getRemainingAmount(selectedDebtor.id);
        const total = selectedDebtor.totalAmount;
        const progress = total > 0 ? paid / total : 0;
        const settled = isSettled(selectedDebtor.id);
        const debtorPayments = getPaymentsForDebtor(selectedDebtor.id);
        return (
          <ScrollView showsVerticalScrollIndicator={false}>
            <GlassCard style={{ marginBottom: Spacing.lg }}>
              <View style={styles.detailHeader}>
                <View style={[styles.debtorIcon, { backgroundColor: selectedDebtor.iconBg }]}>
                  <Ionicons name={selectedDebtor.icon as keyof typeof Ionicons.glyphMap} size={24} color={DEBTOR_ICONS.find((o) => o.icon === selectedDebtor.icon)?.color || c.onSurface} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.debtorNameRow}>
                    <Text style={[styles.detailName, { color: c.onSurface }]}>{selectedDebtor.name}</Text>
                    {settled && (
                      <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                        <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('settled')}</Text>
                      </View>
                    )}
                  </View>
                  {selectedDebtor.description ? (
                    <Text style={[styles.detailDesc, { color: c.onSurfaceVariant }]}>{selectedDebtor.description}</Text>
                  ) : null}
                </View>
                <TouchableOpacity onPress={() => openDebtorForm(selectedDebtor)}>
                  <Ionicons name="pencil-outline" size={20} color={c.onSurfaceVariant} />
                </TouchableOpacity>
              </View>

              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: c.primary }]} />
              </View>

              <View style={styles.detailAmounts}>
                <View>
                  <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('paidAmount')}</Text>
                  <Text style={[styles.detailAmountValue, { color: c.incomeGreen }]}>
                    R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('remainingAmount')}</Text>
                  <Text style={[styles.detailAmountValue, { color: c.expenseRed }]}>
                    R$ {remaining.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('totalDebt')}</Text>
                  <Text style={[styles.detailAmountValue, { color: c.onSurface }]}>
                    R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              </View>
            </GlassCard>

            {!settled && (
              <TouchableOpacity activeOpacity={0.8} onPress={openPaymentForm} style={{ marginBottom: Spacing.lg }}>
                <LinearGradient
                  colors={[c.gradient.start, c.gradient.end]}
                  style={styles.confirmButton}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.confirmButtonText}>{t('registerPayment')}</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            <Text style={[styles.sectionLabel, { color: c.onSurfaceVariant }]}>{t('paymentHistory')}</Text>
            {debtorPayments.length === 0 ? (
              <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noPayments')}</Text>
            ) : (
              debtorPayments.map((payment) => (
                <Swipeable
                  key={payment.id}
                  renderRightActions={() => (
                    <TouchableOpacity
                      style={[styles.swipeAction, styles.swipeDeleteAction]}
                      onPress={() => handleDeletePayment(payment)}
                    >
                      <Ionicons name="trash-outline" size={22} color="#fff" />
                    </TouchableOpacity>
                  )}
                  overshootRight={false}
                >
                  <GlassCard style={styles.paymentCard}>
                    <View style={styles.paymentRow}>
                      <View>
                        <Text style={[styles.paymentAmount, { color: c.incomeGreen }]}>
                          +R$ {payment.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                        {payment.note ? (
                          <Text style={[styles.paymentNote, { color: c.onSurfaceVariant }]}>{payment.note}</Text>
                        ) : null}
                      </View>
                      <Text style={[styles.paymentDate, { color: c.onSurfaceVariant }]}>
                        {payment.date.split('-').reverse().join('/')}
                      </Text>
                    </View>
                  </GlassCard>
                </Swipeable>
              ))
            )}
          </ScrollView>
        );
      })()}

      {/* PAYMENT FORM VIEW */}
      {debtorFormMode === 'payment' && (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
          <View style={styles.amountRow}>
            <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
            <TextInput
              style={[styles.amountInput, { color: c.onSurface }]}
              value={paymentAmountInput}
              onChangeText={setPaymentAmountInput}
              keyboardType="decimal-pad"
              placeholder="0,00"
              placeholderTextColor={c.onSurfaceVariant}
            />
          </View>

          <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('paymentNote')}</Text>
          <TextInput
            style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
            value={paymentNoteInput}
            onChangeText={setPaymentNoteInput}
            placeholder={t('paymentNotePlaceholder')}
            placeholderTextColor={c.onSurfaceVariant}
          />

          <TouchableOpacity activeOpacity={0.8} onPress={handleSavePayment} style={{ marginTop: Spacing.xl }}>
            <LinearGradient
              colors={[c.gradient.start, c.gradient.end]}
              style={styles.confirmButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.confirmButtonText}>{t('registerPayment')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  </View>
</Modal>
```

- [ ] **Step 5: Add styles for debtor components**

Add to the `StyleSheet.create`:

```typescript
debtorListItem: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: Spacing.md,
  paddingHorizontal: Spacing.lg,
  gap: Spacing.md,
},
debtorIcon: {
  width: 40,
  height: 40,
  borderRadius: 20,
  justifyContent: 'center',
  alignItems: 'center',
},
debtorInfo: { flex: 1 },
debtorNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
debtorName: { fontSize: FontSize.lg, fontWeight: '600' },
debtorAmountText: { fontSize: FontSize.sm, marginTop: 4 },
settledBadge: {
  paddingHorizontal: Spacing.sm,
  paddingVertical: 2,
  borderRadius: BorderRadius.full,
},
settledBadgeText: { fontSize: FontSize.xs, fontWeight: '700' },
progressBarBg: {
  height: 6,
  backgroundColor: 'rgba(0,0,0,0.08)',
  borderRadius: 3,
  marginTop: Spacing.sm,
  overflow: 'hidden',
},
progressBarFill: { height: 6, borderRadius: 3 },
detailHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.md,
  marginBottom: Spacing.lg,
},
detailName: { fontSize: FontSize.xl, fontWeight: '700' },
detailDesc: { fontSize: FontSize.sm, marginTop: 2 },
detailAmounts: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginTop: Spacing.lg,
},
detailAmountLabel: { fontSize: FontSize.xs, fontWeight: '500' },
detailAmountValue: { fontSize: FontSize.lg, fontWeight: '700', marginTop: 2 },
sectionLabel: {
  fontSize: FontSize.sm,
  fontWeight: '700',
  letterSpacing: 0.5,
  marginBottom: Spacing.md,
},
paymentCard: { marginBottom: Spacing.sm, padding: Spacing.md },
paymentRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
},
paymentAmount: { fontSize: FontSize.lg, fontWeight: '700' },
paymentNote: { fontSize: FontSize.sm, marginTop: 2 },
paymentDate: { fontSize: FontSize.sm },
addButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: Spacing.sm,
  paddingVertical: Spacing.md,
  borderWidth: 1.5,
  borderStyle: 'dashed',
  borderRadius: BorderRadius.lg,
  marginTop: Spacing.lg,
},
addButtonText: { fontSize: FontSize.md, fontWeight: '600' },
deleteButton: {
  alignItems: 'center',
  paddingVertical: Spacing.md,
  borderWidth: 1.5,
  borderRadius: BorderRadius.lg,
  marginTop: Spacing.lg,
},
deleteButtonText: { fontSize: FontSize.md, fontWeight: '600' },
```

Some of these styles may already exist from earlier modal patterns. If so, reuse the existing ones (e.g., `amountRow`, `currencySign`, `amountInput`, `textField`, `fieldLabel`, `confirmButton`, `confirmButtonText`, `iconPicker`, `iconOption`, `emptyText`, `swipeAction`, `swipeDeleteAction`, `modalOverlay`, `modalContent`, `modalHeader`, `modalTitle`). Only add the new debtor/payment-specific styles.

- [ ] **Step 6: Commit**

```bash
git add app/(tabs)/profile.tsx
git commit -m "feat: add Debtors management section to Profile screen"
```

---

## Task 9: Final verification

- [ ] **Step 1: Start the app and verify all features**

```bash
npm start
```

**Test checklist:**
1. Open Profile > Tags: see 8 predefined tags listed
2. Create a custom tag with name and color
3. Edit a predefined tag (change name/color)
4. Try to delete a predefined tag (should show alert)
5. Delete a custom tag (swipe)
6. Open Profile > Debtors: see empty state
7. Add a debtor (name, amount, description, icon)
8. View debtor detail (progress bar, amounts)
9. Register a payment for the debtor
10. Verify a new income transaction appeared in Calendar
11. Register enough payments to settle the debt
12. Verify "Quitado" badge appears
13. Open Calendar > Add Transaction: see tag selector
14. Select multiple tags on a transaction
15. Save transaction, verify tag badges appear in list
16. Edit transaction, verify tags are pre-selected
17. Switch language (PT/EN), verify all new strings translate
18. Switch theme (light/dark), verify all new UI elements adapt

- [ ] **Step 2: Final commit if any adjustments were needed**

```bash
git add -A
git commit -m "fix: adjustments from final verification"
```
