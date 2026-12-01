-- DevHub Studio Plugin
-- Studio may request HTTP permission when the plugin first connects.
local HttpService = game:GetService("HttpService")
local Api = require(script.Parent:WaitForChild("Api"))
local Explorer = require(script.Parent:WaitForChild("Explorer"))
local Scripts = require(script.Parent:WaitForChild("Scripts"))
local toolbar = plugin:CreateToolbar("DevHub")
local openButton = toolbar:CreateButton("DevHub", "Connect Roblox Studio to DevHub", "rbxassetid://4458901886")
openButton.ClickableWhenViewportHidden = true

local ENDPOINT = "https://robloxdev-hub-sigma.vercel.app/connect/api"
local VERSION = "0.5.0"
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

local widgetInfo = DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Float, true, false, 420, 320, 320, 240)
local widget = plugin:CreateDockWidgetPluginGui("DevHubConnectWidget", widgetInfo)
widget.Title = "DevHub"
widget.Enabled = false

-- Estrutura esperada:
-- DevHub
--   Main.lua
--   Api.lua
--   Explorer.lua
--   Scripts.lua
--   MainUI
--     Main
--       ConnectButton
--       Code
--         VerifyCode
local mainUI = script.Parent:WaitForChild("MainUI")
local mainTemplate = mainUI:WaitForChild("Main")
local mainFrame = mainTemplate:Clone()
mainFrame.Name = "Main"
mainFrame.Size = UDim2.fromScale(1, 1)
mainFrame.AnchorPoint = Vector2.new(0.5, 0.5)
mainFrame.Position = UDim2.fromScale(0.5, 0.5)
mainFrame.Visible = true
mainFrame.Parent = widget

local connectButton = mainFrame:WaitForChild("ConnectButton")
local codeFrame = mainFrame:WaitForChild("Code")
local codeLabel = codeFrame:WaitForChild("VerifyCode")

codeFrame.Visible = false
connectButton.Visible = true

local function findOrCreateLabel(name, defaultText, position, size)
    local label = mainFrame:FindFirstChild(name, true)
    if not label then
        label = Instance.new("TextLabel")
        label.Name = name
        label.BackgroundTransparency = 1
        label.Position = position
        label.Size = size
        label.Font = Enum.Font.Gotham
        label.TextSize = 12
        label.TextColor3 = Color3.fromRGB(170, 178, 190)
        label.TextXAlignment = Enum.TextXAlignment.Left
        label.Parent = mainFrame
    end
    label.Text = defaultText
    return label
end

local status = findOrCreateLabel("Status", "Desconectado", UDim2.fromOffset(12, 8), UDim2.new(1, -24, 0, 22))
local details = findOrCreateLabel("Details", "Clique em conectar para gerar seu código.", UDim2.fromOffset(12, 34), UDim2.new(1, -24, 0, 42))

local function findOrCreateButton(name, text, color, position)
    local button = mainFrame:FindFirstChild(name, true)
    if not button then
        button = Instance.new("TextButton")
        button.Name = name
        button.Position = position
        button.Size = UDim2.new(0.48, -4, 0, 34)
        button.BackgroundColor3 = color
        button.TextColor3 = Color3.new(1, 1, 1)
        button.Font = Enum.Font.GothamMedium
        button.TextSize = 12
        button.Text = text
        button.Parent = mainFrame
    end
    button.Visible = false
    return button
end

local approve = findOrCreateButton("ApproveButton", "Autorizar escrita", Color3.fromRGB(73, 112, 84), UDim2.new(0, 12, 1, -42))
local reject = findOrCreateButton("RejectButton", "Recusar", Color3.fromRGB(75, 48, 52), UDim2.new(0.52, 4, 1, -42))

local function setStatus(message)
    status.Text = message
end

local request = Api.createRequest(HttpService, ENDPOINT)

local function postMessage(target, payload)
    request("send", { sessionId = sessionId, token = token, actor = "plugin", target = target, payload = payload })
end

local hashSource = Api.hashSource

local function objectId(instance)
    local existing = objectIds[instance]
    if existing then return existing end
    nextObjectId += 1
    local id = "i" .. tostring(nextObjectId)
    objectIds[instance] = id
    objectsById[id] = instance
    return id
end

local function propertyValue(instance, property)
    return Explorer.propertyValue(instance, property)
end

local function snapshotNode(instance)
    return {
        id = objectId(instance),
        parentId = instance.Parent and instance.Parent ~= game and objectId(instance.Parent) or nil,
        name = instance.Name,
        className = instance.ClassName,
        hasChildren = #instance:GetChildren() > 0,
        properties = Explorer.snapshotProperties(instance),
    }
end

local function sendTree()
    if snapshotInProgress then return false end
    snapshotInProgress = true

    local snapshotId = HttpService:GenerateGUID(false)
    local all = game:GetDescendants()
    local chunk = {}
    local chunkIndex = 0

    local ok, err = pcall(function()
        for _, instance in ipairs(all) do
            if watchInstance then watchInstance(instance) end
            table.insert(chunk, snapshotNode(instance))

            -- Blocos menores evitam ultrapassar o limite de 64 KB da API.
            if #chunk >= 12 then
                chunkIndex += 1
                postMessage("web", {
                    type = "tree:chunk",
                    requestId = snapshotId,
                    chunkIndex = chunkIndex,
                    totalNodes = #all,
                    nodes = chunk,
                    done = false,
                })
                chunk = {}
            end
        end

        chunkIndex += 1
        postMessage("web", {
            type = "tree:chunk",
            requestId = snapshotId,
            chunkIndex = chunkIndex,
            totalNodes = #all,
            nodes = chunk,
            done = true,
        })
    end)

    snapshotInProgress = false
    if not ok then
        details.Text = "Falha ao sincronizar Explorer: " .. tostring(err)
        return false
    end

    initialSnapshotSent = true
    for _, event in ipairs(pendingSyncEvents) do
        local sent, sendError = pcall(postMessage, "web", event)
        if not sent then
            details.Text = "Árvore enviada; falha ao sincronizar alterações: " .. tostring(sendError)
        end
    end
    table.clear(pendingSyncEvents)
    details.Text = "Explorer sincronizado · " .. tostring(#all) .. " objetos."
    return true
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
            if Scripts.isScript(instance) then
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
        if Scripts.isScript(instance) then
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
        if not target or not Scripts.isScript(target) then
            respondError(payload.requestId, "Script não encontrado.")
            return
        end
        local ok, source = Scripts.read(target)
        if not ok then respondError(payload.requestId, "Sem permissão para ler este script.") return end
        postMessage("web", { type = "script:read:result", requestId = payload.requestId, source = source, hash = hashSource(source), objectId = objectId(target) })
        return
    end

    if payload.type == "script:write" then
        local target = payload.objectId and objectsById[tostring(payload.objectId)] or resolvePath(payload.path)
        if not target or not Scripts.isScript(target) then
            respondError(payload.requestId, "Script não encontrado.")
            return
        end
        local ok, currentSource = Scripts.read(target)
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

approve.Activated:Connect(function()
    local pending = pendingWrite
    if not pending then return end
    approve.Visible = false
    reject.Visible = false
    pendingWrite = nil
    local ok, err = Scripts.write(pending.target, pending.source)
    if ok then
        postMessage("web", { type = "script:write:result", requestId = pending.requestId, hash = hashSource(pending.source) })
        details.Text = "Código atualizado no Roblox Studio."
    else
        respondError(pending.requestId, tostring(err))
        details.Text = "Não foi possível atualizar o script."
    end
end)

reject.Activated:Connect(function()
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
    codeLabel.Text = tostring(data.pairingCode or "------")
    connectButton.Visible = false
    codeFrame.Visible = true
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

connectButton.Activated:Connect(function()
    if running or sessionId then return end

    connectButton.Active = false
    connectButton.AutoButtonColor = false
    connectButton.Visible = false
    codeFrame.Visible = true
    details.Text = "Gerando código de pareamento..."

    local ok, err = pcall(connect)
    if not ok then
        running = false
        sessionId = nil
        token = nil
        connectButton.Active = true
        connectButton.AutoButtonColor = true
        connectButton.Visible = true
        codeFrame.Visible = false
        setStatus("Falha ao conectar")
        details.Text = tostring(err)
        return
    end

    details.Text = "Digite o código mostrado acima no DevHub."
end)

openButton.Click:Connect(function()
    widget.Enabled = not widget.Enabled
end)
