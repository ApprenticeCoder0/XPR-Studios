# XPR Studio — Relatório comparativo entre as versões de 29/10 e 29/11

**Finalidade deste documento:** fornecer contexto histórico ao AI Studio durante a revisão da versão atual do XPR Studio.

## 1. Hierarquia obrigatória das versões

- **Versão de 29/11:** única base autorizada para desenvolvimento, correções e modificações.
- **Versão de 29/10:** referência histórica, usada apenas para identificar mudanças, possíveis regressões e funcionalidades que mereçam investigação.

Não copie arquivos da versão antiga para a atual sem análise. Não restaure funcionalidades automaticamente. Algumas remoções podem ter sido intencionais e a versão antiga continha problemas graves de autorização e permissões.

Este relatório foi produzido por comparação estática dos dois arquivos ZIP fornecidos. Não representa uma execução completa do site, não comprova o estado do Firebase em produção e não substitui testes no ambiente real.

---

## 2. Resumo executivo

A versão de 29/11 apresenta uma evolução técnica relevante em relação à versão de 29/10:

- O mecanismo de atribuição automática de cargos com base em palavras no e-mail foi removido.
- As regras do Firestore foram ampliadas e passaram a negar acesso por padrão.
- Foram adicionados utilitários de segurança, normalização de cargos e tratamento de tickets.
- Foram adicionados testes automatizados para alguns desses utilitários.
- Os painéis de Staff e Admin foram consolidados em um componente compartilhado chamado `ModerationConsole`.
- O fundo animado anterior foi substituído por uma grade cartográfica CSS mais simples.
- Dependências que não aparecem mais necessárias no código atual foram removidas do `package.json`.

Isso não significa que a versão atual esteja livre de problemas. A auditoria deve continuar, especialmente em relação às permissões do Firestore, persistência, dados demonstrativos, testes reproduzíveis e consistência entre o que a interface promete e o que o backend realmente faz.

## 3. Mudanças estruturais

### 3.1. Arquivos adicionados na versão de 29/11

- `src/assets/media.ts`
- `src/assets/images/hero_wall_citadel_1795981608611.jpg`
- `src/assets/images/shiganshina_outpost_1795981608795.jpg`
- `src/assets/images/expedition_forest_1795981609401.jpg`
- `src/assets/images/regiment_crest_emblem_1795981610455.jpg`
- `src/components/ModerationConsole.tsx`
- `src/utils/security.ts`
- `src/utils/roles.ts`
- `src/utils/tickets.ts`
- `src/utils/security.test.ts`
- `src/utils/tickets.test.ts`
- `src/vite-env.d.ts`
- `walkthrough.md`

A versão atual também contém capturas internas do AI Studio dentro de `.aistudio/artifacts/.../.tempmediaStorage/`. Esses arquivos parecem ser artefatos de contexto/preview, não recursos necessários para o funcionamento normal do site. Avalie se devem permanecer no repositório e se estão sendo incluídos no pacote de publicação. Não os trate automaticamente como assets do produto.

### 3.2. Arquivos removidos da versão de 29/10

- `src/components/ActivityFeed.tsx`
- `src/components/AdvancedFeatures.tsx`
- `src/components/AnimatedStat.tsx`
- `src/components/NetworkLatencyGauge.tsx`
- `src/components/ServerHealth.tsx`
- `src/components/ServerStatus.tsx`
- `staff.txt`

Observações importantes:

- `AdvancedFeatures` era utilizado pelos antigos painéis Staff e Admin. Verifique se todas as funções que ele continha foram substituídas adequadamente pelo `ModerationConsole` ou se alguma foi perdida.
- `NetworkLatencyGauge` era utilizado no antigo `UserDashboard`. Verifique se a informação de latência ainda é necessária e se foi removida intencionalmente.
- `AnimatedStat` era usado no painel Staff; parte da apresentação de indicadores pode ter sido simplificada ou removida.
- `ActivityFeed.tsx` e `ServerHealth.tsx` não tinham referências de importação encontradas nos demais arquivos da versão antiga examinada. Podiam já ser código sem uso.
- `ServerStatus.tsx` era importado em `App.tsx` na versão antiga, mas a busca não encontrou utilização além do import. Verifique se era um import morto.
- `staff.txt` continha uma cópia extensa de código React de um painel Staff, apesar de estar na raiz do projeto. Não foi identificado como arquivo de configuração ou fonte necessária para o build. A remoção parece plausível, mas confirme que não era usado por algum fluxo externo.

Não restaure esses arquivos só porque existiam anteriormente. Compare o comportamento e não apenas os nomes dos componentes.

### 3.3. Consolidação dos painéis

Na versão antiga, `AdminPanel.tsx` e `StaffPanel.tsx` eram componentes extensos e separados.

Na versão atual:

- `AdminPanel.tsx` é um wrapper pequeno que renderiza `ModerationConsole` com `mode="admin"`.
- `StaffPanel.tsx` é um wrapper pequeno que renderiza `ModerationConsole` com `mode="staff"`.
- A lógica compartilhada está concentrada em `ModerationConsole.tsx`.

Essa consolidação reduz duplicação, mas o novo componente também é grande e contém várias áreas funcionais. Avalie sua divisão por responsabilidades apenas se isso melhorar a manutenção; não volte a duplicar os painéis.

---

## 4. Alterações relevantes por arquivo

| Arquivo | Mudança observada | O que verificar agora |
|---|---|---|
| `firestore.rules` | Regras mais específicas e negação padrão | Validar permissões de cada coleção e se as regras atuais foram publicadas no projeto Firebase correto |
| `src/firebase.ts` | Serviços ampliados, validação, serviços de ticket e perfil revisados | Conferir erros, permissões, operações e consistência dos dados |
| `src/contexts/AuthContext.tsx` | Remoção da atribuição de cargos por e-mail; inclusão de preview local e retorno indicando persistência | Verificar sincronização de estado após falha de gravação e comportamento de preview |
| `src/contexts/ServerContext.tsx` | Assinatura de `studio_config/main` e defaults locais | Diferenciar claramente conteúdo demonstrativo de configuração real do servidor |
| `src/App.tsx` | Integração dos utilitários de segurança, cargos e tickets | Verificar todos os fluxos de autenticação, navegação e feedback de operações |
| `src/components/AdminPanel.tsx` | Wrapper para `ModerationConsole` | Preservar os recursos administrativos anteriores que ainda sejam necessários |
| `src/components/StaffPanel.tsx` | Wrapper para `ModerationConsole` | Preservar os recursos de Staff anteriores que ainda sejam necessários |
| `src/components/ModerationConsole.tsx` | Novo painel unificado | Revisar permissões por aba, operações de tickets, cargos, logs e configuração |
| `src/components/InteractiveBackground.tsx` | Canvas/partículas/loop pesado substituído por grade CSS | Confirmar que a solução visual é desejada e que não há regressões de acessibilidade |
| `src/index.css` | Redução/alteração dos estilos globais | Conferir consistência de tokens e estilos globais usados por todas as páginas |
| `src/types.ts` | Ampliação dos tipos de usuário, tickets e logs | Conferir compatibilidade com documentos já existentes no Firestore |
| `src/data.ts` | Conteúdo estático e referências de mídia reorganizados | Verificar afirmações, números e conteúdo demonstrativo antes de apresentá-los como reais |
| `vite.config.ts` | `base` condicional para GitHub Actions (`/XPR-Studios/`) | Confirmar se o nome/caminho do repositório publicado é realmente esse e testar rotas/assets no deploy |
| `package.json` | Remoção de dependências não mais declaradas | Verificar dependências realmente utilizadas, scripts e reprodutibilidade |

---

## 5. Melhorias de segurança identificadas na versão atual

### 5.1. Cargos e cadastro

Na versão de 29/10, `AuthContext.tsx` identificava palavras como `admin` e `staff` no e-mail e usava isso para atribuir cargos elevados. O fluxo de autenticação em `App.tsx` também possuía um fallback que podia criar um usuário local com cargo baseado no texto do e-mail quando a autenticação Firebase falhava.

Na versão de 29/11:

- `syncUserProfile()` cria novos perfis com `UserRole.USER`.
- `normalizeUserRole()` normaliza valores fora da faixa para `USER`.
- `updateProfile()` remove `role`, `badges`, `isLocalPreview` e `id` do patch enviado pelo cliente.
- O estado de preview local é identificado separadamente e não deve ser confundido com uma sessão Firebase real.

Essa é uma correção importante. Não reintroduza a atribuição de cargos por e-mail nem permita que o frontend conceda privilégios.

**Ponto ainda necessário:** documentar e validar o procedimento confiável de provisionamento do primeiro administrador e de alteração de cargos. A interface não deve ser a única barreira.

### 5.2. Regras do Firestore

Na versão antiga, o fallback permitia leitura e escrita em qualquer documento para qualquer usuário autenticado:

`match /{document=**} { allow read, write: if request.auth != null; }`

Na versão atual, o fallback nega leitura e escrita. Também há regras específicas para `users`, `tickets`, `studio_config`, `ban_records`, `newsletter_subscribers` e `moderation_logs`.

Isso representa uma melhora significativa.

**Pontos que ainda exigem auditoria:**

1. Em `tickets/{ticketId}`, `allow update: if isStaff()` autoriza Staff a atualizar o documento inteiro. Avalie limitar os campos alteráveis, por exemplo, status, prioridade, data de atualização e respostas, impedindo mudanças indevidas em `authorId` ou outros campos imutáveis.
2. A criação pública de `newsletter_subscribers` não exige autenticação. A regra limita tipo e tamanho do e-mail, mas não impede abuso automatizado ou inscrições repetidas. Avalie controles adicionais apropriados.
3. As permissões de `studio_config` e `ban_records` precisam ser comparadas com os papéis e ações apresentados na interface.
4. Confirme que a versão de `firestore.rules` incluída no ZIP corresponde às regras efetivamente implantadas no Firebase. O conteúdo local não comprova o estado do Console.
5. Verifique se documentos antigos de usuários possuem `role` numérico compatível com as regras atuais.

### 5.3. Validação de URLs e dados

A versão atual adiciona `sanitizeSafeUrl()`, `isValidEmail()`, `clampText()` e `validateTicketInput()`.

A sanitização de URL permite HTTP/HTTPS e caminhos locais seguros, rejeitando protocolos como `javascript:`, `data:` e `vbscript:` e URLs iniciadas por `//`.

Os testes incluídos cobrem alguns desses casos. Ainda é necessário verificar se todos os pontos de entrada e saída usam os validadores adequadamente.

### 5.4. Tickets

Na versão antiga, `createTicket()` capturava falhas e podia retornar um identificador temporário, fazendo a operação parecer concluída mesmo sem gravação confirmada.

Na versão atual, `createTicket()` aguarda `addDoc()` e retorna o ID real do documento. Uma falha de gravação é propagada, em vez de ser mascarada por um ID temporário.

Também foi introduzida `subscribeToUserTickets()`, que consulta os tickets do usuário por `authorId` para contas comuns e permite consulta mais ampla para Staff, conforme as regras.

**Ponto ainda necessário:** testar os fluxos completos no Firebase real, inclusive erros de permissão, respostas de Staff, ordenação, limites de consulta e compatibilidade com documentos antigos.

---

## 6. Pontos técnicos que não devem ser considerados resolvidos automaticamente

Estes pontos foram observados diretamente na versão de 29/11 e merecem investigação.

### 6.1. Testes presentes, mas sem fluxo de teste configurado no package.json

Existem:

- `src/utils/security.test.ts`
- `src/utils/tickets.test.ts`

O `walkthrough.md` descreve execução com `npx --yes tsx --test ...`. Entretanto, `tsx` não aparece mais nas dependências da versão atual e o `package.json` não declara um script `test`.

Isso não prova que os testes não possam ser executados via download temporário, mas torna a execução menos reproduzível. Configure um comando de teste explícito e uma dependência de desenvolvimento apropriada, ou documente um método estável que funcione em ambiente limpo.

### 6.2. Atualização otimista de perfil

Em `AuthContext.tsx`, `updateProfile()` e `updateProfilePicture()` atualizam o estado local antes de aguardar `updateDoc()`.

Se a gravação no Firestore falhar, a Promise pode rejeitar, mas o estado local já foi alterado. Avalie rollback ou atualização do estado somente após sucesso, para evitar que a interface mostre dados que não foram persistidos.

### 6.3. Dados padrão no ServerContext

`ServerContext.tsx` inicializa anúncios e configurações com valores locais. Se `studio_config/main` não existir, a aplicação mantém esses valores; se `ads` remoto vier como array vazio, os defaults locais permanecem.

Isso pode ser um fallback intencional, mas os anúncios de exemplo e os parâmetros locais não devem ser apresentados como dados atuais e confirmados do servidor. Diferencie estados de demonstração, fallback, carregamento e dados remotos.

### 6.4. Estatísticas estáticas

`src/data.ts` contém números e afirmações como `500+ Discord Members`, `24/7 Active RP` e `1 Active Project`.

Confirme se esses valores são atuais e verificáveis. Se não forem alimentados por uma fonte real, identifique-os como conteúdo editorial/manual ou remova-os. Não apresente estatísticas fixas como métricas em tempo real.

### 6.5. Realtime Database inicializado, mas sem uso encontrado

`src/firebase.ts` inicializa `rtdb` com `getDatabase(app)`, mas a busca no código da versão atual não encontrou utilização de `rtdb` ou de serviços de `firebase/database` além dessa inicialização.

Verifique se o Realtime Database é necessário. Se não houver funcionalidade que o utilize, considere remover a inicialização e a configuração associada, sem afetar o Firestore.

### 6.6. Regras de atualização de perfil

As regras atuais impedem que o próprio usuário altere `role`, `badges` e `createdAt`, mas permitem outras alterações no documento de usuário. Verifique se a lista de campos permitidos deve ser explícita, para evitar que campos futuros ou sensíveis sejam modificados indevidamente pelo cliente.

### 6.7. README possivelmente desatualizado

O `README.md` ainda contém instruções genéricas de AI Studio para configurar `GEMINI_API_KEY` em `.env.local`. Na versão atual, `@google/genai` foi removido do `package.json` e não foi identificada sua utilização no código-fonte.

Confirme se a variável ainda é necessária. Se não for, atualize o README para refletir a aplicação real e suas instruções de instalação/deploy.

### 6.8. Dependências e reprodutibilidade

O `package.json` atual remove `@google/genai`, `d3`, `dotenv`, `express`, `gsap`, `@types/d3`, `@types/express` e `tsx` em relação à versão antiga.

Essa limpeza pode ser adequada, mas verifique imports dinâmicos, scripts e fluxos externos antes de concluir que todas as remoções são seguras.

Além disso:

- `vite` aparece em `dependencies` e `devDependencies`.
- Não foi encontrado `package-lock.json` em nenhum dos dois ZIPs.

Avalie a duplicação de declaração e a inclusão de um lockfile compatível com o fluxo de instalação e deploy utilizado.

---

## 7. Mídia e identidade visual

A versão de 29/11 adiciona quatro imagens locais e `src/assets/media.ts`, que centraliza seus imports.

Não é possível determinar apenas pela inspeção do ZIP se as imagens foram geradas por IA, fotografadas, licenciadas ou editadas. Não faça afirmações sobre sua origem sem confirmação.

A tarefa do redesign é avaliar cada imagem no contexto em que aparece:

- Se for um recurso real, relevante e de boa qualidade, pode ser preservado.
- Se parecer artificial, genérico, inconsistente ou destoar da identidade, avalie removê-lo ou substituí-lo por uma solução tipográfica/vetorial.
- Não gere imagens novas por IA.
- Não substitua automaticamente todas as imagens por fotografias genéricas de bancos de imagem.
- Não invente capturas de gameplay ou materiais oficiais.

A identidade visual deve ser refinada por composição, tipografia, espaçamento, contraste, hierarquia, consistência e qualidade dos componentes — não pela quantidade de imagens ou efeitos.

---

## 8. Orientações para o próximo trabalho no AI Studio

1. Trabalhe exclusivamente na versão de 29/11.
2. Use este relatório apenas como histórico comparativo.
3. Não restaure arquivos removidos sem identificar a função que foi perdida e confirmar que ela ainda é necessária.
4. Preserve as correções de segurança da versão atual e melhore-as quando necessário.
5. Audite as regras do Firestore e não as publique sem autorização explícita.
6. Não altere dados de produção durante testes.
7. Diferencie conteúdo real, fallback local, preview e dados demonstrativos.
8. Não gere imagens por IA nem transforme o site em um template genérico.
9. Execute os testes em ambiente reproduzível e informe exatamente o que foi executado.
10. Apresente primeiro um diagnóstico e um plano de mudanças; depois implemente em etapas, mantendo um checkpoint para reversão.

## 9. Limites desta comparação

- A comparação foi feita sobre os arquivos presentes nos dois ZIPs, não sobre o histórico completo de commits do GitHub.
- Não foi acessado o Firebase Console nem verificado o estado publicado das regras.
- Não foi possível confirmar o funcionamento de autenticação, consultas, permissões ou deploy em produção apenas pela inspeção dos arquivos.
- Não foi executado build nem teste end-to-end nesta comparação.
- A presença de uma implementação no código não prova que ela funciona corretamente em produção.

**Conclusão:** a versão de 29/11 é uma evolução técnica importante e deve permanecer como base. A versão de 29/10 serve para investigar possíveis perdas funcionais, mas também contém problemas de autorização e regras excessivamente permissivas. O trabalho seguinte deve preservar as correções atuais, validar o que ainda está incompleto e melhorar o produto sem reintroduzir código antigo ou criar uma identidade visual artificial.
