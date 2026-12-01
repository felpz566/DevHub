-- Explorer.lua
-- Serialização de propriedades para a árvore do Roblox Studio.
local Explorer = {}

function Explorer.vector(value)
    return { x = value.X, y = value.Y, z = value.Z }
end

function Explorer.color(value)
    return { r = value.R, g = value.G, b = value.B }
end

function Explorer.propertyValue(instance, property)
    local ok, value = pcall(function()
        return instance[property]
    end)
    if not ok then return nil end

    if typeof(value) == "Vector3" then
        return Explorer.vector(value)
    end
    if typeof(value) == "Color3" then
        return Explorer.color(value)
    end
    if typeof(value) == "EnumItem" then
        return tostring(value)
    end
    if typeof(value) == "CFrame" then
        return {
            position = Explorer.vector(value.Position),
            orientation = Explorer.vector(value:ToOrientation()),
        }
    end
    if typeof(value) == "number" or typeof(value) == "string" or typeof(value) == "boolean" then
        return value
    end
    return nil
end

function Explorer.snapshotProperties(instance)
    local props = {
        Name = instance.Name,
        Archivable = instance.Archivable,
    }

    if instance:IsA("BasePart") then
        props.Position = Explorer.vector(instance.Position)
        props.Size = Explorer.vector(instance.Size)
        props.Orientation = Explorer.vector(instance.Orientation)
        props.Color = Explorer.color(instance.Color)
        props.Material = tostring(instance.Material)
        props.Transparency = instance.Transparency
        props.Reflectance = instance.Reflectance
        props.Anchored = instance.Anchored
        props.CanCollide = instance.CanCollide
    elseif instance:IsA("LuaSourceContainer") then
        props.Disabled = instance.Disabled
    end

    return props
end

return Explorer
