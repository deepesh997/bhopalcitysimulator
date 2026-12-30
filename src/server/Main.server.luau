--!strict
-- Server bootstrap entrypoint for Bhopal City Simulator (Slice 1).

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))

local Services = script.Parent:WaitForChild("Services")
local RemoteRegistry = require(Services:WaitForChild("RemoteRegistry"))
local SecurityGuard = require(Services:WaitForChild("SecurityGuard"))
local ProfileService = require(Services:WaitForChild("ProfileService"))
local EconomyService = require(Services:WaitForChild("EconomyService"))
local VehicleService = require(Services:WaitForChild("VehicleService"))
local TaxiJobService = require(Services:WaitForChild("TaxiJobService"))
local WorldBuilder = require(Services:WaitForChild("WorldBuilder"))

-- 1. Initialize infrastructure & world
RemoteRegistry.init()
ProfileService.init()
WorldBuilder.build()
VehicleService.init()
TaxiJobService.init()

-- 2. Wire language preference remote
local langRemote = RemoteRegistry.getEvent(RemoteNames.RequestLanguage)
langRemote.OnServerEvent:Connect(function(player: Player, mode: any)
	if not SecurityGuard.checkRateLimit(player, RemoteNames.RequestLanguage) then
		return
	end
	if not SecurityGuard.isValidNonEmptyString(mode, 16) then
		return
	end
	EconomyService.setLanguage(player, mode)
end)

-- 3. Player lifecycle
local function onPlayerAdded(player: Player)
	ProfileService.loadPlayer(player)
	EconomyService.syncPlayer(player)
	TaxiJobService.syncIdle(player)

	-- Spawn starter auto-rickshaw near Boat Club Promenade
	local offsetX = (player.UserId % 5) * 8 - 8
	VehicleService.spawnVehicleForPlayer(
		player,
		"auto_rickshaw_starter",
		CFrame.new(Config.World.StarterVehicleSpawn + Vector3.new(offsetX, 0, 0))
	)
end

local function onPlayerRemoving(player: Player)
	TaxiJobService.clearPlayer(player)
	VehicleService.removePlayerVehicle(player)
	SecurityGuard.clearPlayer(player)
	ProfileService.releasePlayer(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(onPlayerRemoving)

for _, existingPlayer in Players:GetPlayers() do
	task.spawn(onPlayerAdded, existingPlayer)
end

-- 4. Start autosave loop & bind shutdown save
ProfileService.startAutosave()
game:BindToClose(function()
	ProfileService.saveAllOnShutdown()
end)

print("[BhopalCitySimulator] Server initialized — Slice 1 (Upper Lake & VIP Road).")
