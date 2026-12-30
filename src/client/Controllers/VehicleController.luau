--!strict
-- Client vehicle feedback & horn input controller (PC H key + mobile button).
-- Core driving physics use Roblox VehicleSeat so keyboard, gamepad, and touch all work natively.

local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))

local VehicleController = {}

local player = Players.LocalPlayer
local hornButton: TextButton? = nil

local function getHonkRemote(): RemoteEvent
	local folder = ReplicatedStorage:WaitForChild(RemoteNames.FolderName)
	return folder:WaitForChild(RemoteNames.RequestHonk) :: RemoteEvent
end

local function isDriving(): boolean
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum or not hum.SeatPart then
		return false
	end
	return hum.SeatPart:IsA("VehicleSeat")
end

local function triggerHorn()
	if not isDriving() then
		return
	end
	getHonkRemote():FireServer()
end

function VehicleController.init()
	UserInputService.InputBegan:Connect(function(input: InputObject, processed: boolean)
		if processed then
			return
		end
		if input.KeyCode == Enum.KeyCode.H then
			triggerHorn()
		end
	end)

	-- Mobile-friendly horn button (above bottom-right jump zone)
	local playerGui = player:WaitForChild("PlayerGui")
	local gui = playerGui:FindFirstChild("BhopalHud")
	if not gui then
		return
	end

	local btn = Instance.new("TextButton")
	btn.Name = "HornButton"
	btn.AnchorPoint = Vector2.new(1, 1)
	btn.Size = UDim2.new(0, 62, 0, 48)
	btn.Position = UDim2.new(1, -24, 1, -110)
	btn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	btn.Font = Enum.Font.GothamBold
	btn.TextSize = 13
	btn.TextColor3 = Color3.fromRGB(18, 24, 32)
	btn.Text = "Horn\nहॉर्न"
	btn.Visible = false
	btn.Parent = gui
	hornButton = btn

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = btn

	btn.Activated:Connect(triggerHorn)

	local function bindCharacter(char: Model)
		local hum = char:WaitForChild("Humanoid") :: Humanoid
		hum.Seated:Connect(function(active: boolean, seatPart: BasePart?)
			if hornButton then
				hornButton.Visible = active and seatPart ~= nil and seatPart:IsA("VehicleSeat")
			end
		end)
	end

	if player.Character then
		task.spawn(bindCharacter, player.Character)
	end
	player.CharacterAdded:Connect(bindCharacter)
end

return VehicleController
