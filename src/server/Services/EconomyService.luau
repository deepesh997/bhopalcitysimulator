--!strict
-- Server-authoritative economy ledger for virtual INR (₹) currency, XP, and level.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))

local ProfileService = require(script.Parent.ProfileService)
local RemoteRegistry = require(script.Parent.RemoteRegistry)

local EconomyService = {}

function EconomyService.syncPlayer(player: Player)
	local profile = ProfileService.getProfile(player)
	if not profile then
		return
	end
	local ev = RemoteRegistry.getEvent(RemoteNames.ProfileSync)
	ev:FireClient(player, ProfileService.toSnapshot(profile))
end

function EconomyService.notifyToast(player: Player, kind: string, textEn: string, textHi: string)
	local ev = RemoteRegistry.getEvent(RemoteNames.ToastNotify)
	ev:FireClient(player, {
		kind = kind,
		textEn = textEn,
		textHi = textHi,
	})
end

function EconomyService.creditCash(player: Player, amount: number, reason: string?): boolean
	if typeof(amount) ~= "number" or amount <= 0 or amount ~= amount or amount == math.huge then
		return false
	end
	local profile = ProfileService.getProfile(player)
	if not profile then
		return false
	end

	local whole = math.floor(amount)
	if whole <= 0 then
		return false
	end

	profile.cash += whole
	profile.totalEarned += whole
	ProfileService.markDirty(player)
	EconomyService.syncPlayer(player)
	if reason then
		print(string.format("[Economy] +%d INR for %s (%s)", whole, player.Name, reason))
	end
	return true
end

function EconomyService.debitCash(player: Player, amount: number, reason: string?): boolean
	if typeof(amount) ~= "number" or amount <= 0 or amount ~= amount or amount == math.huge then
		return false
	end
	local profile = ProfileService.getProfile(player)
	if not profile then
		return false
	end

	local whole = math.floor(amount)
	if whole <= 0 or profile.cash < whole then
		return false
	end

	profile.cash -= whole
	ProfileService.markDirty(player)
	EconomyService.syncPlayer(player)
	if reason then
		print(string.format("[Economy] -%d INR for %s (%s)", whole, player.Name, reason))
	end
	return true
end

function EconomyService.awardRideCompletion(player: Player, fare: number, xpGain: number): boolean
	local profile = ProfileService.getProfile(player)
	if not profile then
		return false
	end

	local wholeFare = math.max(0, math.floor(fare))
	local wholeXp = math.max(0, math.floor(xpGain))
	profile.cash += wholeFare
	profile.totalEarned += wholeFare
	profile.completedRides += 1
	profile.xp += wholeXp

	local expectedLevel = math.clamp(1 + math.floor(profile.xp / Config.XpPerLevel), 1, Config.MaxLevel)
	local leveledUp = expectedLevel > profile.level
	profile.level = expectedLevel

	ProfileService.markDirty(player)
	EconomyService.syncPlayer(player)

	if leveledUp then
		EconomyService.notifyToast(
			player,
			"success",
			string.format("Level Up! Now Level %d", profile.level),
			string.format("लेवल अप! अब लेवल %d", profile.level)
		)
	end
	return true
end

function EconomyService.ownsVehicle(player: Player, vehicleId: string): boolean
	local profile = ProfileService.getProfile(player)
	if not profile then
		return false
	end
	for _, ownedId in profile.ownedVehicles do
		if ownedId == vehicleId then
			return true
		end
	end
	return false
end

function EconomyService.setLanguage(player: Player, mode: string): boolean
	if mode ~= "bilingual" and mode ~= "en" and mode ~= "hi" then
		return false
	end
	local profile = ProfileService.getProfile(player)
	if not profile then
		return false
	end
	profile.settings.language = mode
	ProfileService.markDirty(player)
	EconomyService.syncPlayer(player)
	return true
end

return EconomyService
