--!strict
-- Server-authoritative Auto-Rickshaw / Taxi employment mission service.
-- Validates proximity, minimum elapsed travel time (anti-teleport), and cooldowns.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local BhopalLocations = require(Shared:WaitForChild("BhopalLocations"))
local JobDefinitions = require(Shared:WaitForChild("JobDefinitions"))
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))
local Types = require(Shared:WaitForChild("Types"))

local EconomyService = require(script.Parent.EconomyService)
local SecurityGuard = require(script.Parent.SecurityGuard)
local RemoteRegistry = require(script.Parent.RemoteRegistry)

local TaxiJobService = {}

type ActiveMission = {
	jobType: string,
	stage: "pickup" | "dropoff",
	pickupId: string,
	dropoffId: string,
	fare: number,
	startedAt: number,
	stageStartedAt: number,
	stageStartPos: Vector3,
	marker: Part?,
}

local missions: { [number]: ActiveMission } = {}
local lastCompletedAt: { [number]: number } = {}
local markersFolder: Folder? = nil
local rng = Random.new()

local function getMarkersFolder(): Folder
	if markersFolder and markersFolder.Parent then
		return markersFolder
	end
	local existing = workspace:FindFirstChild("JobMarkers")
	if existing and existing:IsA("Folder") then
		markersFolder = existing
		return existing
	end
	local folder = Instance.new("Folder")
	folder.Name = "JobMarkers"
	folder.Parent = workspace
	markersFolder = folder
	return folder
end

local function createMarker(userId: number, pos: Vector3, isDropoff: boolean, titleEn: string, titleHi: string): Part
	local part = Instance.new("Part")
	part.Name = string.format("JobMarker_%d", userId)
	part.Shape = Enum.PartType.Cylinder
	part.Size = Vector3.new(0.8, 18, 18)
	part.CFrame = CFrame.new(pos + Vector3.new(0, 0.5, 0)) * CFrame.Angles(0, 0, math.rad(90))
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.Material = Enum.Material.Neon
	part.Transparency = 0.35
	part.Color = if isDropoff then Color3.fromRGB(16, 185, 129) else Color3.fromRGB(245, 158, 11)

	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.new(0, 220, 0, 56)
	bb.StudsOffset = Vector3.new(0, 12, 0)
	bb.AlwaysOnTop = true
	bb.MaxDistance = 420
	bb.Parent = part

	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundColor3 = Color3.fromRGB(18, 24, 32)
	label.BackgroundTransparency = 0.2
	label.TextColor3 = part.Color
	label.Font = Enum.Font.GothamBold
	label.TextScaled = true
	label.Text = if isDropoff
		then string.format("DROP-OFF • %s\n%s", titleEn, titleHi)
		else string.format("PICKUP • %s\n%s", titleEn, titleHi)
	label.Parent = bb

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = label

	part.Parent = getMarkersFolder()
	return part
end

local function destroyMarker(mission: ActiveMission?)
	if mission and mission.marker and mission.marker.Parent then
		mission.marker:Destroy()
		mission.marker = nil
	end
end

local function getPlayerPosition(player: Player): Vector3?
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if hrp and hrp:IsA("BasePart") then
		return hrp.Position
	end
	return nil
end

local function syncJobState(player: Player)
	local ev = RemoteRegistry.getEvent(RemoteNames.JobStateSync)
	local mission = missions[player.UserId]
	if not mission then
		local idle: Types.JobStateSnapshot = {
			status = "idle",
			jobType = nil,
			pickupId = nil,
			pickupNameEn = nil,
			pickupNameHi = nil,
			dropoffId = nil,
			dropoffNameEn = nil,
			dropoffNameHi = nil,
			targetPosition = nil,
			estimatedFare = 0,
			messageEn = "Board your Auto-Rickshaw and start a fare",
			messageHi = "ऑटो-रिक्शा में बैठें और सवारी शुरू करें",
		}
		ev:FireClient(player, idle)
		return
	end

	local pickup = BhopalLocations.getById(mission.pickupId)
	local dropoff = BhopalLocations.getById(mission.dropoffId)
	local targetPos = if mission.stage == "pickup" and pickup
		then pickup.position
		elseif dropoff then dropoff.position
		else nil

	local snapshot: Types.JobStateSnapshot = {
		status = mission.stage,
		jobType = mission.jobType,
		pickupId = mission.pickupId,
		pickupNameEn = pickup and pickup.nameEn or mission.pickupId,
		pickupNameHi = pickup and pickup.nameHi or mission.pickupId,
		dropoffId = mission.dropoffId,
		dropoffNameEn = dropoff and dropoff.nameEn or mission.dropoffId,
		dropoffNameHi = dropoff and dropoff.nameHi or mission.dropoffId,
		targetPosition = targetPos,
		estimatedFare = mission.fare,
		messageEn = if mission.stage == "pickup"
			then "Drive to pickup passenger"
			else "Drop passenger at destination",
		messageHi = if mission.stage == "pickup"
			then "यात्री को लेने जाएं"
			else "यात्री को गंतव्य पर छोड़ें",
	}
	ev:FireClient(player, snapshot)
end

function TaxiJobService.startJob(player: Player, jobType: string): boolean
	if jobType ~= Config.Job.typeId then
		EconomyService.notifyToast(player, "error", "Invalid job type.", "अमान्य कार्य।")
		return false
	end
	if missions[player.UserId] then
		EconomyService.notifyToast(player, "warning", "Finish or cancel your current fare first.", "पहले वर्तमान सवारी पूरी या रद्द करें।")
		return false
	end

	local lastDone = lastCompletedAt[player.UserId]
	if lastDone and (os.clock() - lastDone) < Config.Job.cooldownSec then
		EconomyService.notifyToast(player, "warning", "Next fare available shortly.", "अगली सवारी शीघ्र उपलब्ध होगी।")
		return false
	end

	local pos = getPlayerPosition(player)
	if not pos then
		return false
	end

	local pickupId, dropoffId, fare = JobDefinitions.pickRandomRoute(rng)
	local pickup = BhopalLocations.getById(pickupId)
	if not pickup then
		return false
	end

	local now = os.clock()
	local mission: ActiveMission = {
		jobType = jobType,
		stage = "pickup",
		pickupId = pickupId,
		dropoffId = dropoffId,
		fare = fare,
		startedAt = now,
		stageStartedAt = now,
		stageStartPos = pos,
		marker = createMarker(player.UserId, pickup.position, false, pickup.nameEn, pickup.nameHi),
	}
	missions[player.UserId] = mission
	syncJobState(player)
	EconomyService.notifyToast(
		player,
		"info",
		string.format("New Fare: ₹%d — head to %s", fare, pickup.nameEn),
		string.format("नई सवारी: ₹%d — %s जाएं", fare, pickup.nameHi)
	)
	return true
end

function TaxiJobService.cancelJob(player: Player)
	local mission = missions[player.UserId]
	if not mission then
		return
	end
	destroyMarker(mission)
	missions[player.UserId] = nil
	syncJobState(player)
	EconomyService.notifyToast(player, "info", "Fare cancelled.", "सवारी रद्द कर दी गई।")
end

local function isTravelTimePlausible(startPos: Vector3, currentPos: Vector3, elapsedSec: number): boolean
	if elapsedSec < Config.Job.minStepDurationSec then
		return false
	end
	local horizontalDist = Vector3.new(currentPos.X - startPos.X, 0, currentPos.Z - startPos.Z).Magnitude
	local maxPossible = elapsedSec * Config.Job.maxReasonableSpeedStudsPerSec + Config.Job.checkpointRadius
	return horizontalDist <= maxPossible
end

function TaxiJobService.tryAdvanceStep(player: Player): boolean
	local mission = missions[player.UserId]
	if not mission then
		return false
	end
	local pos = getPlayerPosition(player)
	if not pos then
		return false
	end

	local targetLoc = if mission.stage == "pickup"
		then BhopalLocations.getById(mission.pickupId)
		else BhopalLocations.getById(mission.dropoffId)
	if not targetLoc then
		return false
	end

	local dist = Vector3.new(pos.X - targetLoc.position.X, 0, pos.Z - targetLoc.position.Z).Magnitude
	if dist > Config.Job.checkpointRadius then
		return false
	end

	local elapsed = os.clock() - mission.stageStartedAt
	if not isTravelTimePlausible(mission.stageStartPos, pos, elapsed) then
		warn(string.format("[TaxiJobService] Rejected implausible travel time for %s (elapsed=%.2fs)", player.Name, elapsed))
		EconomyService.notifyToast(player, "warning", "Drive normally to reach the checkpoint.", "कृपया सामान्य रूप से ड्राइव करें।")
		return false
	end

	if mission.stage == "pickup" then
		local dropoff = BhopalLocations.getById(mission.dropoffId)
		if not dropoff then
			return false
		end
		destroyMarker(mission)
		mission.stage = "dropoff"
		mission.stageStartedAt = os.clock()
		mission.stageStartPos = pos
		mission.marker = createMarker(player.UserId, dropoff.position, true, dropoff.nameEn, dropoff.nameHi)
		syncJobState(player)
		EconomyService.notifyToast(
			player,
			"success",
			string.format("Passenger onboard! Drop at %s", dropoff.nameEn),
			string.format("यात्री बैठ गए! %s पर छोड़ें", dropoff.nameHi)
		)
		return true
	end

	-- Stage == "dropoff": complete mission and pay out on server
	local fare = mission.fare
	local xpGain = Config.Job.xpRewardBase + math.floor(fare / 10)
	destroyMarker(mission)
	missions[player.UserId] = nil
	lastCompletedAt[player.UserId] = os.clock()

	EconomyService.awardRideCompletion(player, fare, xpGain)
	syncJobState(player)
	EconomyService.notifyToast(
		player,
		"success",
		string.format("Fare complete! Earned ₹%d (+%d XP)", fare, xpGain),
		string.format("सवारी पूरी! ₹%d मिले (+%d XP)", fare, xpGain)
	)
	return true
end

function TaxiJobService.clearPlayer(player: Player)
	local mission = missions[player.UserId]
	destroyMarker(mission)
	missions[player.UserId] = nil
	lastCompletedAt[player.UserId] = nil
end

function TaxiJobService.syncIdle(player: Player)
	syncJobState(player)
end

function TaxiJobService.init()
	getMarkersFolder()

	local startRemote = RemoteRegistry.getEvent(RemoteNames.RequestStartJob)
	startRemote.OnServerEvent:Connect(function(player: Player, jobType: any)
		if not SecurityGuard.checkRateLimit(player, RemoteNames.RequestStartJob) then
			return
		end
		if not SecurityGuard.isValidNonEmptyString(jobType, 32) then
			return
		end
		TaxiJobService.startJob(player, jobType)
	end)

	local cancelRemote = RemoteRegistry.getEvent(RemoteNames.RequestCancelJob)
	cancelRemote.OnServerEvent:Connect(function(player: Player)
		if not SecurityGuard.checkRateLimit(player, RemoteNames.RequestCancelJob) then
			return
		end
		TaxiJobService.cancelJob(player)
	end)

	local claimRemote = RemoteRegistry.getEvent(RemoteNames.RequestClaimStep)
	claimRemote.OnServerEvent:Connect(function(player: Player)
		if not SecurityGuard.checkRateLimit(player, RemoteNames.RequestClaimStep) then
			return
		end
		TaxiJobService.tryAdvanceStep(player)
	end)

	-- Gentle server-side proximity heartbeat so players complete pickups/drop-offs smoothly on drive-in
	task.spawn(function()
		while true do
			task.wait(0.4)
			for userId, mission in missions do
				if mission then
					local player = game:GetService("Players"):GetPlayerByUserId(userId)
					if player then
						TaxiJobService.tryAdvanceStep(player)
					end
				end
			end
		end
	end)
end

return TaxiJobService
