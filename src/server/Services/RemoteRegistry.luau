--!strict
-- Creates and exposes ReplicatedStorage.Remotes for server & client communication.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))

local RemoteRegistry = {}

local remotesFolder: Folder? = nil
local events: { [string]: RemoteEvent } = {}

local EVENT_KEYS = {
	RemoteNames.ProfileSync,
	RemoteNames.JobStateSync,
	RemoteNames.ToastNotify,
	RemoteNames.RequestSpawnVehicle,
	RemoteNames.RequestStartJob,
	RemoteNames.RequestCancelJob,
	RemoteNames.RequestClaimStep,
	RemoteNames.RequestLanguage,
	RemoteNames.RequestHonk,
}

function RemoteRegistry.init()
	if remotesFolder then
		return
	end

	local existing = ReplicatedStorage:FindFirstChild(RemoteNames.FolderName)
	local folder: Folder
	if existing and existing:IsA("Folder") then
		folder = existing
	else
		folder = Instance.new("Folder")
		folder.Name = RemoteNames.FolderName
		folder.Parent = ReplicatedStorage
	end

	for _, name in EVENT_KEYS do
		local found = folder:FindFirstChild(name)
		local ev: RemoteEvent
		if found and found:IsA("RemoteEvent") then
			ev = found
		else
			ev = Instance.new("RemoteEvent")
			ev.Name = name
			ev.Parent = folder
		end
		events[name] = ev
	end

	remotesFolder = folder
end

function RemoteRegistry.getEvent(name: string): RemoteEvent
	if not remotesFolder then
		RemoteRegistry.init()
	end
	local ev = events[name]
	assert(ev, "Unknown RemoteEvent requested: " .. tostring(name))
	return ev
end

return RemoteRegistry
