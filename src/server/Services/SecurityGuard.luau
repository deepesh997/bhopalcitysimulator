--!strict
-- Server-side rate limiting and strict payload validation helper.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))

local SecurityGuard = {}

local lastCallTimestamps: { [number]: { [string]: number } } = {}

function SecurityGuard.checkRateLimit(player: Player, actionName: string, overrideCooldown: number?): boolean
	local cooldown = overrideCooldown or Config.RateLimits[actionName] or 0.5
	local now = os.clock()
	local userId = player.UserId

	local bucket = lastCallTimestamps[userId]
	if not bucket then
		bucket = {}
		lastCallTimestamps[userId] = bucket
	end

	local last = bucket[actionName]
	if last and (now - last) < cooldown then
		return false
	end

	bucket[actionName] = now
	return true
end

function SecurityGuard.clearPlayer(player: Player)
	lastCallTimestamps[player.UserId] = nil
end

function SecurityGuard.isValidNonEmptyString(value: any, maxLen: number?): boolean
	if typeof(value) ~= "string" then
		return false
	end
	local len = #value
	if len == 0 then
		return false
	end
	if maxLen and len > maxLen then
		return false
	end
	return true
end

function SecurityGuard.isFiniteNonNegativeInt(value: any): boolean
	if typeof(value) ~= "number" then
		return false
	end
	if value ~= value or value == math.huge or value == -math.huge then
		return false
	end
	return value >= 0 and math.floor(value) == value
end

return SecurityGuard
