# DevHub Connect API

Endpoint único: `POST /connect/api`

A API usa HTTP polling, adequado às funções serverless da Vercel. Ela não mantém uma conexão WebSocket aberta. O plugin e o site trocam mensagens por filas no Redis.

## Configuração

Crie um banco Redis no [Upstash](https://console.upstash.com/redis) e configure estas variáveis no projeto da Vercel:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Nunca coloque esses valores no navegador ou no plugin Roblox.

## Verificação

`GET /connect/api` retorna versão, estado e se o Redis está configurado. Sem Redis, responde HTTP 503.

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

Retorna o `sessionId` e o mesmo `token` para a página web. Trate o token como uma credencial secreta.

### 3. Manter sessão ativa

```json
{
  "action": "heartbeat",
  "sessionId": "SESSION_ID",
  "token": "SESSION_TOKEN"
}
```

O plugin deve enviar um heartbeat aproximadamente a cada 10 segundos.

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

O destino busca suas mensagens pendentes. Faça polling a cada 1–2 segundos e processe cada mensagem uma única vez.

### 6. Consultar estado e encerrar

Use `action: "status"` para consultar a sessão e `action: "disconnect"` para encerrá-la.

## Limites e segurança

- Corpo máximo: 64 KB.
- Sessões expiram após uma hora sem renovação.
- Código de pareamento expira em cinco minutos e é de uso único.
- Tokens de sessão são gerados com o gerador criptográfico do Node.
- Mensagens ficam em filas temporárias no Redis.
- Valide o campo `type` e os dados de cada comando no plugin antes de executar qualquer ação no Studio.
- Não execute código Luau arbitrário recebido pela rede. Prefira comandos estruturados e uma lista explícita de operações permitidas.

## Exemplo de fluxo

1. Plugin chama `connect` e mostra o código de pareamento.
2. Usuário digita o código na página Conectar do DevHub.
3. Plugin envia heartbeat e consulta a fila `plugin`.
4. Site envia comandos com `target: "plugin"`.
5. Plugin devolve resultados usando `target: "web"`.
