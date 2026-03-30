# Flow Finance - Claude Code Instructions

## Project Overview

**Flow** is a personal finance app built with React Native + Expo (SDK 54), using Expo Router for file-based navigation. The app supports bilingual (pt/en), light/dark themes, and features transaction management, savings goals, and credit card tracking.

## Tech Stack

- **Framework:** React Native 0.81 + Expo ~54 (New Architecture enabled)
- **Routing:** expo-router ~6 (file-based, tabs layout)
- **Language:** TypeScript (strict mode)
- **State:** React Context API + AsyncStorage for persistence
- **Styling:** StyleSheet API with custom theme system (glassmorphism)
- **i18n:** i18n-js 4 + expo-localization
- **Icons:** @expo/vector-icons (Ionicons)

## Project Structure

```
app/                    # Expo Router screens (file-based routing)
  _layout.tsx           # Root layout with providers
  index.tsx             # Login screen
  (tabs)/               # Tab navigation group
    _layout.tsx         # Tab config (Home, Calendar, Profile)
    index.tsx           # Home/dashboard
    calendar.tsx        # Calendar & transactions
    profile.tsx         # Profile & settings
src/
  components/           # Reusable UI components
  constants/theme.ts    # Design tokens (colors, spacing, fonts)
  context/              # React Context providers (User, Transaction, Savings, Card)
  hooks/                # Custom hooks
  i18n/                 # Translations (pt.ts, en.ts)
scripts/                # Build/generation scripts
assets/                 # App icons and splash screen
```

## Coding Rules

### General
- Write all code in **TypeScript** with strict types
- Use **functional components** with hooks only (no class components)
- Keep files under 300 lines when possible; split large screens into sub-components
- Use absolute imports from `src/` when referencing shared code

### Styling
- Use the theme system from `src/constants/theme.ts` — never hardcode colors
- Access current theme via `useThemeColors()` hook
- Follow the glassmorphism pattern using `GlassCard` component
- All spacing, border radius, and font sizes must come from theme constants

### State Management
- Use existing Context providers for data (User, Transaction, Savings, Card)
- All persistent data goes through AsyncStorage with prefix `@flow_`
- New global state needs a new Context in `src/context/`
- Keep local UI state in component `useState`

### Navigation
- New screens go in `app/` following Expo Router file conventions
- Tab screens go in `app/(tabs)/`
- Modal/stack screens go in `app/` root or grouped layouts

### Internationalization
- **All user-facing text** must use translation keys via `useTranslation()` hook
- Add keys to both `src/i18n/pt.ts` and `src/i18n/en.ts`
- Never hardcode Portuguese or English strings in components

### Naming Conventions
- Components: `PascalCase` (files and exports)
- Hooks: `useCamelCase`
- Context files: `PascalCaseContext.tsx`
- Constants: `camelCase` for objects, `UPPER_SNAKE_CASE` for env-like values
- Translation keys: `dot.separated.path`

## Commands

```bash
npm start               # Start dev server (port 8082, cache limpo)
npm run android         # Build and run Android (dev)
npm run web             # Start web version
npm run build:apk       # Gerar APK release local
```

## Do NOT

- Do not install new dependencies without explicit approval
- Do not modify `app.json` unless changing app config is required
- Do not create `.env` files without guidance on what secrets to include
- Do not change the AsyncStorage key prefix (`@flow_`)
- Do not break the existing Context provider hierarchy in `_layout.tsx`
- Do not add console.log statements — remove them before finishing
- Do not use inline styles when theme constants exist for the same value
- **Never** add `Co-Authored-By` or any Claude/AI co-author attribution in commits, branches, GitHub Projects, issues, PRs, or any other git/GitHub artifact
