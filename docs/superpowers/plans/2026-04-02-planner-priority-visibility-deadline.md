# Planner Priority, Visibility & Deadline — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add per-planner home visibility toggle (max 2), optional deadline date, and overdue badge to the Planner feature.

**Architecture:** Extend the `Planner` interface with `showOnHome` (boolean) and `deadline` (optional ISO date string). The context validates max 2 planners on home. Home screen filters by `showOnHome` and renders deadline/overdue badge. Profile planner form gets new fields. The existing global planner toggle in home settings is removed.

**Tech Stack:** React Native, TypeScript, AsyncStorage, existing custom date picker pattern from `calendar.tsx`.

---

### Task 1: Add translation keys

**Files:**
- Modify: `src/i18n/en.ts:269` (after `showPlannerHome` line)
- Modify: `src/i18n/pt.ts:269` (after `showPlannerHome` line)

- [ ] **Step 1: Add English translation keys**

In `src/i18n/en.ts`, replace the existing `showPlannerHome` line and add new keys after it:

```typescript
  showPlannerHome: 'Show Planner on Home',  // keep existing
  plannerDeadline: 'Deadline',
  plannerDeadlinePlaceholder: 'No deadline set',
  showOnHomeToggle: 'Show on Home Screen',
  maxPlannersOnHome: 'Maximum of 2 plans on home screen',
  overdue: 'Overdue',
```

- [ ] **Step 2: Add Portuguese translation keys**

In `src/i18n/pt.ts`, replace the existing `showPlannerHome` line and add new keys after it:

```typescript
  showPlannerHome: 'Mostrar Planejador no Inicio',  // keep existing
  plannerDeadline: 'Data limite',
  plannerDeadlinePlaceholder: 'Sem data limite',
  showOnHomeToggle: 'Mostrar na Tela Inicial',
  maxPlannersOnHome: 'Maximo de 2 planejamentos na tela inicial',
  overdue: 'Atrasado',
```

- [ ] **Step 3: Commit**

```bash
git add src/i18n/en.ts src/i18n/pt.ts
git commit -m "feat: add translation keys for planner visibility and deadline"
```

---

### Task 2: Extend Planner data model in context

**Files:**
- Modify: `src/context/PlannerContext.tsx`

- [ ] **Step 1: Add new fields to Planner interface**

In `src/context/PlannerContext.tsx`, update the `Planner` interface (line 5-10):

```typescript
export interface Planner {
  id: string;
  name: string;
  icon: string;
  iconBg: string;
  showOnHome: boolean;
  deadline?: string; // ISO date string YYYY-MM-DD
}
```

- [ ] **Step 2: Add `getHomePlannerCount` to context type and default**

Add to the `PlannerContextType` interface (after `getItemsForPlanner`):

```typescript
  getHomePlannerCount: () => number;
```

Add to the default context value:

```typescript
  getHomePlannerCount: () => 0,
```

- [ ] **Step 3: Update `addPlanner` to default `showOnHome: false`**

Update the `addPlanner` function so newly created planners include the new field:

```typescript
  async function addPlanner(planner: Omit<Planner, 'id'>) {
    const newPlanner: Planner = { ...planner, id: Date.now().toString() };
    await persistPlanners([...planners, newPlanner]);
  }
```

No change needed here — `showOnHome` will be passed from the form. But we need to handle migration for existing planners that lack the field.

- [ ] **Step 4: Add data migration in `loadData`**

Update `loadData` to migrate existing planners that don't have `showOnHome`:

```typescript
  async function loadData() {
    try {
      const [plannerData, itemData] = await Promise.all([
        AsyncStorage.getItem(PLANNERS_KEY),
        AsyncStorage.getItem(ITEMS_KEY),
      ]);
      if (plannerData) {
        const parsed: Planner[] = JSON.parse(plannerData);
        const migrated = parsed.map((p) => ({
          ...p,
          showOnHome: p.showOnHome ?? false,
        }));
        setPlanners(migrated);
      }
      if (itemData) setItems(JSON.parse(itemData));
    } finally {
      setIsLoading(false);
    }
  }
```

- [ ] **Step 5: Add `getHomePlannerCount` helper**

Add after `getItemsForPlanner`:

```typescript
  const getHomePlannerCount = useCallback(
    () => planners.filter((p) => p.showOnHome).length,
    [planners],
  );
```

- [ ] **Step 6: Expose `getHomePlannerCount` in provider value**

Add `getHomePlannerCount` to the `<PlannerContext.Provider value={{...}}>` object.

- [ ] **Step 7: Commit**

```bash
git add src/context/PlannerContext.tsx
git commit -m "feat: add showOnHome and deadline fields to Planner model"
```

---

### Task 3: Update planner form in Profile screen (deadline + showOnHome)

**Files:**
- Modify: `app/(tabs)/profile.tsx`

- [ ] **Step 1: Add new state variables for the planner form**

After the existing planner state variables (line ~225), add:

```typescript
  const [plannerDeadline, setPlannerDeadline] = useState<string | undefined>(undefined);
  const [plannerShowOnHome, setPlannerShowOnHome] = useState(false);
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [deadlineYear, setDeadlineYear] = useState(new Date().getFullYear());
  const [deadlineMonth, setDeadlineMonth] = useState(new Date().getMonth());
  const [deadlineDay, setDeadlineDay] = useState<number | null>(null);
```

- [ ] **Step 2: Update `openPlannerForm` to populate new fields**

Update the `openPlannerForm` function (line ~583) to set deadline and showOnHome:

```typescript
  function openPlannerForm(planner?: Planner) {
    if (planner) {
      setEditingPlanner(planner);
      setPlannerNameInput(planner.name);
      const idx = PLANNER_ICONS.findIndex((o) => o.icon === planner.icon);
      setPlannerIconIdx(idx >= 0 ? idx : 0);
      setPlannerShowOnHome(planner.showOnHome);
      if (planner.deadline) {
        const [y, m, d] = planner.deadline.split('-').map(Number);
        setDeadlineYear(y);
        setDeadlineMonth(m - 1);
        setDeadlineDay(d);
        setPlannerDeadline(planner.deadline);
      } else {
        setDeadlineYear(new Date().getFullYear());
        setDeadlineMonth(new Date().getMonth());
        setDeadlineDay(null);
        setPlannerDeadline(undefined);
      }
    } else {
      setEditingPlanner(null);
      setPlannerNameInput('');
      setPlannerIconIdx(0);
      setPlannerShowOnHome(false);
      setPlannerDeadline(undefined);
      setDeadlineYear(new Date().getFullYear());
      setDeadlineMonth(new Date().getMonth());
      setDeadlineDay(null);
    }
    setShowDeadlinePicker(false);
    setPlannerFormMode('form');
  }
```

- [ ] **Step 3: Update `handleSavePlanner` to include new fields**

Update `handleSavePlanner` (line ~602) to pass `showOnHome` and `deadline`:

```typescript
  async function handleSavePlanner() {
    if (!plannerNameInput.trim()) return;
    const iconOpt = PLANNER_ICONS[plannerIconIdx];
    if (editingPlanner) {
      await updatePlannerCtx(editingPlanner.id, {
        name: plannerNameInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
        showOnHome: plannerShowOnHome,
        deadline: plannerDeadline,
      });
      const updated = {
        ...editingPlanner,
        name: plannerNameInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
        showOnHome: plannerShowOnHome,
        deadline: plannerDeadline,
      };
      if (selectedPlanner?.id === editingPlanner.id) {
        setSelectedPlanner(updated);
      }
      setPlannerFormMode('detail');
    } else {
      await addPlannerCtx({
        name: plannerNameInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
        showOnHome: plannerShowOnHome,
        deadline: plannerDeadline,
      });
      setPlannerFormMode('list');
    }
  }
```

- [ ] **Step 4: Add `getHomePlannerCount` to the usePlanner destructure**

At the top of the component where `usePlanner()` is destructured, add `getHomePlannerCount`:

```typescript
  const { planners, ..., getHomePlannerCount } = usePlanner();
```

- [ ] **Step 5: Add deadline picker and showOnHome toggle to planner form UI**

In the planner form JSX (`plannerFormMode === 'form'`, around line 2270), after the icon picker `</ScrollView>` and before the save button, add:

```tsx
                {/* Deadline */}
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('plannerDeadline')}</Text>
                <TouchableOpacity
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                  onPress={() => setShowDeadlinePicker(!showDeadlinePicker)}
                >
                  <Text style={{ color: plannerDeadline ? c.onSurface : c.onSurfaceVariant, fontSize: 15 }}>
                    {plannerDeadline
                      ? `${String(deadlineDay).padStart(2, '0')}/${String(deadlineMonth + 1).padStart(2, '0')}/${deadlineYear}`
                      : t('plannerDeadlinePlaceholder')}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {plannerDeadline && (
                      <TouchableOpacity onPress={() => { setPlannerDeadline(undefined); setDeadlineDay(null); }}>
                        <Ionicons name="close-circle" size={20} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    )}
                    <Ionicons name={showDeadlinePicker ? 'chevron-up' : 'calendar-outline'} size={18} color={c.onSurfaceVariant} />
                  </View>
                </TouchableOpacity>

                {showDeadlinePicker && (
                  <View style={[styles.datePickerWrap || { padding: 12, borderRadius: 12, marginTop: 8 }, { backgroundColor: c.surfaceContainerLow }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <TouchableOpacity onPress={() => {
                        if (deadlineMonth === 0) { setDeadlineMonth(11); setDeadlineYear(deadlineYear - 1); }
                        else setDeadlineMonth(deadlineMonth - 1);
                      }}>
                        <Ionicons name="chevron-back" size={20} color={c.onSurface} />
                      </TouchableOpacity>
                      <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '600' }}>
                        {new Date(deadlineYear, deadlineMonth).toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US', { month: 'long' })} {deadlineYear}
                      </Text>
                      <TouchableOpacity onPress={() => {
                        if (deadlineMonth === 11) { setDeadlineMonth(0); setDeadlineYear(deadlineYear + 1); }
                        else setDeadlineMonth(deadlineMonth + 1);
                      }}>
                        <Ionicons name="chevron-forward" size={20} color={c.onSurface} />
                      </TouchableOpacity>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                      {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                        <Text key={i} style={{ width: '14.28%', textAlign: 'center', color: c.onSurfaceVariant, fontSize: 12, marginBottom: 4 }}>{d}</Text>
                      ))}
                      {(() => {
                        const firstDay = new Date(deadlineYear, deadlineMonth, 1).getDay();
                        const daysInMonth = new Date(deadlineYear, deadlineMonth + 1, 0).getDate();
                        const cells: (number | null)[] = [];
                        for (let i = 0; i < firstDay; i++) cells.push(null);
                        for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                        return cells.map((d, i) => (
                          <TouchableOpacity
                            key={i}
                            style={{ width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center' }}
                            disabled={!d}
                            onPress={() => {
                              if (d) {
                                setDeadlineDay(d);
                                const iso = `${deadlineYear}-${String(deadlineMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                                setPlannerDeadline(iso);
                                setShowDeadlinePicker(false);
                              }
                            }}
                          >
                            {d ? (
                              <View style={[
                                { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
                                d === deadlineDay && { backgroundColor: c.primary },
                              ]}>
                                <Text style={[{ color: c.onSurface, fontSize: 14 }, d === deadlineDay && { color: '#fff', fontWeight: '600' }]}>{d}</Text>
                              </View>
                            ) : null}
                          </TouchableOpacity>
                        ));
                      })()}
                    </View>
                  </View>
                )}

                {/* Show on Home toggle */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.lg }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant, marginBottom: 0 }]}>{t('showOnHomeToggle')}</Text>
                    {!plannerShowOnHome && getHomePlannerCount() >= 2 && (
                      <Text style={{ color: c.expenseRed, fontSize: 12, marginTop: 2 }}>{t('maxPlannersOnHome')}</Text>
                    )}
                  </View>
                  <Switch
                    value={plannerShowOnHome}
                    onValueChange={(val) => {
                      if (val && getHomePlannerCount() >= 2 && !(editingPlanner?.showOnHome)) return;
                      setPlannerShowOnHome(val);
                    }}
                    disabled={!plannerShowOnHome && getHomePlannerCount() >= 2 && !(editingPlanner?.showOnHome)}
                    trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                    thumbColor={plannerShowOnHome ? c.primary : c.onSurfaceVariant}
                  />
                </View>
```

- [ ] **Step 6: Add home icon indicator to planner list view**

In the planner list view (`plannerFormMode === 'list'`, around line 2244), after the `debtorInfo` View and before the chevron icon, add a home indicator:

```tsx
                        {planner.showOnHome && (
                          <Ionicons name="home" size={14} color={c.primary} style={{ marginRight: 8 }} />
                        )}
```

Also in the list, show deadline as extra subtitle if set. After the `itemsPaid` text:

```tsx
                          {planner.deadline && (
                            <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                              {t('plannerDeadline')}: {planner.deadline.split('-').reverse().join('/')}
                            </Text>
                          )}
```

- [ ] **Step 7: Commit**

```bash
git add app/(tabs)/profile.tsx
git commit -m "feat: add deadline picker and showOnHome toggle to planner form"
```

---

### Task 4: Update Home screen to filter planners and show deadline/overdue

**Files:**
- Modify: `app/(tabs)/index.tsx`

- [ ] **Step 1: Update `renderPlanner` to filter by `showOnHome`**

Replace the current `renderPlanner` function (lines 504-546) with:

```typescript
  function renderPlanner() {
    const homePlanners = planners.filter((p) => p.showOnHome);
    if (homePlanners.length === 0) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="clipboard-outline" size={24} color={c.primary} />
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('planner')}</Text>
          </View>
        </View>
        {homePlanners.map((planner) => {
          const estimated = getPlannerEstimated(planner.id);
          const actual = getPlannerActual(planner.id);
          const paidCount = getPlannerPaidCount(planner.id);
          const itemCount = getPlannerItemCount(planner.id);
          const progress = itemCount > 0 ? Math.round((paidCount / itemCount) * 100) : 0;
          const isOverdue = planner.deadline && new Date(planner.deadline + 'T00:00:00') < today && paidCount < itemCount;
          return (
            <GlassCard key={planner.id} style={styles.goalCard}>
              <View style={styles.goalHeader}>
                <View style={[styles.sectionItemIcon, { backgroundColor: planner.iconBg }]}>
                  <Ionicons name={planner.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.goalName, { color: c.onSurface }]}>{planner.name}</Text>
                  <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                    <LinearGradient
                      colors={[c.gradient.start, c.gradient.end]}
                      style={[styles.progressBarFill, { width: `${progress}%` }]}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    />
                  </View>
                  {planner.deadline && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Ionicons name="calendar-outline" size={12} color={isOverdue ? c.expenseRed : c.onSurfaceVariant} />
                      <Text style={[styles.goalAmounts, { color: isOverdue ? c.expenseRed : c.onSurfaceVariant, marginLeft: 4 }]}>
                        {planner.deadline.split('-').reverse().join('/')}
                      </Text>
                      {isOverdue && (
                        <View style={{ backgroundColor: c.expenseRed, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 6 }}>
                          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{t('overdue')}</Text>
                        </View>
                      )}
                    </View>
                  )}
                  <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                    R$ {actual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R$ {estimated.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
                <Text style={[styles.goalPercent, { color: c.primary }]}>{paidCount}/{itemCount}</Text>
              </View>
            </GlassCard>
          );
        })}
      </View>
    );
  }
```

- [ ] **Step 2: Make planner section always visible in section config**

The planner section should always be in the visible sections list (since visibility is now per-planner, not a global toggle). Add `'planner'` to the `ALWAYS_VISIBLE` array:

```typescript
  const ALWAYS_VISIBLE = ['balance', 'incomeExpenses', 'forecast', 'analysis', 'planner'];
```

This way, `renderPlanner` itself handles returning `null` when no planners have `showOnHome: true`.

- [ ] **Step 3: Commit**

```bash
git add app/(tabs)/index.tsx
git commit -m "feat: filter home planners by showOnHome and add deadline/overdue badge"
```

---

### Task 5: Remove global planner toggle from home settings

**Files:**
- Modify: `app/(tabs)/profile.tsx`

- [ ] **Step 1: Remove the showPlannerHome toggle from home settings modal**

In the home settings modal (around line 2570-2578), remove the entire toggle block for planner:

```tsx
            {/* REMOVE THIS BLOCK */}
            <View style={styles.toggleItem}>
              <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showPlannerHome')}</Text>
              <Switch
                value={homeVisibleSections.planner !== false}
                onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, planner: val })}
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={homeVisibleSections.planner !== false ? c.primary : c.onSurfaceVariant}
              />
            </View>
```

Delete the above block entirely.

- [ ] **Step 2: Commit**

```bash
git add app/(tabs)/profile.tsx
git commit -m "feat: remove global planner toggle from home settings"
```

---

### Task 6: Create GitHub issue

- [ ] **Step 1: Create GitHub issue for this feature**

```bash
gh issue create --title "feat: planner home visibility toggle, deadline and overdue badge" --body "## Description

Add per-planner home visibility control (max 2 cards on home), optional deadline date, and overdue badge.

## Changes

- Add \`showOnHome\` (boolean) and \`deadline\` (optional ISO date) to Planner model
- Planner form gets deadline date picker and Show on Home toggle (max 2 validation)
- Home screen filters planners by \`showOnHome\`, shows deadline date and red Overdue badge
- Remove global planner toggle from home settings
- Data migration for existing planners (default \`showOnHome: false\`)

## Files

- \`src/context/PlannerContext.tsx\`
- \`src/i18n/en.ts\` + \`pt.ts\`
- \`app/(tabs)/index.tsx\`
- \`app/(tabs)/profile.tsx\`
"
```

- [ ] **Step 2: Commit plan document**

```bash
git add docs/superpowers/plans/2026-04-02-planner-priority-visibility-deadline.md
git commit -m "docs: add planner visibility and deadline implementation plan"
```
