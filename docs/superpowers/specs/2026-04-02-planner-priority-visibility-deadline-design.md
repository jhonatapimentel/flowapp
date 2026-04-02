# Planner — Priority, Home Visibility & Deadline

## Summary

Enhance the Planner feature with individual home visibility control (max 2 planners on home), optional deadline per planner, and an "Overdue" badge when deadline passes without full completion.

## Data Model Changes

Add to `Planner` interface in `src/context/PlannerContext.tsx`:

```typescript
interface Planner {
  id: string;
  name: string;
  icon: string;
  iconBg: string;
  showOnHome: boolean;    // NEW — default false
  deadline?: string;      // NEW — ISO date string, optional
}
```

- `showOnHome`: controls whether this planner card appears on the home screen. Max 2 planners can have `showOnHome: true` at any time.
- `deadline`: optional due date for completing the planner. Stored as ISO date string (YYYY-MM-DD).

### Validation

- `addPlanner` / `updatePlanner`: when setting `showOnHome: true`, count existing planners with `showOnHome: true`. If already 2, reject or return early.
- Provide a helper: `getHomePlannerCount(): number`.

### Migration

Existing planners get `showOnHome: false` by default. No deadline. The old global toggle `homeVisibleSections.planner` is removed — visibility is now per-planner. The Planner section on home renders if any planner has `showOnHome: true`.

## Home Screen Changes (`app/(tabs)/index.tsx`)

### Filtering

Replace current logic that renders all planners:
- Filter: `planners.filter(p => p.showOnHome)`
- Max 2 cards rendered.

### Card rendering

Each planner card keeps existing layout (icon, name, progress bar, amounts, paid count) with additions:

- **Deadline row:** Below the progress bar, show deadline date formatted in locale format (e.g., "02/04/2026"). Only shown if `deadline` is set.
- **Overdue badge:** If `deadline` is set, `deadline < today`, and `paidCount < itemCount`: show a red badge with text "Atrasado" / "Overdue" next to the deadline date.

### Section visibility

- Remove dependency on `homeVisibleSections.planner` toggle.
- Section renders if `planners.some(p => p.showOnHome)` is true.
- Section still participates in drag-to-reorder.

## Profile Screen Changes (`app/(tabs)/profile.tsx`)

### Planner list view (`plannerFormMode === 'list'`)

- Show a small home icon indicator on planners that have `showOnHome: true`.
- Show deadline as secondary text if set (formatted date).

### Planner form view (`plannerFormMode === 'form'`)

Add two new fields below the icon picker:

1. **Deadline field:** Date picker button. Shows selected date or placeholder text. Clear button to remove deadline. Use `@react-native-community/datetimepicker` (already in project or needs check).
2. **Show on Home toggle:** `<Switch>` with label. If 2 planners already have `showOnHome: true` and this planner is not one of them, disable the switch and show warning text below: "Maximum of 2 plans on home screen" / "Maximo de 2 planejamentos na tela inicial".

### Remove global toggle

Remove the "Show Planner on Home" switch from the Home Screen settings modal (the one controlled by `homeVisibleSections.planner`).

## Translation Keys

### English (`src/i18n/en.ts`)

```
plannerDeadline: 'Deadline',
plannerDeadlinePlaceholder: 'No deadline set',
showOnHomeToggle: 'Show on Home Screen',
maxPlannersOnHome: 'Maximum of 2 plans on home screen',
overdue: 'Overdue',
```

### Portuguese (`src/i18n/pt.ts`)

```
plannerDeadline: 'Data limite',
plannerDeadlinePlaceholder: 'Sem data limite',
showOnHomeToggle: 'Mostrar na Tela Inicial',
maxPlannersOnHome: 'Maximo de 2 planejamentos na tela inicial',
overdue: 'Atrasado',
```

## Files to Modify

1. **`src/context/PlannerContext.tsx`** — Add `showOnHome` and `deadline` to `Planner` interface, update `addPlanner`/`updatePlanner` with max-2 validation, add `getHomePlannerCount()` helper, migrate existing data.
2. **`src/i18n/en.ts`** — Add new translation keys.
3. **`src/i18n/pt.ts`** — Add new translation keys.
4. **`app/(tabs)/index.tsx`** — Filter planners by `showOnHome`, render deadline + overdue badge, remove `homeVisibleSections.planner` dependency.
5. **`app/(tabs)/profile.tsx`** — Add deadline picker and showOnHome toggle to planner form, show indicators on list, remove global planner toggle from home settings.

## Out of Scope

- Priority levels (alta/media/baixa) — not needed, home visibility is the priority signal.
- Notifications or reminders for approaching deadlines.
- Item-level deadlines.
