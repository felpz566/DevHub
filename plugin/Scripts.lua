-- Scripts.lua
-- Operações de leitura e escrita de código Luau no Studio.
local Scripts = {}

function Scripts.isScript(instance)
    return typeof(instance) == "Instance" and instance:IsA("LuaSourceContainer")
end

function Scripts.read(instance)
    if not Scripts.isScript(instance) then
        return false, "O objeto selecionado não é um script."
    end
    return pcall(function()
        return instance.Source
    end)
end

function Scripts.write(instance, source)
    if not Scripts.isScript(instance) then
        return false, "O objeto selecionado não é um script."
    end
    return pcall(function()
        instance.Source = source
    end)
end

return Scripts
