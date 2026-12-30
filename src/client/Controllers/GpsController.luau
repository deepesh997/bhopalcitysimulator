--!strict
-- Basic GPS compass & directional waypoint HUD for Bhopal City Simulator (Slice 1).
-- Points toward active taxi pickup/drop-off or back to Boat Club Promenade.

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Types = require(Shared:WaitForChild("Types"))

local GpsController = {}

local player = Players.LocalPlayer
local gpsFrame: Frame? = nil
local arrowLabel: TextLabel? = nil
local titleLabel: TextLabel? = nil
local distLabel: TextLabel? = nil

local targetPos: Vector3? = Config.World.StarterVehicleSpawn
local targetTitle = "Auto-Rickshaw • Boat Club"
local targetAccent = Color3.fromRGB(56, 189, 248)

function GpsController.setJobTarget(snapshot: Types.JobStateSnapshot)
	if snapshot.status == "pickup" and snapshot.targetPosition then
		targetPos = snapshot.targetPosition
		targetTitle = string.format("PICKUP • %s", snapshot.pickupNameEn or "Stop")
		targetAccent = Color3.fromRGB(245, 158, 11)
	elseif snapshot.status == "dropoff" and snapshot.targetPosition then
		targetPos = snapshot.targetPosition
		targetTitle = string.format("DROP-OFF • %s", snapshot.dropoffNameEn or "Stop")
		targetAccent = Color3.fromRGB(16, 185, 129)
	else
		targetPos = Config.World.StarterVehicleSpawn
		targetTitle = "Boat Club • Upper Lake"
		targetAccent = Color3.fromRGB(56, 189, 248)
	end

	if titleLabel then
		titleLabel.Text = targetTitle
	end
	if arrowLabel then
		arrowLabel.TextColor3 = targetAccent
	end
end

function GpsController.init()
	if gpsFrame then
		return
	end

	local playerGui = player:WaitForChild("PlayerGui")
	local gui = playerGui:FindFirstChild("BhopalHud")
	if not gui then
		gui = Instance.new("ScreenGui")
		gui.Name = "BhopalHud"
		gui.ResetOnSpawn = false
		gui.Parent = playerGui
	end

	local frame = Instance.new("Frame")
	frame.Name = "GpsCompass"
	frame.AnchorPoint = Vector2.new(0.5, 0)
	frame.Size = UDim2.new(0, 260, 0, 56)
	frame.Position = UDim2.new(0.5, 0, 0, 52)
	frame.BackgroundColor3 = Color3.fromRGB(18, 24, 32)
	frame.BackgroundTransparency = 0.16
	frame.Parent = gui
	gpsFrame = frame

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = frame

	local stroke = Instance.new("UIStroke")
	stroke.Color = Color3.fromRGB(46, 58, 74)
	stroke.Thickness = 1
	stroke.Parent = frame

	local arrow = Instance.new("TextLabel")
	arrow.Name = "Arrow"
	arrow.Size = UDim2.new(0, 42, 0, 42)
	arrow.Position = UDim2.new(0, 8, 0.5, -21)
	arrow.BackgroundTransparency = 1
	arrow.Font = Enum.Font.GothamBold
	arrow.TextSize = 28
	arrow.TextColor3 = targetAccent
	arrow.Text = "▲"
	arrow.Parent = frame
	arrowLabel = arrow

	local title = Instance.new("TextLabel")
	title.Name = "TargetTitle"
	title.Size = UDim2.new(1, -64, 0, 22)
	title.Position = UDim2.new(0, 54, 0, 8)
	title.BackgroundTransparency = 1
	title.Font = Enum.Font.GothamBold
	title.TextSize = 13
	title.TextXAlignment = Enum.TextXAlignment.Left
	title.TextTruncate = Enum.TextTruncate.AtEnd
	title.TextColor3 = Color3.fromRGB(245, 247, 250)
	title.Text = targetTitle
	title.Parent = frame
	titleLabel = title

	local dist = Instance.new("TextLabel")
	dist.Name = "Distance"
	dist.Size = UDim2.new(1, -64, 0, 18)
	dist.Position = UDim2.new(0, 54, 0, 30)
	dist.BackgroundTransparency = 1
	dist.Font = Enum.Font.GothamMedium
	dist.TextSize = 12
	dist.TextXAlignment = Enum.TextXAlignment.Left
	dist.TextColor3 = Color3.fromRGB(184, 196, 212)
	dist.Text = "0 m"
	dist.Parent = frame
	distLabel = dist

	RunService.RenderStepped:Connect(function()
		local char = player.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		local cam = workspace.CurrentCamera
		if not hrp or not hrp:IsA("BasePart") or not cam or not targetPos or not arrowLabel or not distLabel then
			return
		end

		local toTarget = Vector3.new(targetPos.X - hrp.Position.X, 0, targetPos.Z - hrp.Position.Z)
		local distanceStuds = toTarget.Magnitude
		local meters = math.floor(distanceStuds * 2 + 0.5)
		distLabel.Text = string.format("%d m", meters)

		if distanceStuds > 1 then
			local dir = toTarget.Unit
			local look = Vector3.new(cam.CFrame.LookVector.X, 0, cam.CFrame.LookVector.Z)
			if look.Magnitude > 0.01 then
				look = look.Unit
				local right = Vector3.new(-look.Z, 0, look.X)
				local dotF = look:Dot(dir)
				local dotR = right:Dot(dir)
				local angleDeg = math.deg(math.atan2(dotR, dotF))
				arrowLabel.Rotation = angleDeg
			end
		end
	end)
end

return GpsController
