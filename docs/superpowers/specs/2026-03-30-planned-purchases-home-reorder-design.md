# Design: Compras Planejadas + Reordenacao da Home

**Data:** 2026-03-30
**Status:** Aprovado

## Resumo

Duas novas features para o Flow Finance:

1. **Compras Planejadas** — CRUD para cadastrar compras futuras com depositos parciais. Depositos geram transacoes de despesa automaticamente. Acessivel via Profile.
2. **Reordenacao e visibilidade da Home** — Todos os cards da Home sao reordenaveis com long press + drag. Cofrinhos, Devedores e Compras Planejadas podem ser exibidos/ocultados na Home via toggles no Profile.

---

## 1. Modelo de Dados

### PlannedPurchase

```typescript
interface PlannedPurchase {
  id: string;
  name: string;
  targetAmount: number;
  description: string;
  date: string;            // "YYYY-MM-DD"
  icon: string;
  iconBg: string;
}
```

### PlannedPurchaseDeposit

```typescript
interface PlannedPurchaseDeposit {
  id: string;
  purchaseId: string;
  amount: number;
  date: string;
  note: string;
}
```

**Campos derivados (calculados, nao armazenados):**
- `depositedAmount` = soma dos depositos
- `remainingAmount` = targetAmount - depositedAmount
- `isReady` = remainingAmount <= 0

### Alteracoes no UserContext

```typescript
homeVisibleSections: Record<string, boolean>;
setHomeVisibleSections: (sections: Record<string, boolean>) => Promise<void>;
homeSectionOrder: string[];
setHomeSectionOrder: (order: string[]) => Promise<void>;
```

**Section IDs:**

| ID | Secao |
|----|-------|
| `balance` | Saldo Total |
| `incomeExpenses` | Receitas/Despesas mini-cards |
| `forecast` | Previsao |
| `analysis` | Analise de Gastos |
| `savings` | Cofrinhos |
| `debtors` | Devedores |
| `purchases` | Compras Planejadas |

**Defaults:**
- Todas as secoes visiveis
- Ordem: balance, incomeExpenses, forecast, analysis, savings, debtors, purchases
- Apenas savings, debtors e purchases tem toggle de visibilidade
- Os demais sempre aparecem mas participam da reordenacao

---

## 2. Contexts e AsyncStorage

### PlannedPurchaseContext

**Arquivo:** `src/context/PlannedPurchaseContext.tsx`

**AsyncStorage keys:**
- `@flow_planned_purchases` — `PlannedPurchase[]`
- `@flow_planned_purchase_deposits` — `PlannedPurchaseDeposit[]`

**Interface:**

```typescript
interface PlannedPurchaseContextType {
  purchases: PlannedPurchase[];
  deposits: PlannedPurchaseDeposit[];
  isLoading: boolean;

  addPurchase(purchase: Omit<PlannedPurchase, 'id'>): Promise<void>;
  updatePurchase(id: string, data: Partial<Omit<PlannedPurchase, 'id'>>): Promise<void>;
  deletePurchase(id: string): Promise<void>;

  addDeposit(deposit: Omit<PlannedPurchaseDeposit, 'id'>, transactionName?: string): Promise<void>;
  deleteDeposit(id: string): Promise<void>;

  getDepositedAmount(purchaseId: string): number;
  getRemainingAmount(purchaseId: string): number;
  isReady(purchaseId: string): boolean;
  getDepositsForPurchase(purchaseId: string): PlannedPurchaseDeposit[];
}
```

**Comportamento de `addDeposit`:**
- Salva o deposito em `@flow_planned_purchase_deposits`
- Chama `TransactionContext.addTransaction()` com:
  - `name`: transactionName (passado pelo caller com `t()`)
  - `amount`: valor negativo (despesa)
  - `icon`: `"cart-outline"`
  - `iconBg`: `"#e8f5e9"`
  - `confirmed`: `true`
  - `recurrence`: `"none"`

### Alteracoes no UserContext

**Novas AsyncStorage keys:**
- `@flow_home_visible_sections` — `Record<string, boolean>`
- `@flow_home_section_order` — `string[]`

**Defaults:**
```typescript
const DEFAULT_VISIBLE: Record<string, boolean> = {
  savings: true,
  debtors: true,
  purchases: true,
};

const DEFAULT_ORDER: string[] = [
  'balance', 'incomeExpenses', 'forecast', 'analysis', 'savings', 'debtors', 'purchases',
];
```

### Hierarquia de Providers atualizada

```
UserProvider
  └─ TagProvider
      └─ TransactionProvider
          └─ SavingsProvider
              └─ CardProvider
                  └─ DebtorProvider
                      └─ PlannedPurchaseProvider  ← novo
                          └─ ThemedApp
```

---

## 3. Telas e Navegacao

### Home Screen — Reordenacao com Drag

- Long press em qualquer card ativa o modo drag
- O card se eleva visualmente (shadow/scale) e pode ser arrastado para cima/baixo
- Ao soltar, a nova ordem e salva em `homeSectionOrder` via UserContext
- Cada secao renderizada dinamicamente a partir de `homeSectionOrder`
- Componente wrapper `DraggableSection` usa `react-native-gesture-handler` (LongPressGestureHandler + PanGestureHandler) + `react-native-reanimated` para animacao

### Home Screen — Secoes condicionais

- Savings, debtors e purchases so renderizam se `homeVisibleSections[id]` for `true`
- balance, incomeExpenses, forecast, analysis sempre renderizam

### Home Screen — Novas Secoes

**Devedores (se visivel):**
- GlassCard com titulo "Devedores"
- Lista de devedores com icone, nome, barra de progresso, valor restante
- Botao "Registrar Pagamento" em cada card
- Modal de pagamento rapido (valor + nota)

**Compras Planejadas (se visivel):**
- GlassCard com titulo "Compras Planejadas"
- Lista de compras com icone, nome, barra de progresso, valor restante
- Badge "Pronto para comprar" quando `isReady`
- Botao "Depositar" em cada card
- Modal de deposito rapido (valor + nota)

### Profile Screen

**Nova secao "Compras Planejadas":**
- SettingItem com icone `"bag-outline"`
- Modal com 4 views: list, form, detail, deposit (mesmo padrao de Devedores)

**Novos toggles "Tela Inicial":**
- SettingItem com icone `"home-outline"`
- 3 switches: Cofrinhos, Devedores, Compras Planejadas

### Mapa de navegacao

```
Home Screen
  ├─ [reordenavel] Saldo Total
  ├─ [reordenavel] Receitas/Despesas
  ├─ [reordenavel] Previsao
  ├─ [reordenavel] Analise de Gastos
  ├─ [reordenavel] Cofrinhos (toggle)
  │    └─ Modal: Depositar
  ├─ [reordenavel] Devedores (toggle)
  │    └─ Modal: Registrar Pagamento
  └─ [reordenavel] Compras Planejadas (toggle)
       └─ Modal: Depositar

Profile Screen
  ├─ [existente] Metas de Economia
  ├─ [existente] Cartoes de Credito
  ├─ [existente] Tags
  ├─ [existente] Devedores
  ├─ [novo] Compras Planejadas
  │    ├─ Modal: Adicionar/Editar
  │    └─ Modal: Detalhes
  │         └─ Modal: Depositar
  └─ [novo] Tela Inicial (toggles de visibilidade)
```

---

## 4. i18n

### Compras Planejadas

| Chave | PT | EN |
|-------|----|----|
| `plannedPurchases` | Compras Planejadas | Planned Purchases |
| `plannedPurchasesDesc` | Gerenciar compras planejadas | Manage planned purchases |
| `addPurchase` | Adicionar Compra | Add Purchase |
| `editPurchase` | Editar Compra | Edit Purchase |
| `purchaseName` | Nome da compra | Purchase name |
| `purchaseNamePlaceholder` | ex: TV 70 polegadas | e.g., 70" TV |
| `targetValue` | Valor alvo | Target value |
| `depositedAmount` | Valor depositado | Deposited amount |
| `readyToBuy` | Pronto para comprar | Ready to buy |
| `registerDeposit` | Registrar Deposito | Register Deposit |
| `depositNote` | Observacao | Note |
| `depositNotePlaceholder` | ex: Deposito mensal | e.g., Monthly deposit |
| `depositHistory` | Historico de Depositos | Deposit History |
| `noPurchases` | Nenhuma compra planejada | No planned purchases |
| `noDeposits` | Nenhum deposito registrado | No deposits registered |
| `deletePurchase` | Excluir compra | Delete purchase |
| `confirmDeletePurchase` | Tem certeza que deseja excluir esta compra e todos os seus depositos? | Are you sure you want to delete this purchase and all deposits? |
| `depositExceedsTarget` | O valor excede o valor restante | Amount exceeds remaining value |
| `purchaseDeposit` | Deposito - %{name} | Deposit - %{name} |
| `managePurchases` | Gerenciar Compras | Manage Purchases |

### Home e Visibilidade

| Chave | PT | EN |
|-------|----|----|
| `homeScreen` | Tela Inicial | Home Screen |
| `homeScreenDesc` | Personalizar secoes da tela inicial | Customize home screen sections |
| `showSavingsHome` | Mostrar Cofrinhos no Inicio | Show Savings on Home |
| `showDebtorsHome` | Mostrar Devedores no Inicio | Show Debtors on Home |
| `showPurchasesHome` | Mostrar Compras Planejadas no Inicio | Show Planned Purchases on Home |

---

## Decisoes de Design

1. **PlannedPurchaseContext separado** — segue o padrao de DebtorContext, mantendo responsabilidades isoladas.
2. **Deposito gera transacao de despesa** — dinheiro sai do fluxo para a reserva da compra planejada.
3. **Badge "Pronto para comprar"** — usuario decide manualmente quando marcar como concluida (nao auto-completa).
4. **Reordenacao de TODOS os cards** — long press + drag via gesture-handler + reanimated (ja instalados).
5. **Visibilidade apenas para secoes opcionais** — savings, debtors, purchases. As 4 secoes fixas (balance, incomeExpenses, forecast, analysis) sempre aparecem.
6. **Ordem salva no UserContext** — persistida em AsyncStorage, aplicada na renderizacao dinamica da Home.
