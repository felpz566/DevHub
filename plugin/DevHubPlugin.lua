-- DevHub Studio Plugin
-- Enable HTTP Requests in Studio settings before connecting.
local HttpService = game:GetService("HttpService")
local toolbar = plugin:CreateToolbar("DevHub")
local openButton = toolbar:CreateButton("DevHub", "Connect Roblox Studio to DevHub", "rbxassetid://4458901886")
openButton.ClickableWhenViewportHidden = true

local ENDPOINT = "https://robloxdev-hub-sigma.vercel.app/connect/api"
local VERSION = "0.4.0"
local sessionId, token
local running = false
local pendingWrite
local objectIds = setmetatable({}, { __mode = "k" })
local objectsById = {}
local nextObjectId = 0
local propertyConnections = setmetatable({}, { __mode = "k" })
local watched = setmetatable({}, { __mode = "k" })
local initialSnapshotSent = false
local snapshotInProgress = false
local pendingSyncEvents = {}
local watchInstance

local widgetInfo = DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Float, true, false, 380, 270, 320, 210)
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
details.Size = UDim2.new(1, 0, 0, 42)
details.Font = Enum.Font.Gotham
details.Text = "Digite o código no DevHub pelo celular ou computador."
details.TextColor3 = Color3.fromRGB(160, 168, 180)
details.TextSize = 12
details.TextWrapped = true
details.TextXAlignment = Enum.TextXAlignment.Left
details.Parent = root

local connectButton = Instance.new("TextButton")
connectButton.Name = "connectButton"
connectButton.Position = UDim2.new(0, 0, 1, -78)
connectButton.Size = UDim2.new(1, 0, 0, 34)
connectButton.BackgroundColor3 = Color3.fromRGB(55, 105, 170)
connectButton.TextColor3 = Color3.new(1, 1, 1)
connectButton.Font = Enum.Font.GothamMedium
connectButton.TextSize = 13
connectButton.Text = "Conectar ao DevHub"
connectButton.Parent = root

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
    request("send", { sessionId = sessionId, token = token, actor = "plugin", target = target, payload = payload })
end

local function hashSource(source)
    local a, b = 1, 0
    for index = 1, #source do
        a = (a + string.byte(source, index)) % 65521
        b = (b + a) % 65521
    end
    return string.format("%08x", b * 65536 + a)
end

local function objectId(instance)
    local existing = objectIds[instance]
    if existing then return existing end
    nextObjectId += 1
    local id = "i" .. tostring(nextObjectId)
    objectIds[instance] = id
    objectsById[id] = instance
    return id
end

local function vector(value)
    return { x = value.X, y = value.Y, z = value.Z }
end

local function color(value)
    return { r = value.R, g = value.G, b = value.B }
end

local function propertyValue(instance, property)
    local ok, value = pcall(function() return instance[property] end)
    if not ok then return nil end
    if typeof(value) == "Vector3" then return vector(value) end
    if typeof(value) == "Color3" then return color(value) end
    if typeof(value) == "EnumItem" then return tostring(value) end
    if typeof(value) == "CFrame" then return { position = vector(value.Position), orientation = vector(value:ToOrientation()) } end
    if typeof(value) == "number" or typeof(value) == "string" or typeof(value) == "boolean" then return value end
    return nil
end

local function snapshotNode(instance)
    local props = { Name = instance.Name, Archivable = instance.Archivable }
    if instance:IsA("BasePart") then
        props.Position = vector(instance.Position)
        props.Size = vector(instance.Size)
        props.Orientation = vector(instance.Orientation)
        props.Color = color(instance.Color)
        props.Material = tostring(instance.Material)
        props.Transparency = instance.Transparency
        props.Reflectance = instance.Reflectance
        props.Anchored = instance.Anchored
        props.CanCollide = instance.CanCollide
    elseif instance:IsA("Script") or instance:IsA("LocalScript") or instance:IsA("ModuleScript") then
        props.Disabled = instance.Disabled
    elseif instance:IsA("Folder") or instance:IsA("Model") then
        props.Archivable = instance.Archivable
    end
    return {
        id = objectId(instance),
        parentId = instance.Parent and instance.Parent ~= game and objectId(instance.Parent) or nil,
        name = instance.Name,
        className = instance.ClassName,
        hasChildren = #instance:GetChildren() > 0,
        properties = props,
    }
end

local function sendTree()
    snapshotInProgress = true
    local all = game:GetDescendants()
    local chunk = {}
    local chunkIndex = 0
    for _, instance in ipairs(all) do
        if watchInstance then watchInstance(instance) end
        table.insert(chunk, snapshotNode(instance))
        if #chunk >= 45 then
            chunkIndex += 1
            postMessage("web", { type = "tree:chunk", requestId = "initial", chunkIndex = chunkIndex, nodes = chunk, done = false })
            chunk = {}
        end
    end
    if #chunk > 0 or chunkIndex == 0 then
        chunkIndex += 1
        postMessage("web", { type = "tree:chunk", requestId = "initial", chunkIndex = chunkIndex, nodes = chunk, done = true })
    else
        postMessage("web", { type = "tree:chunk", requestId = "initial", chunkIndex = chunkIndex + 1, nodes = {}, done = true })
    end
    initialSnapshotSent = true
    snapshotInProgress = false
    for _, event in ipairs(pendingSyncEvents) do postMessage("web", event) end
    table.clear(pendingSyncEvents)
    details.Text = "Explorer sincronizado · " .. tostring(#all) .. " objetos."
end

local function sendProperty(instance, property)
    if not sessionId or not objectIds[instance] then return end
    local value = propertyValue(instance, property)
    if value == nil then return end
    local event = { type = "property:changed", objectId = objectId(instance), property = property, value = value }
    if snapshotInProgress then table.insert(pendingSyncEvents, event) else postMessage("web", event) end
end

local watchedProperties = { "Name", "Position", "Size", "Orientation", "Color", "Material", "Transparency", "Reflectance", "Anchored", "CanCollide", "Visible", "Text", "BackgroundColor3", "TextColor3", "Disabled" }

watchInstance = function(instance)
    if watched[instance] then return end
    watched[instance] = true
    objectId(instance)
    local connections = {}
    propertyConnections[instance] = connections
    for _, property in ipairs(watchedProperties) do
        local ok, signal = pcall(function() return instance:GetPropertyChangedSignal(property) end)
        if ok then
            table.insert(connections, signal:Connect(function()
                sendProperty(instance, property)
            end))
        end
    end
end

local function sendAdded(instance)
    watchInstance(instance)
    postMessage("web", { type = "instance:added", node = snapshotNode(instance) })
end

local function sendRemoved(instance)
    local id = objectIds[instance]
    if not id then return end
    postMessage("web", { type = "instance:removed", objectId = id })
    objectsById[id] = nil
    objectIds[instance] = nil
    watched[instance] = nil
    propertyConnections[instance] = nil
end

game.DescendantAdded:Connect(function(instance)
    if snapshotInProgress then
        watchInstance(instance)
        table.insert(pendingSyncEvents, { type = "instance:added", node = snapshotNode(instance) })
    elseif initialSnapshotSent then
        task.defer(function() if instance.Parent then sendAdded(instance) end end)
    else
        watchInstance(instance)
    end
end)

game.DescendantRemoving:Connect(function(instance)
    if snapshotInProgress then
        local id = objectIds[instance]
        if id then table.insert(pendingSyncEvents, { type = "instance:removed", objectId = id }) end
    elseif initialSnapshotSent then sendRemoved(instance) end
end)

local function resolvePath(path)
    local current = game
    for _, name in ipairs(path or {}) do
        current = current:FindFirstChild(name)
        if not current then return nil end
    end
    return current
end

local function respondError(requestId, message)
    postMessage("web", { type = "command:result", requestId = requestId, ok = false, error = message })
end

local function handleCommand(payload)
    if type(payload) ~= "table" or type(payload.type) ~= "string" then return end
    if payload.type == "tree:get" then
        sendTree()
        return
    end

    if payload.type == "property:set" then
        local target = objectsById[tostring(payload.objectId)]
        if not target or not target.Parent then respondError(payload.requestId, "Objeto não encontrado; atualize o Explorer.") return end
        local property = tostring(payload.property or "")
        local value = payload.value
        local ok, err = pcall(function()
            if property == "Name" then
                target.Name = tostring(value)
            elseif property == "Anchored" or property == "CanCollide" then
                target[property] = value == true
            elseif property == "Transparency" or property == "Reflectance" then
                target[property] = math.clamp(tonumber(value) or 0, 0, 1)
            elseif property == "Position" or property == "Size" then
                assert(type(value) == "table", "Valor vetorial inválido")
                target[property] = Vector3.new(tonumber(value.x) or 0, tonumber(value.y) or 0, tonumber(value.z) or 0)
            elseif property == "Color" then
                assert(type(value) == "table", "Cor inválida")
                target.Color = Color3.new(math.clamp(tonumber(value.r) or 0, 0, 1), math.clamp(tonumber(value.g) or 0, 0, 1), math.clamp(tonumber(value.b) or 0, 0, 1))
            elseif property == "Material" then
                local materialName = tostring(value):match("([^%.]+)$")
                local material = Enum.Material[materialName]
                assert(material, "Material inválido")
                target.Material = material
            else
                error("Propriedade não permitida para edição.")
            end
        end)
        if not ok then respondError(payload.requestId, tostring(err)) else
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = true })
            sendProperty(target, property)
        end
        return
    end

    if payload.type == "instance:create" then
        local parent = objectsById[tostring(payload.parentId)]
        if not parent or not parent:IsDescendantOf(game) then respondError(payload.requestId, "Parent não encontrado ou não pertence mais à Place.") return end

        local allowed = {
            Script = true,
            LocalScript = true,
            ModuleScript = true,
            Folder = true,
            Part = true,
            Model = true,
            SpawnLocation = true,
            RemoteEvent = true,
            RemoteFunction = true,
            UnreliableRemoteEvent = true,
            BindableEvent = true,
            BindableFunction = true,
        }
        local className = tostring(payload.className or "Folder")
        if not allowed[className] then respondError(payload.requestId, "Classe não permitida para criação.") return end

        local instance
        local ok, err = pcall(function()
            instance = Instance.new(className)
            instance.Name = tostring(payload.name or className):sub(1, 100)
            if instance:IsA("LuaSourceContainer") then
                instance.Source = tostring(payload.source or "")
            end
            instance.Parent = parent
        end)
        if not ok then
            if instance then instance:Destroy() end
            respondError(payload.requestId, "Não foi possível criar o objeto: " .. tostring(err))
            return
        end

        watchInstance(instance)
        local id = objectId(instance)
        if instance:IsA("LuaSourceContainer") then
            local source = instance.Source
            postMessage("web", {
                type = "script:create:result",
                requestId = payload.requestId,
                objectId = id,
                name = instance.Name,
                source = source,
                hash = hashSource(source),
            })
        else
            postMessage("web", { type = "command:result", requestId = payload.requestId, ok = true, objectId = id })
        end
        return
    end

    if payload.type == "instance:delete" then
        local target = objectsById[tostring(payload.objectId)]
        if not target or target == game or target.Parent == game then respondError(payload.requestId, "Serviços principais não podem ser excluídos pelo DevHub.") return end
        target:Destroy()
        postMessage("web", { type = "command:result", requestId = payload.requestId, ok = true })
        return
    end

    if payload.type == "script:read" then
        local target = payload.objectId and objectsById[tostring(payload.objectId)] or resolvePath(payload.path)
        if not target or not (target:IsA("Script") or target:IsA("LocalScript") or target:IsA("ModuleScript")) then
            respondError(payload.requestId, "Script não encontrado.")
            return
        end
        local ok, source = pcall(function() return target.Source end)
        if not ok then respondError(payload.requestId, "Sem permissão para ler este script.") return end
        postMessage("web", { type = "script:read:result", requestId = payload.requestId, source = source, hash = hashSource(source), objectId = objectId(target) })
        return
    end

    if payload.type == "script:write" then
        local target = payload.objectId and objectsById[tostring(payload.objectId)] or resolvePath(payload.path)
        if not target or not (target:IsA("Script") or target:IsA("LocalScript") or target:IsA("ModuleScript")) then
            respondError(payload.requestId, "Script não encontrado.")
            return
        end
        local ok, currentSource = pcall(function() return target.Source end)
        if not ok then respondError(payload.requestId, "Sem permissão para acessar o código.") return end
        if hashSource(currentSource) ~= payload.baseHash then
            respondError(payload.requestId, "O script mudou no Studio. Leia novamente antes de sobrescrever.")
            return
        end
        pendingWrite = { target = target, source = payload.source, requestId = payload.requestId }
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
        postMessage("web", { type = "script:write:result", requestId = pending.requestId, hash = hashSource(pending.source) })
        details.Text = "Código atualizado no Roblox Studio."
    else
        respondError(pending.requestId, tostring(err))
        details.Text = "Não foi possível atualizar o script."
    end
end)

reject.MouseButton1Click:Connect(function()
    if pendingWrite then respondError(pendingWrite.requestId, "Escrita recusada pelo usuário no Studio.") end
    pendingWrite = nil
    approve.Visible = false
    reject.Visible = false
    details.Text = "Operação recusada."
end)

local function connect()
    local data = request("connect", { pluginVersion = VERSION, placeId = tostring(game.PlaceId) })
    sessionId = data.sessionId
    token = data.token
    codeLabel.Text = data.pairingCode
    setStatus("Aguardando pareamento")
    details.Text = "Digite o código de 6 dígitos no DevHub pelo celular ou computador."
    running = true
    task.spawn(function()
        while running and sessionId and token do
            local ok, err = pcall(function()
                local heartbeat = request("heartbeat", { sessionId = sessionId, token = token, actor = "plugin" })
                if heartbeat.paired and not initialSnapshotSent then sendTree() end
                local result = request("poll", { sessionId = sessionId, token = token, actor = "plugin", target = "plugin" })
                for _, message in ipairs(result.messages or {}) do handleCommand(message.payload) end
            end)
            if not ok then
                setStatus("Reconectando")
                details.Text = tostring(err)
            else
                setStatus(initialSnapshotSent and "Conectado · sincronizando" or "Aguardando pareamento")
            end
            task.wait(2)
        end
    end)
end

connectButton.MouseButton1Click:Connect(function()
    if running or sessionId then return end

    connectButton.Active = false
    connectButton.AutoButtonColor = false
    connectButton.Text = "Conectando..."

    local ok, err = pcall(connect)
    if not ok then
        running = false
        sessionId = nil
        token = nil
        connectButton.Active = true
        connectButton.AutoButtonColor = true
        connectButton.Text = "Tentar novamente"
        setStatus("Falha ao conectar")
        details.Text = tostring(err)
        return
    end

    connectButton.Text = "Aguardando pareamento..."
end)

openButton.Click:Connect(function()
    widget.Enabled = not widget.Enabled
end)
