-- Api.lua
-- Centraliza as chamadas HTTP e o hash usado para evitar sobrescritas.
local Api = {}

function Api.createRequest(httpService, endpoint)
    return function(action, fields)
        local body = fields or {}
        body.action = action

        local response = httpService:RequestAsync({
            Url = endpoint,
            Method = "POST",
            Headers = { ["Content-Type"] = "application/json" },
            Body = httpService:JSONEncode(body),
        })

        if not response.Success then
            error("DevHub API respondeu HTTP " .. tostring(response.StatusCode))
        end

        local decoded = httpService:JSONDecode(response.Body)
        if decoded.error then
            error(decoded.error)
        end

        return decoded
    end
end

function Api.hashSource(source)
    local a, b = 1, 0
    for index = 1, #source do
        a = (a + string.byte(source, index)) % 65521
        b = (b + a) % 65521
    end
    return string.format("%08x", b * 65536 + a)
end

return Api
