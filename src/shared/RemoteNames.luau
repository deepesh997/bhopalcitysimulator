--!strict
-- Single source of truth for RemoteEvent names.

local RemoteNames = {
	FolderName = "Remotes",

	-- Server -> Client
	ProfileSync = "ProfileSync",
	JobStateSync = "JobStateSync",
	ToastNotify = "ToastNotify",

	-- Client -> Server
	RequestSpawnVehicle = "RequestSpawnVehicle",
	RequestStartJob = "RequestStartJob",
	RequestCancelJob = "RequestCancelJob",
	RequestClaimStep = "RequestClaimStep",
	RequestLanguage = "RequestLanguage",
	RequestHonk = "RequestHonk",
}

return RemoteNames
