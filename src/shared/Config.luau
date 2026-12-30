--!strict
-- Central gameplay, economy, security, and world configuration constants.

local Config = {}

Config.GameName = "Bhopal City Simulator"
Config.GameNameHi = "भोपाल सिटी सिम्युलेटर"
Config.AttributionText = "Map data © OpenStreetMap contributors (ODbL 1.0)"

-- Persistence
Config.DataStoreName = "BhopalCityProfile_v1"
Config.ProfileSchemaVersion = 1
Config.AutosaveIntervalSec = 60
Config.SaveRetryAttempts = 3
Config.SaveBackoffBaseSec = 1.5
Config.ShutdownSaveBudgetSec = 15

-- Economy (virtual INR / ₹ only)
Config.StartingCash = 500
Config.StartingBankBalance = 0
Config.XpPerLevel = 250
Config.MaxLevel = 100

-- Vehicle definitions (Slice 1 ships Starter Auto-Rickshaw)
Config.Vehicles = {
	auto_rickshaw_starter = {
		id = "auto_rickshaw_starter",
		nameEn = "Bhopal Auto-Rickshaw",
		nameHi = "भोपाल ऑटो-रिक्शा",
		price = 0,
		maxSpeed = 62,
		torque = 18,
		turnSpeed = 2.6,
		seats = 3,
	},
}

-- Taxi / Auto-rickshaw job tuning
Config.Job = {
	typeId = "auto_rickshaw",
	baseFare = 80,
	farePerStud = 0.25,
	minFare = 110,
	maxFare = 450,
	xpRewardBase = 35,
	checkpointRadius = 26,
	cooldownSec = 3,
	-- Anti-teleport / sanity limit (studs per second allowed above nominal maxSpeed)
	maxReasonableSpeedStudsPerSec = 110,
	minStepDurationSec = 1.5,
}

-- Server-side RemoteEvent rate limits (seconds between accepted requests)
Config.RateLimits = {
	RequestSpawnVehicle = 3.0,
	RequestStartJob = 2.0,
	RequestCancelJob = 2.0,
	RequestClaimStep = 0.5,
	RequestLanguage = 1.0,
	RequestHonk = 1.2,
}

-- Slice 1 world geometry constants (Upper Lake & VIP Road district)
Config.World = {
	RoadY = 1.0,
	WaterY = -1.6,
	RoadWidth = 28,
	FootpathWidth = 6,
	SpawnPosition = Vector3.new(-16, 4.0, 26),
	StarterVehicleSpawn = Vector3.new(0, 3.2, 22),
}

return Config
