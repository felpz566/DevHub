# DevHub Connect API

Endpoint único: `POST /connect/api`

A API usa HTTP polling, adequado às funções serverless da Vercel. O plugin e o site trocam mensagens por filas no PostgreSQL do Supabase.

## Configuração

No projeto Vercel `robloxdev-hub`, configure:

- `SUPABASE_URL=https://zyidptydykapbkingomf.supabase.co`
- `SUPABASE_SECRET_KEY`: chave secreta do projeto Supabase (formato atual `sb_secret_...`). Pode ser usada a chave legada `service_role` com o nome `SUPABASE_SERVICE_ROLE_KEY`.

A chave secreta deve existir somente no servidor da Vercel. Nunca use prefixo `NEXT_PUBLIC_`, não coloque essa chave no navegador, no repositório ou no plugin Roblox. A chave pública publishable não substitui a chave secreta nesta rota.

## Verificação

`GET /connect/api` retorna versão, estado e se o Supabase está configurado. Sem as variáveis necessárias, responde HTTP 503.

## Ações

Todas as operações usam o mesmo endpoint e enviam JSON com o campo `action`.

### 1. Criar sessão (plugin)

```json
{
  "action": "connect",
  "pluginVersion": "0.1.0",
  "placeId": "123456"
}
```

Retorna `sessionId`, `token` e um `pairingCode` de seis dígitos. O código expira em cinco minutos e só pode ser usado uma vez. O plugin deve mostrar o código ao desenvolvedor e guardar o token em memória.

### 2. Parear (site)

```json
{
  "action": "pair",
  "pairingCode": "123456"
}
```

Retorna `sessionId`, `token`, versão do plugin e PlaceId. O código é consumido atomicamente e não pode ser reutilizado.

### 3. Manter sessão ativa

```json
{
  "action": "heartbeat",
  "sessionId": "SESSION_ID",
  "token": "SESSION_TOKEN"
}
```

O plugin deve enviar um heartbeat aproximadamente a cada 10 segundos. Cada heartbeat renova a expiração da sessão por uma hora.

### 4. Enviar uma mensagem

```json
{
  "action": "send",
  "sessionId": "SESSION_ID",
  "token": "SESSION_TOKEN",
  "target": "plugin",
  "payload": {
    "type": "workspace:get"
  }
}
```

Use `target: "plugin"` para entregar uma mensagem ao plugin ou `target: "web"` para entregar uma mensagem ao site.

### 5. Buscar mensagens

```json
{
  "action": "poll",
  "sessionId": "SESSION_ID",
  "token": "SESSION_TOKEN",
  "target": "plugin"
}
```

O destino busca até 50 mensagens pendentes. O consumo é atômico para evitar que duas consultas entreguem a mesma mensagem.

### 6. Consultar estado e encerrar

Use `action: "status"` para consultar a sessão e `action: "disconnect"` para encerrá-la.

## Limites e segurança

- Corpo máximo: 64 KB.
- Sessões expiram após uma hora sem heartbeat.
- Código de pareamento expira em cinco minutos e é de uso único.
- Tokens são gerados com o gerador criptográfico do Node; o hash é usado na autorização.
- O token original fica armazenado apenas no banco protegido para ser entregue no pareamento ao navegador. A tabela não concede acesso às roles públicas.
- Tabelas com RLS habilitado e sem permissões para `anon` e `authenticated`; acesso administrativo somente pela chave secreta no servidor.
- Mensagens são removidas atomicamente ao serem consumidas.
- Valide o campo `type` e os dados de cada comando no plugin antes de executar qualquer ação no Studio.
- Não execute código Luau arbitrário recebido pela rede. Prefira comandos estruturados e uma lista explícita de operações permitidas.

## Exemplo de fluxo

1. Plugin chama `connect` e mostra o código de pareamento.
2. Usuário digita o código na página Conectar do DevHub.
3. Plugin envia heartbeat e consulta a fila `plugin`.
4. Site envia comandos com `target: "plugin"`.
5. Plugin devolve resultados usando `target: "web"`.
