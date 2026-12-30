--!strict
-- Server-authoritative DataStore persistence for Bhopal City Simulator.
-- Includes schema versioning, migrations, validation, retry backoff,
-- dirty-flag autosave, PlayerRemoving save, BindToClose bounded save,
-- and safe in-memory fallback for unpublished Studio sessions.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Types = require(Shared:WaitForChild("Types"))

local ProfileService = {}

local profileStore: DataStore? = nil
local useMockStore = false
local mockStorage: { [string]: any } = {}

local profiles: { [number]: Types.PlayerProfile } = {}
local dirtyFlags: { [number]: boolean } = {}
local savingFlags: { [number]: boolean } = {}
local onProfileLoadedCallbacks: { (Player, Types.PlayerProfile) -> () } = {}

local function createDefaultProfile(): Types.PlayerProfile
	return {
		schemaVersion = Config.ProfileSchemaVersion,
		cash = Config.StartingCash,
		bankBalance = Config.StartingBankBalance,
		xp = 0,
		level = 1,
		completedRides = 0,
		totalEarned = 0,
		ownedVehicles = { "auto_rickshaw_starter" },
		settings = {
			language = "bilingual",
		},
		lastSavedAt = os.time(),
	}
end

local function sanitizeNumber(value: any, fallback: number, minVal: number): number
	if typeof(value) ~= "number" or value ~= value or value == math.huge or value == -math.huge then
		return fallback
	end
	local floored = math.floor(value)
	if floored < minVal then
		return minVal
	end
	return floored
end

local function migrateAndValidate(raw: any): Types.PlayerProfile
	local defaults = createDefaultProfile()
	if typeof(raw) ~= "table" then
		return defaults
	end

	-- Future schema migrations run sequentially here when ProfileSchemaVersion > 1
	local version = sanitizeNumber(raw.schemaVersion, 1, 1)
	if version < Config.ProfileSchemaVersion then
		raw.schemaVersion = Config.ProfileSchemaVersion
	end

	local owned: { string } = {}
	local seen: { [string]: boolean } = {}
	if typeof(raw.ownedVehicles) == "table" then
		for _, v in raw.ownedVehicles do
			if typeof(v) == "string" and Config.Vehicles[v] and not seen[v] then
				seen[v] = true
				table.insert(owned, v)
			end
		end
	end
	if not seen["auto_rickshaw_starter"] then
		table.insert(owned, 1, "auto_rickshaw_starter")
	end

	local lang: Types.LanguageMode = "bilingual"
	if typeof(raw.settings) == "table" then
		local candidate = raw.settings.language
		if candidate == "bilingual" or candidate == "en" or candidate == "hi" then
			lang = candidate
		end
	end

	return {
		schemaVersion = Config.ProfileSchemaVersion,
		cash = sanitizeNumber(raw.cash, defaults.cash, 0),
		bankBalance = sanitizeNumber(raw.bankBalance, defaults.bankBalance, 0),
		xp = sanitizeNumber(raw.xp, 0, 0),
		level = math.clamp(sanitizeNumber(raw.level, 1, 1), 1, Config.MaxLevel),
		completedRides = sanitizeNumber(raw.completedRides, 0, 0),
		totalEarned = sanitizeNumber(raw.totalEarned, 0, 0),
		ownedVehicles = owned,
		settings = {
			language = lang,
		},
		lastSavedAt = sanitizeNumber(raw.lastSavedAt, os.time(), 0),
	}
end

local function getKey(userId: number): string
	return "player_" .. tostring(userId)
end

local function deepCopy(tbl: any): any
	if typeof(tbl) ~= "table" then
		return tbl
	end
	local copy = {}
	for k, v in tbl do
		copy[k] = deepCopy(v)
	end
	return copy
end

function ProfileService.init()
	if game.GameId == 0 then
		useMockStore = true
		warn("[ProfileService] Unpublished place detected (GameId == 0). Using in-memory mock DataStore.")
		return
	end

	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(Config.DataStoreName)
	end)

	if ok and result then
		profileStore = result
		useMockStore = false
	else
		useMockStore = true
		warn("[ProfileService] DataStore unavailable; falling back to in-memory mock store: " .. tostring(result))
	end
end

function ProfileService.onProfileLoaded(cb: (Player, Types.PlayerProfile) -> ())
	table.insert(onProfileLoadedCallbacks, cb)
end

function ProfileService.loadPlayer(player: Player): Types.PlayerProfile
	local key = getKey(player.UserId)
	local rawData: any = nil

	if useMockStore or not profileStore then
		rawData = deepCopy(mockStorage[key])
	else
		local store = profileStore
		for attempt = 1, Config.SaveRetryAttempts do
			local ok, result = pcall(function()
				return store:GetAsync(key)
			end)
			if ok then
				rawData = result
				break
			end
			warn(string.format("[ProfileService] GetAsync failed for %s (attempt %d): %s", key, attempt, tostring(result)))
			if attempt < Config.SaveRetryAttempts then
				task.wait(Config.SaveBackoffBaseSec * attempt)
			end
		end
	end

	local profile = migrateAndValidate(rawData)
	profiles[player.UserId] = profile
	dirtyFlags[player.UserId] = false

	for _, cb in onProfileLoadedCallbacks do
		task.spawn(cb, player, profile)
	end

	return profile
end

function ProfileService.getProfile(player: Player): Types.PlayerProfile?
	return profiles[player.UserId]
end

function ProfileService.markDirty(player: Player)
	if profiles[player.UserId] then
		dirtyFlags[player.UserId] = true
	end
end

function ProfileService.toSnapshot(profile: Types.PlayerProfile): Types.ProfileSnapshot
	return {
		cash = profile.cash,
		xp = profile.xp,
		level = profile.level,
		completedRides = profile.completedRides,
		totalEarned = profile.totalEarned,
		language = profile.settings.language,
	}
end

function ProfileService.savePlayer(player: Player, force: boolean?): boolean
	local userId = player.UserId
	local profile = profiles[userId]
	if not profile then
		return false
	end
	if not force and not dirtyFlags[userId] then
		return true
	end
	if savingFlags[userId] then
		return false
	end

	savingFlags[userId] = true
	profile.lastSavedAt = os.time()
	local payload = deepCopy(profile)
	local key = getKey(userId)
	local success = false

	if useMockStore or not profileStore then
		mockStorage[key] = payload
		success = true
	else
		local store = profileStore
		for attempt = 1, Config.SaveRetryAttempts do
			local ok, err = pcall(function()
				store:UpdateAsync(key, function()
					return payload
				end)
			end)
			if ok then
				success = true
				break
			end
			warn(string.format("[ProfileService] UpdateAsync failed for %s (attempt %d): %s", key, attempt, tostring(err)))
			if attempt < Config.SaveRetryAttempts then
				task.wait(Config.SaveBackoffBaseSec * attempt)
			end
		end
	end

	savingFlags[userId] = nil
	if success then
		dirtyFlags[userId] = false
	end
	return success
end

function ProfileService.releasePlayer(player: Player)
	ProfileService.savePlayer(player, true)
	profiles[player.UserId] = nil
	dirtyFlags[player.UserId] = nil
	savingFlags[player.UserId] = nil
end

function ProfileService.startAutosave()
	task.spawn(function()
		while true do
			task.wait(Config.AutosaveIntervalSec)
			for _, player in Players:GetPlayers() do
				if dirtyFlags[player.UserId] then
					task.spawn(ProfileService.savePlayer, player, false)
				end
			end
		end
	end)
end

function ProfileService.saveAllOnShutdown()
	local deadline = os.clock() + Config.ShutdownSaveBudgetSec
	local pending = 0
	for _, player in Players:GetPlayers() do
		pending += 1
		task.spawn(function()
			ProfileService.savePlayer(player, true)
			pending -= 1
		end)
	end
	while pending > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
end

return ProfileService
