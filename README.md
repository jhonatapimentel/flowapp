# 💰 Flow Finance

App mobile de **controle de finanças pessoais**, feito com React Native + Expo. Transações, metas de economia, cartões, devedores e planejamento de gastos em um só lugar, com tema claro/escuro e interface em português e inglês.

![React Native](https://img.shields.io/badge/React_Native-0.81-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-SDK_54-000020?style=flat-square&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Status](https://img.shields.io/badge/status-em_desenvolvimento-F5A623?style=flat-square)

---

## ✨ Funcionalidades

- **Dashboard** com resumo do mês, gráfico de rosca por categoria e seções que você reordena arrastando
- **Transações** de entrada e saída, com **tags** e visualização em **calendário**
- **Metas de economia** (cofrinhos) com acompanhamento do progresso
- **Cartões de crédito** com limite, dia de fechamento e vencimento da fatura
- **Devedores**: quem te deve dinheiro, com pagamentos parciais que viram receita automaticamente
- **Compras planejadas**: guarde dinheiro aos poucos para uma compra futura
- **Planner** de eventos, viagens e projetos: itens com custo estimado, prazo, prioridade e selo de *atrasado*
- **Tema claro e escuro** com visual *glassmorphism*
- **Português e inglês**, detectado pelo idioma do aparelho
- **Offline**: todos os dados ficam salvos no próprio aparelho

## 🛠️ Stack

| Camada | Tecnologia |
|---|---|
| App | React Native 0.81 + Expo SDK 54 (New Architecture) |
| Navegação | Expo Router 6 (rotas por arquivo, abas) |
| Linguagem | TypeScript (strict) |
| Estado | React Context API |
| Persistência | AsyncStorage |
| i18n | i18n-js + expo-localization |
| UI | StyleSheet + tema próprio, react-native-svg, Reanimated, Gesture Handler |

## 📂 Estrutura

```
app/                  # Telas (Expo Router)
  index.tsx           # Login
  (tabs)/             # Home, Calendário e Perfil
src/
  components/         # DonutChart, DraggableSections, GlassCard
  context/            # Estado: transações, cartões, metas, devedores, tags, planner…
  constants/theme.ts  # Design tokens (cores, espaçamentos, fontes)
  hooks/              # useThemeColors
  i18n/               # Traduções pt / en
docs/superpowers/     # Specs e planos de cada feature
```

## 🚀 Como rodar

Pré-requisitos: Node.js 18+ e o app **Expo Go** no celular (ou um emulador Android/iOS).

```bash
npm install
npm start          # abre o Expo; escaneie o QR code com o Expo Go
```

Outros comandos:

```bash
npm run android    # build nativa no Android
npm run web        # versão web
npm run build:apk  # gera o APK de release
```

## 🤖 Desenvolvido com IA

Este projeto foi construído com **desenvolvimento assistido por IA** (Claude Code), de forma estruturada:

- [`CLAUDE.md`](CLAUDE.md): regras de arquitetura, estilo e convenções que o agente segue
- [`docs/superpowers/specs`](docs/superpowers/specs): especificação de cada feature antes do código
- [`docs/superpowers/plans`](docs/superpowers/plans): plano de implementação passo a passo
- [`ROADMAP.md`](ROADMAP.md): próximas etapas (login com Google, banco na nuvem)

## 🗺️ Próximos passos

- [ ] Login com conta Google
- [ ] Sincronização na nuvem (Firebase ou Supabase)

Veja o [ROADMAP.md](ROADMAP.md) completo.

---

Feito por [Jhonata Pimentel](https://github.com/jhonatapimentel) · [LinkedIn](https://www.linkedin.com/in/jhonatareis/)
