# Flow Finance - Roadmap & Proximas Etapas

## Fase 1: Autenticacao com Google Account

### O que fazer
- [ ] Instalar `expo-auth-session` e `expo-crypto`
- [ ] Criar projeto no [Google Cloud Console](https://console.cloud.google.com/)
  - Ativar Google Sign-In API
  - Gerar OAuth Client ID para Android (com SHA-1 do keystore)
  - Gerar OAuth Client ID para Web (necessario para Expo)
- [ ] Criar tela de login com botao "Entrar com Google"
- [ ] Implementar fluxo de autenticacao OAuth2 com `expo-auth-session`
- [ ] Salvar token e dados do usuario (nome, email, foto) no contexto `UserContext`
- [ ] Proteger rotas: redirecionar para login se nao autenticado
- [ ] Adicionar logout que limpa token e dados

### Dicas de controle
- Armazene o `accessToken` e `refreshToken` no SecureStore (`expo-secure-store`), nunca no AsyncStorage
- Use o `idToken` para identificar o usuario no backend
- Sempre valide o token no servidor antes de confiar nos dados
- Implemente refresh automatico do token antes de expirar

---

## Fase 2: Banco de Dados

### Opcao A: Firebase/Firestore (recomendado para MVP)
- [ ] Criar projeto no [Firebase Console](https://console.firebase.google.com/)
- [ ] Instalar `@react-native-firebase/app` e `@react-native-firebase/firestore`
- [ ] Estrutura sugerida no Firestore:
  ```
  users/{userId}/
    profile: { name, email, photo, locale, theme }
    transactions/{transactionId}: { ... }
    savings/{goalId}: { ... }
    cards/{cardId}: { ... }
  ```
- [ ] Migrar dados do AsyncStorage para Firestore
- [ ] Implementar sync: dados locais (offline) + sync com cloud quando online
- [ ] Regras de seguranca: cada usuario so acessa seus dados

### Opcao B: Supabase (alternativa open-source)
- [ ] Criar projeto no [Supabase](https://supabase.com/)
- [ ] Instalar `@supabase/supabase-js`
- [ ] Criar tabelas: users, transactions, savings_goals, cards
- [ ] Configurar Row Level Security (RLS) por usuario
- [ ] Implementar autenticacao via Supabase Auth (suporta Google nativamente)

### Dicas de controle
- Mantenha AsyncStorage como cache local para funcionar offline
- Implemente estrategia "offline-first": salve local primeiro, sync depois
- Use listeners/subscriptions para atualizar em tempo real
- Nunca exponha chaves de admin/service no app — apenas chaves publicas
- Faca backup das regras de seguranca no repositorio

---

## Fase 3: Preparacao para Publicacao

### Google Play Store
- [ ] Criar conta de desenvolvedor no [Google Play Console](https://play.google.com/console/) (taxa unica de US$25)
- [ ] Gerar keystore de producao (`keytool -genkey`)
- [ ] Configurar `eas.json` para builds de producao:
  ```json
  {
    "build": {
      "production": {
        "android": {
          "buildType": "app-bundle"
        }
      }
    }
  }
  ```
- [ ] Instalar EAS CLI: `npm install -g eas-cli`
- [ ] Rodar `eas build --platform android --profile production`
- [ ] Preencher ficha do app na Play Console (titulo, descricao, screenshots, icone)
- [ ] Definir classificacao de conteudo e politica de privacidade
- [ ] Submeter para revisao

### Apple App Store (futuro)
- [ ] Conta Apple Developer (US$99/ano)
- [ ] Configurar certificados e provisioning profiles
- [ ] Build via `eas build --platform ios --profile production`
- [ ] Submeter via App Store Connect

### Dicas de controle
- Use `eas update` para atualizacoes OTA (sem precisar rebuild completo)
- Configure ambientes (dev/staging/production) no `eas.json`
- Mantenha versionamento semantico no `app.json` (version + buildNumber)
- Teste em dispositivos reais antes de submeter
- A revisao do Google Play leva de 1 a 7 dias

---

## Fase 4: Melhorias Pos-Lancamento

- [ ] Notificacoes push (expo-notifications + Firebase Cloud Messaging)
- [ ] Relatorios mensais com graficos exportaveis (PDF)
- [ ] Importacao de extrato bancario (CSV/OFX)
- [ ] Widgets para tela inicial (Android)
- [ ] Biometria para abrir o app (expo-local-authentication)
- [ ] Categorias personalizaveis para transacoes
- [ ] Metas de orcamento mensal por categoria

---

## Dicas Gerais de Controle do Projeto

### Git & Versionamento
- Use branches para cada feature: `feature/google-auth`, `feature/firebase`, etc.
- Faca commits frequentes e descritivos
- Proteja a branch `main` — merge apenas com PR revisado
- Use tags para marcar versoes de release: `v1.0.0`, `v1.1.0`

### Seguranca
- **Nunca** commite chaves de API, tokens ou senhas
- Use `expo-secure-store` para dados sensiveis no dispositivo
- Use variaveis de ambiente (`.env`) para chaves, adicionadas ao `.gitignore`
- Implemente rate limiting e validacao no backend
- Politica de privacidade obrigatoria para apps com login

### Qualidade
- Teste em Android e iOS antes de cada release
- Monitore crashes com Firebase Crashlytics ou Sentry
- Colete metricas basicas (DAU, retencao) com Firebase Analytics
- Mantenha dependencias atualizadas (`npx expo install --check`)

### Organizacao
- Mantenha este ROADMAP atualizado conforme avanca
- Priorize: Auth > Database > Publicacao (nessa ordem)
- Cada fase deve ser funcional independentemente das seguintes
