# Planner Feature — Design Spec

## Overview

The Planner is a budget planning feature for events/trips/projects. Users create a **Planner** (parent card) containing multiple **PlannerItems** (child cards) with estimated costs. The parent card displays the sum of all children. Items can be marked as paid with the actual amount spent, optionally creating a transaction.

Coexists alongside the existing Planned Purchases feature — they are independent.

## Data Model

### Planner (parent)

```typescript
interface Planner {
  id: string;              // Date.now().toString()
  name: string;            // e.g., "Beach Trip"
  icon: string;            // e.g., "airplane-outline"
  iconBg: string;          // e.g., "#e3f2fd"
}
```

### PlannerItem (child)

```typescript
interface PlannerItem {
  id: string;              // Date.now().toString()
  plannerId: string;       // references parent Planner
  name: string;            // e.g., "Hotel"
  estimatedAmount: number; // estimated cost
  actualAmount?: number;   // actual cost (set when paid)
  isPaid: boolean;         // whether the expense was realized
  createdTransaction: boolean; // whether a transaction was created in the app
  note?: string;           // optional note
}
```

### Computed Properties

| Function | Description |
|----------|-------------|
| `getEstimatedTotal(plannerId)` | Sum of `estimatedAmount` for all items |
| `getActualTotal(plannerId)` | Sum of `actualAmount` for paid items |
| `getPaidCount(plannerId)` | Count of items where `isPaid === true` |
| `getItemCount(plannerId)` | Total item count for a planner |

## Persistence

- `@flow_planners` — array of Planner objects
- `@flow_planner_items` — array of PlannerItem objects
- Follows existing pattern: load on mount, persist on every mutation

## Context API — PlannerContext

### Operations

| Operation | Description |
|-----------|-------------|
| `addPlanner(planner)` | Create a new planner |
| `updatePlanner(planner)` | Edit planner name/icon |
| `deletePlanner(id)` | Delete planner + cascade delete all child items |
| `addItem(item)` | Add item to a planner |
| `updateItem(item)` | Edit item (name, amounts, status) |
| `deleteItem(id)` | Delete a single item |
| `markAsPaid(itemId, actualAmount, createTransaction)` | Mark item as paid, set actual amount, optionally create expense transaction |

### Transaction Creation (when user opts in)

- Type: expense (negative amount)
- Name: `"Planner - %{name}"` (item name via i18n interpolation)
- Icon: `'clipboard-outline'`
- Background: `'#e8eaf6'`

## UI Flow

### Profile Integration

New `SettingItem` in the profile screen labeled "Planner" / "Planejador", positioned between "Planned Purchases" and "Home Screen", with icon `clipboard-outline`.

### Modal Navigation (4 modes)

```
list → form       (create/edit planner)
list → detail     (view planner and its items)
detail → itemForm (create/edit item)
detail → payForm  (mark item as paid)
```

### List Mode

- Displays all planners in a scrollable list
- Each row shows: icon, name, estimated total, "X of Y items paid"
- (+) button to create a new planner
- Edit/delete via alert actions

### Detail Mode (inside a planner)

- Header: icon, name, estimated total vs actual total
- List of items showing: name, estimated amount, paid status
- Paid items show actual vs estimated (e.g., "Est: R$500 → Real: R$480")
- (+) button to add a new item

### Planner Form Mode

- Fields: name (text)
- Icon selection: predefined icon grid (same pattern as Planned Purchases — array of `{ icon, color, bg }`)
- Save/cancel actions

### Item Form Mode

- Fields: name (text), estimated amount (numeric)
- Optional note field
- Save/cancel actions

### Pay Form Mode

- Field: actual amount (pre-filled with estimated amount)
- Field: optional note
- Toggle: "Create transaction?" (switch, default off)
- Confirm button

## Home Screen Integration

- New section "Planner" / "Planejador" displayed on the Home screen
- Shows active planners as horizontal cards (same pattern as other sections)
- Visibility toggle in Profile > Home Screen settings (`showPlannerHome`)
- Added to the draggable sections system for reordering

## Files to Create/Modify

### New Files

- `src/context/PlannerContext.tsx` — context provider with CRUD + computed properties

### Modified Files

- `app/_layout.tsx` — wrap app with `PlannerProvider`
- `app/(tabs)/profile.tsx` — add Planner SettingItem + modal (list/form/detail/itemForm/payForm)
- `app/(tabs)/index.tsx` — add Planner section to Home screen + draggable sections
- `src/i18n/pt.ts` — add Portuguese translation keys
- `src/i18n/en.ts` — add English translation keys
- `src/context/UserContext.tsx` — add `showPlannerHome` preference (if visibility toggles live here)

## Translation Keys

```
planner, plannerDesc, addPlanner, editPlanner, deletePlanner, confirmDeletePlanner,
plannerName, plannerItems, estimatedAmount, actualAmount, estimatedTotal, actualTotal,
addItem, editItem, deleteItem, confirmDeleteItem, markAsPaid,
createTransaction, createTransactionDesc, itemsPaid, plannerTransaction,
showPlannerHome, noPlanners, noItems, paid, pending
```
