# Design: CRUD de Devedores + Tags nas Transacoes

**Data:** 2026-03-30
**Status:** Aprovado

## Resumo

Duas novas features para o Flow Finance:

1. **CRUD de Devedores** — gerenciar pessoas que devem dinheiro ao usuario, controlando pagamentos parciais. Pagamentos geram transacoes de income automaticamente.
2. **Tags nas Transacoes** — sistema de tags com cores (pre-definidas + custom) para categorizar transacoes. Multiplas tags por transacao.

---

## 1. Modelo de Dados

### Debtor

```typescript
interface Debtor {
  id: string;              // Date.now().toString()
  name: string;            // Nome do devedor
  totalAmount: number;     // Valor total da divida
  description: string;     // Descricao da divida
  date: string;            // Data da divida "YYYY-MM-DD"
  icon: string;            // Ionicons icon name
  iconBg: string;          // Cor de fundo do icone
}
```

### DebtorPayment

```typescript
interface DebtorPayment {
  id: string;              // Date.now().toString()
  debtorId: string;        // Referencia ao devedor
  amount: number;          // Valor do pagamento
  date: string;            // Data do pagamento "YYYY-MM-DD"
  note: string;            // Observacao opcional
}
```

**Campos derivados (calculados, nao armazenados):**
- `paidAmount` = soma de todos os payments do devedor
- `remainingAmount` = totalAmount - paidAmount
- `isSettled` = remainingAmount <= 0

### Tag

```typescript
interface Tag {
  id: string;              // Date.now().toString()
  name: string;            // Nome da tag ou chave i18n para pre-definidas (ex: "tag.food")
  color: string;           // Cor hex (ex: "#4CAF50")
  isDefault: boolean;      // true = pre-definida, false = criada pelo usuario
}
```

### Alteracao no Transaction existente

```typescript
// Adicionar ao interface Transaction:
tagIds?: string[];         // Array de IDs de tags associadas
```

### Tags pre-definidas iniciais

| Tag (chave i18n) | PT | EN | Cor |
|-------------------|----|----|-----|
| `tag.food` | Alimentacao | Food | `#4CAF50` |
| `tag.transport` | Transporte | Transport | `#2196F3` |
| `tag.leisure` | Lazer | Leisure | `#9C27B0` |
| `tag.health` | Saude | Health | `#F44336` |
| `tag.housing` | Moradia | Housing | `#FF9800` |
| `tag.education` | Educacao | Education | `#00BCD4` |
| `tag.shopping` | Compras | Shopping | `#E91E63` |
| `tag.work` | Trabalho | Work | `#607D8B` |

Tags pre-definidas armazenam a chave i18n no campo `name` e resolvem via `t()` no display.

---

## 2. Contexts e AsyncStorage

### DebtorContext

**Arquivo:** `src/context/DebtorContext.tsx`

**AsyncStorage keys:**
- `@flow_debtors` — `Debtor[]`
- `@flow_debtor_payments` — `DebtorPayment[]`

**Interface:**

```typescript
interface DebtorContextType {
  debtors: Debtor[];
  payments: DebtorPayment[];
  isLoading: boolean;

  // CRUD Devedor
  addDebtor(debtor: Omit<Debtor, 'id'>): Promise<void>;
  updateDebtor(id: string, data: Partial<Omit<Debtor, 'id'>>): Promise<void>;
  deleteDebtor(id: string): Promise<void>;  // remove devedor + seus pagamentos

  // Pagamentos
  addPayment(payment: Omit<DebtorPayment, 'id'>): Promise<void>;
  deletePayment(id: string): Promise<void>;

  // Helpers
  getPaidAmount(debtorId: string): number;
  getRemainingAmount(debtorId: string): number;
  isSettled(debtorId: string): boolean;
  getPaymentsForDebtor(debtorId: string): DebtorPayment[];
}
```

**Comportamento de `addPayment`:**
- Salva o payment em `@flow_debtor_payments`
- Chama `TransactionContext.addTransaction()` com:
  - `name`: `t('debtorPayment', { name: debtorName })`  — "Pagamento - {nome}"
  - `amount`: valor positivo (income)
  - `icon`: `"cash-outline"`
  - `iconBg`: cor de income do tema
  - `confirmed`: `true`
  - `date`: data do pagamento
  - `recurrence`: `"none"`
  - `tagIds`: `[]`

### TagContext

**Arquivo:** `src/context/TagContext.tsx`

**AsyncStorage keys:**
- `@flow_tags` — `Tag[]`
- `@flow_tags_initialized` — flag booleana

**Interface:**

```typescript
interface TagContextType {
  tags: Tag[];
  isLoading: boolean;

  addTag(tag: Omit<Tag, 'id' | 'isDefault'>): Promise<void>;
  updateTag(id: string, data: Partial<Omit<Tag, 'id' | 'isDefault'>>): Promise<void>;
  deleteTag(id: string): Promise<void>;  // so permite deletar tags custom
  getTagsByIds(ids: string[]): Tag[];
}
```

**Inicializacao:** No primeiro load, se `@flow_tags_initialized` nao existir, insere as 8 tags pre-definidas e marca a flag.

### Hierarquia de Providers atualizada

```
UserProvider
  └─ TagProvider              ← novo
      └─ TransactionProvider
          └─ SavingsProvider
              └─ CardProvider
                  └─ DebtorProvider    ← novo (precisa de TransactionContext)
                      └─ ThemedApp
```

---

## 3. Telas e Navegacao

### Devedores (acesso via Profile)

**Secao no Profile:** `GlassCard` com lista de devedores mostrando:
- Icone + nome do devedor
- Barra de progresso (paidAmount / totalAmount)
- Valor restante
- Botao "+" para adicionar

**Modal Adicionar/Editar Devedor:**
- Campos: nome, valor total, descricao, data, icone
- Botoes: Salvar / Cancelar
- Modo edicao: botao deletar

**Modal Detalhes do Devedor (toque no devedor):**
- Header: nome, icone, valor total, barra de progresso, pago vs restante
- Lista de pagamentos (data, valor, nota) — swipeable para deletar
- Botao "Registrar Pagamento"
- Badge "Quitado" se `isSettled`

**Modal Registrar Pagamento:**
- Campos: valor, data (default: hoje), nota (opcional)
- Validacao: valor nao pode exceder `remainingAmount`
- Ao salvar: cria payment + gera transacao de income

### Tags nas Transacoes

**Formulario de transacao (Calendar screen):**
- Novo campo "Tags" abaixo dos existentes
- Tags selecionadas como badges coloridos
- Toque abre seletor com:
  - Lista de tags com checkbox
  - Campo para criar tag nova inline (texto + cor)

**Listagem de transacoes (Calendar + Home):**
- Tags exibidas como badges compactos abaixo do nome da transacao
- Formato: bolinha da cor + nome em fonte pequena

**Gerenciamento no Profile:**
- Nova secao "Tags" com `GlassCard`
- Lista de tags com cor e nome
- Custom: swipeable para editar/deletar
- Pre-definidas: so editar nome e cor, nao deletar
- Botao "+" para criar nova

### Mapa de navegacao

```
Profile Screen
  ├─ [existente] Metas de Economia
  ├─ [existente] Cartoes de Credito
  ├─ [novo] Devedores
  │    ├─ Modal: Adicionar/Editar Devedor
  │    └─ Modal: Detalhes do Devedor
  │         └─ Modal: Registrar Pagamento
  └─ [novo] Tags
       └─ Editar/Criar tag (inline ou modal)
```

---

## 4. i18n — Chaves de Traducao

### Devedores

| Chave | PT | EN |
|-------|----|----|
| `debtors` | Devedores | Debtors |
| `addDebtor` | Adicionar Devedor | Add Debtor |
| `editDebtor` | Editar Devedor | Edit Debtor |
| `debtorName` | Nome do devedor | Debtor name |
| `totalDebt` | Valor da divida | Debt amount |
| `remainingAmount` | Valor restante | Remaining amount |
| `paidAmount` | Valor pago | Paid amount |
| `settled` | Quitado | Settled |
| `registerPayment` | Registrar Pagamento | Register Payment |
| `paymentNote` | Observacao | Note |
| `paymentHistory` | Historico de Pagamentos | Payment History |
| `noDebtors` | Nenhum devedor cadastrado | No debtors registered |
| `noPayments` | Nenhum pagamento registrado | No payments registered |
| `deleteDebtor` | Excluir devedor | Delete debtor |
| `confirmDeleteDebtor` | Tem certeza que deseja excluir este devedor e todos os seus pagamentos? | Are you sure you want to delete this debtor and all payments? |
| `paymentExceedsDebt` | O valor excede a divida restante | Amount exceeds remaining debt |
| `debtorPayment` | Pagamento - %{name} | Payment - %{name} |

### Tags

| Chave | PT | EN |
|-------|----|----|
| `tags` | Tags | Tags |
| `addTag` | Adicionar Tag | Add Tag |
| `editTag` | Editar Tag | Edit Tag |
| `tagName` | Nome da tag | Tag name |
| `tagColor` | Cor | Color |
| `noTags` | Nenhuma tag cadastrada | No tags registered |
| `deleteTag` | Excluir tag | Delete tag |
| `confirmDeleteTag` | Tem certeza que deseja excluir esta tag? | Are you sure you want to delete this tag? |
| `cannotDeleteDefault` | Tags padrao nao podem ser excluidas | Default tags cannot be deleted |
| `selectTags` | Selecionar Tags | Select Tags |
| `createTag` | Criar nova tag | Create new tag |

### Tags pre-definidas

| Chave | PT | EN |
|-------|----|----|
| `tag.food` | Alimentacao | Food |
| `tag.transport` | Transporte | Transport |
| `tag.leisure` | Lazer | Leisure |
| `tag.health` | Saude | Health |
| `tag.housing` | Moradia | Housing |
| `tag.education` | Educacao | Education |
| `tag.shopping` | Compras | Shopping |
| `tag.work` | Trabalho | Work |

---

## Decisoes de Design

1. **DebtorContext separado** — segue o padrao de SavingsContext e CardContext, mantendo responsabilidades isoladas.
2. **TagContext separado** — evita duplicacao de dados de tags dentro de cada transacao; permite gerenciamento centralizado.
3. **Tags pre-definidas com chave i18n** — nomes exibidos no idioma correto sem duplicar strings.
4. **Pagamento gera transacao automaticamente** — integra o fluxo de devedores com o balanco financeiro geral.
5. **Acesso via Profile** — consistente com Cards e Savings, nao adiciona complexidade ao tab bar.
6. **Campos derivados calculados** — `paidAmount`, `remainingAmount`, `isSettled` nao sao armazenados, evitando inconsistencia de dados.
