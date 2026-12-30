--!strict
-- Server-owned vehicle factory and ownership manager.
-- Builds the iconic yellow-green Bhopal Auto-Rickshaw procedurally with VehicleSeat
-- so no unverified third-party Toolbox scripts are ever required.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))

local EconomyService = require(script.Parent.EconomyService)
local SecurityGuard = require(script.Parent.SecurityGuard)
local RemoteRegistry = require(script.Parent.RemoteRegistry)

local VehicleService = {}

local activeVehicles: { [number]: Model } = {}
local vehiclesFolder: Folder? = nil

local function getVehiclesFolder(): Folder
	if vehiclesFolder and vehiclesFolder.Parent then
		return vehiclesFolder
	end
	local existing = workspace:FindFirstChild("Vehicles")
	if existing and existing:IsA("Folder") then
		vehiclesFolder = existing
		return existing
	end
	local folder = Instance.new("Folder")
	folder.Name = "Vehicles"
	folder.Parent = workspace
	vehiclesFolder = folder
	return folder
end

local function makeWeldedPart(
	parent: Model,
	primary: BasePart,
	name: string,
	size: Vector3,
	offset: CFrame,
	color: Color3,
	material: Enum.Material?,
	canCollide: boolean?
): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Size = size
	part.Color = color
	part.Material = material or Enum.Material.SmoothPlastic
	part.CanCollide = if canCollide == nil then true else canCollide
	part.CFrame = primary.CFrame * offset
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	part.Parent = parent

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = primary
	weld.Part1 = part
	weld.Parent = part
	return part
end

local function makeWheel(
	chassis: BasePart,
	parent: Model,
	name: string,
	offset: Vector3,
	radius: number,
	width: number
): Part
	local wheel = Instance.new("Part")
	wheel.Name = name
	wheel.Shape = Enum.PartType.Cylinder
	wheel.Size = Vector3.new(width, radius * 2, radius * 2)
	wheel.Color = Color3.fromRGB(28, 30, 34)
	wheel.Material = Enum.Material.Rubber
	wheel.CanCollide = true
	wheel.CFrame = chassis.CFrame * CFrame.new(offset) * CFrame.Angles(0, 0, math.rad(90))
	wheel.Parent = parent

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = chassis
	weld.Part1 = wheel
	weld.Parent = wheel
	return wheel
end

local function buildAutoRickshaw(ownerUserId: number, spawnCFrame: CFrame): Model
	local spec = Config.Vehicles.auto_rickshaw_starter
	local model = Instance.new("Model")
	model.Name = string.format("AutoRickshaw_%d", ownerUserId)
	model:SetAttribute("OwnerUserId", ownerUserId)
	model:SetAttribute("VehicleId", spec.id)

	-- Yellow-green Bhopal auto-rickshaw palette
	local green = Color3.fromRGB(20, 128, 62)
	local yellow = Color3.fromRGB(245, 194, 24)
	local darkTrim = Color3.fromRGB(30, 34, 40)
	local glass = Color3.fromRGB(165, 215, 240)

	-- Primary chassis base
	local chassis = Instance.new("Part")
	chassis.Name = "Chassis"
	chassis.Size = Vector3.new(5.6, 0.9, 9.2)
	chassis.Color = green
	chassis.Material = Enum.Material.Metal
	chassis.CFrame = spawnCFrame
	chassis.TopSurface = Enum.SurfaceType.Smooth
	chassis.BottomSurface = Enum.SurfaceType.Smooth
	chassis.Parent = model
	model.PrimaryPart = chassis

	-- Lower body & front nose
	makeWeldedPart(model, chassis, "FrontNose", Vector3.new(4.4, 2.2, 2.4), CFrame.new(0, 1.3, -3.2), green, Enum.Material.Metal, true)
	makeWeldedPart(model, chassis, "FrontStripe", Vector3.new(4.5, 0.55, 2.48), CFrame.new(0, 1.1, -3.2), yellow, Enum.Material.SmoothPlastic, false)
	makeWeldedPart(model, chassis, "RearSideL", Vector3.new(0.4, 2.0, 4.4), CFrame.new(-2.55, 1.25, 1.6), green, Enum.Material.Metal, true)
	makeWeldedPart(model, chassis, "RearSideR", Vector3.new(0.4, 2.0, 4.4), CFrame.new(2.55, 1.25, 1.6), green, Enum.Material.Metal, true)
	makeWeldedPart(model, chassis, "RearPanel", Vector3.new(5.5, 2.4, 0.5), CFrame.new(0, 1.45, 4.1), green, Enum.Material.Metal, true)
	makeWeldedPart(model, chassis, "RearBand", Vector3.new(5.58, 0.55, 0.56), CFrame.new(0, 1.5, 4.1), yellow, Enum.Material.SmoothPlastic, false)

	-- Windshield & canopy roof
	local wind = makeWeldedPart(model, chassis, "Windshield", Vector3.new(4.2, 2.0, 0.25), CFrame.new(0, 3.2, -2.2), glass, Enum.Material.Glass, false)
	wind.Transparency = 0.45
	makeWeldedPart(model, chassis, "Roof", Vector3.new(5.4, 0.45, 7.6), CFrame.new(0, 4.65, 0.6), yellow, Enum.Material.Fabric, false)
	makeWeldedPart(model, chassis, "PillarFL", Vector3.new(0.28, 2.4, 0.28), CFrame.new(-2.1, 3.3, -2.1), darkTrim, Enum.Material.Metal, false)
	makeWeldedPart(model, chassis, "PillarFR", Vector3.new(0.28, 2.4, 0.28), CFrame.new(2.1, 3.3, -2.1), darkTrim, Enum.Material.Metal, false)
	makeWeldedPart(model, chassis, "PillarRL", Vector3.new(0.28, 2.4, 0.28), CFrame.new(-2.45, 3.3, 4.0), darkTrim, Enum.Material.Metal, false)
	makeWeldedPart(model, chassis, "PillarRR", Vector3.new(0.28, 2.4, 0.28), CFrame.new(2.45, 3.3, 4.0), darkTrim, Enum.Material.Metal, false)

	-- Headlight & taillights
	local headlight = makeWeldedPart(model, chassis, "Headlight", Vector3.new(0.9, 0.7, 0.3), CFrame.new(0, 1.65, -4.45), Color3.fromRGB(255, 245, 190), Enum.Material.Neon, false)
	local hlLight = Instance.new("SpotLight")
	hlLight.Brightness = 1.6
	hlLight.Range = 36
	hlLight.Angle = 55
	hlLight.Face = Enum.NormalId.Front
	hlLight.Parent = headlight

	makeWeldedPart(model, chassis, "TailLightL", Vector3.new(0.7, 0.4, 0.2), CFrame.new(-1.8, 1.4, 4.4), Color3.fromRGB(230, 50, 40), Enum.Material.Neon, false)
	makeWeldedPart(model, chassis, "TailLightR", Vector3.new(0.7, 0.4, 0.2), CFrame.new(1.8, 1.4, 4.4), Color3.fromRGB(230, 50, 40), Enum.Material.Neon, false)

	-- Bilingual roof sign
	local signBoard = makeWeldedPart(model, chassis, "RoofSign", Vector3.new(2.6, 0.55, 0.35), CFrame.new(0, 5.1, -1.6), Color3.fromRGB(20, 24, 30), Enum.Material.SmoothPlastic, false)
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Front
	gui.SizingMode = Enum.SizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.Parent = signBoard
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Text = "AUTO • ऑटो"
	label.TextColor3 = yellow
	label.Font = Enum.Font.GothamBold
	label.TextScaled = true
	label.Parent = gui

	-- 3 wheels (front single + rear dual)
	makeWheel(chassis, model, "WheelFront", Vector3.new(0, -0.75, -3.5), 1.0, 0.7)
	makeWheel(chassis, model, "WheelRearL", Vector3.new(-2.45, -0.75, 2.5), 1.05, 0.75)
	makeWheel(chassis, model, "WheelRearR", Vector3.new(2.45, -0.75, 2.5), 1.05, 0.75)

	-- Driver VehicleSeat
	local driveSeat = Instance.new("VehicleSeat")
	driveSeat.Name = "DriverSeat"
	driveSeat.Size = Vector3.new(2.0, 0.6, 2.0)
	driveSeat.Color = Color3.fromRGB(55, 42, 34)
	driveSeat.Material = Enum.Material.Fabric
	driveSeat.MaxSpeed = spec.maxSpeed
	driveSeat.Torque = spec.torque
	driveSeat.TurnSpeed = spec.turnSpeed
	driveSeat.CFrame = spawnCFrame * CFrame.new(0, 1.05, -0.8)
	driveSeat.Parent = model

	local seatWeld = Instance.new("WeldConstraint")
	seatWeld.Part0 = chassis
	seatWeld.Part1 = driveSeat
	seatWeld.Parent = driveSeat

	-- Rear passenger seats (visual + multiplayer roleplay)
	local passL = Instance.new("Seat")
	passL.Name = "PassengerSeatL"
	passL.Size = Vector3.new(1.8, 0.6, 1.8)
	passL.Color = Color3.fromRGB(70, 50, 38)
	passL.CFrame = spawnCFrame * CFrame.new(-1.1, 1.05, 2.0)
	passL.Parent = model
	local wl = Instance.new("WeldConstraint")
	wl.Part0 = chassis
	wl.Part1 = passL
	wl.Parent = passL

	local passR = Instance.new("Seat")
	passR.Name = "PassengerSeatR"
	passR.Size = Vector3.new(1.8, 0.6, 1.8)
	passR.Color = Color3.fromRGB(70, 50, 38)
	passR.CFrame = spawnCFrame * CFrame.new(1.1, 1.05, 2.0)
	passR.Parent = model
	local wr = Instance.new("WeldConstraint")
	wr.Part0 = chassis
	wr.Part1 = passR
	wr.Parent = passR

	-- Horn sound (optional assetId left blank until user chooses licensed audio)
	local horn = Instance.new("Sound")
	horn.Name = "HornSound"
	horn.Volume = 0.5
	horn.Parent = chassis

	model.Parent = getVehiclesFolder()
	return model
end

function VehicleService.spawnVehicleForPlayer(player: Player, vehicleId: string, spawnCFrame: CFrame?): Model?
	if not SecurityGuard.isValidNonEmptyString(vehicleId, 64) then
		return nil
	end
	if not Config.Vehicles[vehicleId] then
		EconomyService.notifyToast(player, "error", "Unknown vehicle.", "अज्ञात वाहन।")
		return nil
	end
	if not EconomyService.ownsVehicle(player, vehicleId) then
		EconomyService.notifyToast(player, "error", "You do not own this vehicle.", "यह वाहन आपके पास नहीं है।")
		return nil
	end

	VehicleService.removePlayerVehicle(player)

	local targetCFrame = spawnCFrame
	if not targetCFrame then
		local char = player.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		if hrp and hrp:IsA("BasePart") then
			targetCFrame = hrp.CFrame * CFrame.new(10, 1.5, 0)
		else
			targetCFrame = CFrame.new(Config.World.StarterVehicleSpawn)
		end
	end

	local vehicle = buildAutoRickshaw(player.UserId, targetCFrame)
	activeVehicles[player.UserId] = vehicle
	return vehicle
end

function VehicleService.getActiveVehicle(player: Player): Model?
	local model = activeVehicles[player.UserId]
	if model and model.Parent then
		return model
	end
	return nil
end

function VehicleService.removePlayerVehicle(player: Player)
	local existing = activeVehicles[player.UserId]
	if existing and existing.Parent then
		existing:Destroy()
	end
	activeVehicles[player.UserId] = nil
end

function VehicleService.init()
	getVehiclesFolder()

	local spawnRemote = RemoteRegistry.getEvent(RemoteNames.RequestSpawnVehicle)
	spawnRemote.OnServerEvent:Connect(function(player: Player, vehicleId: any)
		if not SecurityGuard.checkRateLimit(player, RemoteNames.RequestSpawnVehicle) then
			EconomyService.notifyToast(player, "warning", "Please wait before spawning again.", "कृपया कुछ सेकंड प्रतीक्षा करें।")
			return
		end
		if not SecurityGuard.isValidNonEmptyString(vehicleId, 64) then
			return
		end
		local spawned = VehicleService.spawnVehicleForPlayer(player, vehicleId)
		if spawned then
			EconomyService.notifyToast(player, "info", "Auto-Rickshaw ready!", "आपका ऑटो-रिक्शा तैयार है!")
		end
	end)

	local honkRemote = RemoteRegistry.getEvent(RemoteNames.RequestHonk)
	honkRemote.OnServerEvent:Connect(function(player: Player)
		if not SecurityGuard.checkRateLimit(player, RemoteNames.RequestHonk) then
			return
		end
		local model = VehicleService.getActiveVehicle(player)
		if not model then
			return
		end
		local chassis = model.PrimaryPart
		local horn = chassis and chassis:FindFirstChild("HornSound")
		if horn and horn:IsA("Sound") and horn.SoundId ~= "" then
			horn:Play()
		end
	end)
end

return VehicleService
