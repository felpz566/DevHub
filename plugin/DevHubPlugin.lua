-- DevHub Studio Plugin
-- HTTP requests must be enabled in Roblox Studio settings.
local HttpService = game:GetService("HttpService")
local toolbar = plugin:CreateToolbar("DevHub")
local openButton = toolbar:CreateButton("DevHub", "Connect Roblox Studio to DevHub", "rbxassetid://4458901886")
openButton.ClickableWhenViewportHidden = true

local ENDPOINT = "https://robloxdev-hub-sigma.vercel.app/connect/api"
local VERSION = "0.2.0"
local sessionId, token
local running = false
local pendingWrite

local widgetInfo = DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Float, true, false, 380, 260, 320, 200)
local widget = plugin:CreateDockWidgetPluginGui("DevHubConnectWidget", widgetInfo)
widget.Title = "DevHub"
widget.Enabled = false

local root = Instance.new("Frame")
root.Size = UDim2.fromScale(1, 1)
root.BackgroundColor3 = Color3.fromRGB(24, 26, 32)
root.Parent = widget

local padding = Instance.new("UIPadding")
padding.PaddingTop = UDim.new(0, 16)
padding.PaddingBottom = UDim.new(0, 16)
padding.PaddingLeft = UDim.new(0, 16)
padding.PaddingRight = UDim.new(0, 16)
padding.Parent = root

local title = Instance.new("TextLabel")
title.BackgroundTransparency = 1
title.Size = UDim2.new(1, 0, 0, 28)
title.Font = Enum.Font.GothamBold
title.Text = "DevHub Connect"
title.TextColor3 = Color3.fromRGB(240, 242, 247)
title.TextSize = 18
title.TextXAlignment = Enum.TextXAlignment.Left
title.Parent = root

local status = Instance.new("TextLabel")
status.BackgroundTransparency = 1
status.Position = UDim2.fromOffset(0, 36)
status.Size = UDim2.new(1, 0, 0, 24)
status.Font = Enum.Font.Gotham
status.Text = "Desconectado"
status.TextColor3 = Color3.fromRGB(170, 178, 190)
status.TextSize = 13
status.TextXAlignment = Enum.TextXAlignment.Left
status.Parent = root

local codeLabel = Instance.new("TextLabel")
codeLabel.BackgroundColor3 = Color3.fromRGB(34, 37, 46)
codeLabel.Position = UDim2.fromOffset(0, 70)
codeLabel.Size = UDim2.new(1, 0, 0, 58)
codeLabel.Font = Enum.Font.Code
codeLabel.Text = "------"
codeLabel.TextColor3 = Color3.fromRGB(220, 225, 235)
codeLabel.TextSize = 26
codeLabel.Parent = root

local details = Instance.new("TextLabel")
details.BackgroundTransparency = 1
details.Position = UDim2.fromOffset(0, 138)
details.Size = UDim2.new(1, 0, 0, 38)
details.Font = Enum.Font.Gotham
details.Text = "Abra Conectar no DevHub e informe o código acima."
details.TextColor3 = Color3.fromRGB(160, 168, 180)
details.TextSize = 12
details.TextWrapped = true
details.TextXAlignment = Enum.TextXAlignment.Left
details.Parent = root

local approve = Instance.new("TextButton")
approve.Position = UDim2.new(0, 0, 1, -42)
approve.Size = UDim2.new(0.48, -4, 0, 34)
approve.BackgroundColor3 = Color3.fromRGB(73, 112, 84)
approve.TextColor3 = Color3.new(1, 1, 1)
approve.Font = Enum.Font.GothamMedium
approve.TextSize = 12
approve.Text = "Autorizar escrita"
approve.Visible = false
approve.Parent = root

local reject = Instance.new("TextButton")
reject.Position = UDim2.new(0.52, 4, 1, -42)
reject.Size = UDim2.new(0.48, -4, 0, 34)
reject.BackgroundColor3 = Color3.fromRGB(75, 48, 52)
reject.TextColor3 = Color3.new(1, 1, 1)
reject.Font = Enum.Font.GothamMedium
reject.TextSize = 12
reject.Text = "Recusar"
reject.Visible = false
reject.Parent = root

local function setStatus(message)
    status.Text = message
end

local function request(action, fields)
    local body = fields or {}
    body.action = action
    local response = HttpService:RequestAsync({
        Url = ENDPOINT,
        Method = "POST",
        Headers = { ["Content-Type"] = "application/json" },
        Body = HttpService:JSONEncode(body),
    })
    if not response.Success then
        error("DevHub API respondeu HTTP " .. tostring(response.StatusCode))
    end
    local decoded = HttpService:JSONDecode(response.Body)
    if decoded.error then error(decoded.error) end
    return decoded
end

local function postMessage(target, payload)
    request("send", {
        sessionId = sessionId,
        token = token,
        actor = "plugin",
        target = target,
        payload = payload,
    })
end

local function hashSource(source)
    local a, b = 1, 0
    for index = 1, #source do
        a = (a + string.byte(source, index)) % 65521
        b = (b + a) % 65521
    end
    return string.format("%08x", b * 65536 + a)
end

local function resolvePath(path)
    local current = game
    for _, name in ipairs(path) do
        current = current:FindFirstChild(name)
        if not current then return nil end
    end
    return current
end

local function sendTree(requestId)
    local nodes = {}
    for _, child in ipairs(game:GetChildren()) do
        table.insert(nodes, {
            name = child.Name,
            className = child.ClassName,
            path = { child.Name },
            hasChildren = #child:GetChildren() > 0,
        })
    end
    postMessage("web", {
        type = "tree:chunk",
        requestId = requestId,
        nodes = nodes,
        done = true,
    })
end

local function handleCommand(payload)
    if type(payload) ~= "table" or type(payload.type) ~= "string" then return end
    if payload.type == "tree:get" then
        sendTree(payload.requestId)
        return
    end

    if payload.type == "script:read" then
        local target = resolvePath(payload.path or {})
        if not target or not (target:IsA("Script") or target:IsA("LocalScript") or target:IsA("ModuleScript")) then
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = false, error = "Script não encontrado." })
            return
        end
        local ok, source = pcall(function() return target.Source end)
        if not ok then
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = false, error = "Sem permissão para ler este script." })
            return
        end
        postMessage("web", {
            type = "script:read:result",
            requestId = payload.requestId,
            path = payload.path,
            source = source,
            hash = hashSource(source),
        })
        return
    end

    if payload.type == "script:write" then
        local target = resolvePath(payload.path or {})
        if not target or not (target:IsA("Script") or target:IsA("LocalScript") or target:IsA("ModuleScript")) then
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = false, error = "Script não encontrado." })
            return
        end
        local ok, currentSource = pcall(function() return target.Source end)
        if not ok then
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = false, error = "Sem permissão para acessar o código." })
            return
        end
        if hashSource(currentSource) ~= payload.baseHash then
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = false, error = "O script mudou no Studio. Leia novamente antes de sobrescrever." })
            return
        end
        pendingWrite = { target = target, source = payload.source, requestId = payload.requestId, path = payload.path }
        details.Text = "O DevHub quer substituir o código de " .. target:GetFullName() .. ". Confirme no Studio."
        approve.Visible = true
        reject.Visible = true
    end
end

approve.MouseButton1Click:Connect(function()
    local pending = pendingWrite
    if not pending then return end
    approve.Visible = false
    reject.Visible = false
    pendingWrite = nil
    local ok, err = pcall(function() pending.target.Source = pending.source end)
    if ok then
        postMessage("web", {
            type = "script:write:result",
            requestId = pending.requestId,
            path = pending.path,
            hash = hashSource(pending.source),
        })
        details.Text = "Código atualizado no Roblox Studio."
    else
        postMessage("web", { type = "command:result", requestId = pending.requestId, ok = false, error = tostring(err) })
        details.Text = "Não foi possível atualizar o script."
    end
end)

reject.MouseButton1Click:Connect(function()
    if pendingWrite then
        postMessage("web", { type = "command:result", requestId = pendingWrite.requestId, ok = false, error = "Escrita recusada pelo usuário no Studio." })
    end
    pendingWrite = nil
    approve.Visible = false
    reject.Visible = false
    details.Text = "Operação recusada."
end)

local function connect()
    local data = request("connect", {
        pluginVersion = VERSION,
        placeId = tostring(game.PlaceId),
    })
    sessionId = data.sessionId
    token = data.token
    codeLabel.Text = data.pairingCode
    setStatus("Aguardando pareamento pelo navegador")
    details.Text = "Digite o código de seis dígitos na página Conectar do DevHub."
    running = true

    task.spawn(function()
        while running and sessionId and token do
            local ok, err = pcall(function()
                request("heartbeat", { sessionId = sessionId, token = token, actor = "plugin" })
                local result = request("poll", { sessionId = sessionId, token = token, actor = "plugin", target = "plugin" })
                for _, message in ipairs(result.messages or {}) do
                    handleCommand(message.payload)
                end
            end)
            if not ok then
                setStatus("Reconectando: " .. tostring(err))
            else
                setStatus("Plugin ativo · PlaceId " .. tostring(game.PlaceId))
            end
            task.wait(3)
        end
    end)
end

openButton.Click:Connect(function()
    widget.Enabled = not widget.Enabled
    if widget.Enabled and not sessionId then
        local ok, err = pcall(connect)
        if not ok then
            setStatus("Falha ao conectar")
            details.Text = tostring(err)
        end
    end
end)
