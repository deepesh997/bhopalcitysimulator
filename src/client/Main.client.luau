--!strict
-- Client bootstrap entrypoint for Bhopal City Simulator (Slice 1).

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))

local Controllers = script.Parent:WaitForChild("Controllers")
local HudController = require(Controllers:WaitForChild("HudController"))
local GpsController = require(Controllers:WaitForChild("GpsController"))
local VehicleController = require(Controllers:WaitForChild("VehicleController"))

HudController.init()
GpsController.init()
VehicleController.init()

local remotes = ReplicatedStorage:WaitForChild(RemoteNames.FolderName)

remotes:WaitForChild(RemoteNames.ProfileSync).OnClientEvent:Connect(function(snapshot)
	HudController.updateProfile(snapshot)
end)

remotes:WaitForChild(RemoteNames.JobStateSync).OnClientEvent:Connect(function(snapshot)
	HudController.updateJob(snapshot)
	GpsController.setJobTarget(snapshot)
end)

remotes:WaitForChild(RemoteNames.ToastNotify).OnClientEvent:Connect(function(payload)
	HudController.showToast(payload)
end)

print("[BhopalCitySimulator] Client initialized — Slice 1.")
