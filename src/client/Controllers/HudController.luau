--!strict
-- Mobile-safe HUD controller: ₹ Rupee wallet, level/rides, Auto-Rickshaw job controls,
-- bilingual EN/HI notifications, and OSM attribution footer.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local RemoteNames = require(Shared:WaitForChild("RemoteNames"))
local Types = require(Shared:WaitForChild("Types"))

local HudController = {}

local player = Players.LocalPlayer
local screenGui: ScreenGui? = nil
local cashLabel: TextLabel? = nil
local metaLabel: TextLabel? = nil
local jobTextLabel: TextLabel? = nil
local actionButton: TextButton? = nil
local spawnButton: TextButton? = nil
local toastFrame: Frame? = nil
local toastLabel: TextLabel? = nil
local toastToken = 0

local currentLanguage: Types.LanguageMode = "bilingual"
local currentJobStage: Types.JobStage = "idle"
local remotesFolder: Folder? = nil

local function getRemote(name: string): RemoteEvent
	local folder = remotesFolder or ReplicatedStorage:WaitForChild(RemoteNames.FolderName) :: Folder
	remotesFolder = folder
	return folder:WaitForChild(name) :: RemoteEvent
end

local function formatINR(amount: number): string
	local s = tostring(math.floor(amount))
	-- Simple thousands grouping for readable currency
	local formatted = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if formatted:sub(1, 1) == "," then
		formatted = formatted:sub(2)
	end
	return "₹" .. formatted
end

local function formatBilingual(en: string, hi: string): string
	if currentLanguage == "en" then
		return en
	elseif currentLanguage == "hi" then
		return hi
	end
	return en .. "\n" .. hi
end

local function addCorner(inst: GuiObject, radius: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, radius)
	c.Parent = inst
end

local function addStroke(inst: GuiObject, color: Color3)
	local s = Instance.new("UIStroke")
	s.Color = color
	s.Thickness = 1
	s.Parent = inst
end

function HudController.showToast(payload: Types.ToastPayload)
	if not toastFrame or not toastLabel then
		return
	end
	toastToken += 1
	local myToken = toastToken

	local accent = Color3.fromRGB(56, 189, 248)
	if payload.kind == "success" then
		accent = Color3.fromRGB(16, 185, 129)
	elseif payload.kind == "warning" then
		accent = Color3.fromRGB(245, 158, 11)
	elseif payload.kind == "error" then
		accent = Color3.fromRGB(239, 68, 68)
	end

	toastLabel.Text = formatBilingual(payload.textEn, payload.textHi)
	toastLabel.TextColor3 = Color3.fromRGB(245, 247, 250)
	local stroke = toastFrame:FindFirstChildOfClass("UIStroke")
	if stroke then
		stroke.Color = accent
	end
	toastFrame.Visible = true

	task.delay(3.2, function()
		if toastToken == myToken and toastFrame then
			toastFrame.Visible = false
		end
	end)
end

function HudController.updateProfile(snapshot: Types.ProfileSnapshot)
	currentLanguage = snapshot.language
	if cashLabel then
		cashLabel.Text = formatINR(snapshot.cash)
	end
	if metaLabel then
		metaLabel.Text = string.format("Lv.%d • %d rides", snapshot.level, snapshot.completedRides)
	end
end

function HudController.updateJob(snapshot: Types.JobStateSnapshot)
	currentJobStage = snapshot.status
	if not jobTextLabel or not actionButton then
		return
	end

	if snapshot.status == "idle" then
		jobTextLabel.Text = formatBilingual(snapshot.messageEn, snapshot.messageHi)
		actionButton.Text = formatBilingual("Start Fare", "सवारी लें")
		actionButton.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
		actionButton.TextColor3 = Color3.fromRGB(18, 24, 32)
	elseif snapshot.status == "pickup" then
		jobTextLabel.Text = string.format(
			"₹%d • %s",
			snapshot.estimatedFare,
			formatBilingual(snapshot.pickupNameEn or "Pickup", snapshot.pickupNameHi or "पिकअप")
		)
		actionButton.Text = formatBilingual("Cancel", "रद्द करें")
		actionButton.BackgroundColor3 = Color3.fromRGB(239, 68, 68)
		actionButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	else
		jobTextLabel.Text = string.format(
			"₹%d • %s",
			snapshot.estimatedFare,
			formatBilingual(snapshot.dropoffNameEn or "Drop-off", snapshot.dropoffNameHi or "गंतव्य")
		)
		actionButton.Text = formatBilingual("Cancel", "रद्द करें")
		actionButton.BackgroundColor3 = Color3.fromRGB(239, 68, 68)
		actionButton.TextColor3 = Color3.fromRGB(255, 255, 255)
	end
end

function HudController.init()
	if screenGui then
		return
	end

	local playerGui = player:WaitForChild("PlayerGui")
	local gui = Instance.new("ScreenGui")
	gui.Name = "BhopalHud"
	gui.ResetOnSpawn = false
	gui.IgnoreGuiInset = false
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Parent = playerGui
	screenGui = gui

	local darkBg = Color3.fromRGB(18, 24, 32)
	local borderCol = Color3.fromRGB(46, 58, 74)

	-- Top-left wallet card (clear of Roblox menu button)
	local walletCard = Instance.new("Frame")
	walletCard.Name = "WalletCard"
	walletCard.Size = UDim2.new(0, 190, 0, 62)
	walletCard.Position = UDim2.new(0, 16, 0, 56)
	walletCard.BackgroundColor3 = darkBg
	walletCard.BackgroundTransparency = 0.16
	walletCard.Parent = gui
	addCorner(walletCard, 12)
	addStroke(walletCard, borderCol)

	local cash = Instance.new("TextLabel")
	cash.Name = "CashLabel"
	cash.Size = UDim2.new(1, -20, 0, 32)
	cash.Position = UDim2.new(0, 10, 0, 6)
	cash.BackgroundTransparency = 1
	cash.Font = Enum.Font.GothamBold
	cash.TextSize = 22
	cash.TextXAlignment = Enum.TextXAlignment.Left
	cash.TextColor3 = Color3.fromRGB(245, 194, 24)
	cash.Text = "₹ ---"
	cash.Parent = walletCard
	cashLabel = cash

	local meta = Instance.new("TextLabel")
	meta.Name = "MetaLabel"
	meta.Size = UDim2.new(1, -20, 0, 18)
	meta.Position = UDim2.new(0, 10, 0, 38)
	meta.BackgroundTransparency = 1
	meta.Font = Enum.Font.GothamMedium
	meta.TextSize = 13
	meta.TextXAlignment = Enum.TextXAlignment.Left
	meta.TextColor3 = Color3.fromRGB(184, 196, 212)
	meta.Text = "Lv.1 • 0 rides"
	meta.Parent = walletCard
	metaLabel = meta

	-- Bottom-center compact job bar (minimum 44px touch targets, clear of thumbsticks)
	local jobBar = Instance.new("Frame")
	jobBar.Name = "JobBar"
	jobBar.AnchorPoint = Vector2.new(0.5, 1)
	jobBar.Size = UDim2.new(0, 330, 0, 66)
	jobBar.Position = UDim2.new(0.5, 0, 1, -18)
	jobBar.BackgroundColor3 = darkBg
	jobBar.BackgroundTransparency = 0.16
	jobBar.Parent = gui
	addCorner(jobBar, 14)
	addStroke(jobBar, borderCol)

	local sizeConstraint = Instance.new("UISizeConstraint")
	sizeConstraint.MinSize = Vector2.new(250, 60)
	sizeConstraint.MaxSize = Vector2.new(380, 74)
	sizeConstraint.Parent = jobBar

	local jobText = Instance.new("TextLabel")
	jobText.Name = "JobText"
	jobText.Size = UDim2.new(1, -196, 1, -12)
	jobText.Position = UDim2.new(0, 12, 0, 6)
	jobText.BackgroundTransparency = 1
	jobText.Font = Enum.Font.GothamMedium
	jobText.TextSize = 13
	jobText.TextWrapped = true
	jobText.TextXAlignment = Enum.TextXAlignment.Left
	jobText.TextColor3 = Color3.fromRGB(245, 247, 250)
	jobText.Text = "Board Auto-Rickshaw\nऑटो-रिक्शा में बैठें"
	jobText.Parent = jobBar
	jobTextLabel = jobText

	local spBtn = Instance.new("TextButton")
	spBtn.Name = "SpawnAutoButton"
	spBtn.Size = UDim2.new(0, 78, 0, 44)
	spBtn.Position = UDim2.new(1, -176, 0.5, -22)
	spBtn.BackgroundColor3 = Color3.fromRGB(46, 58, 74)
	spBtn.Font = Enum.Font.GothamBold
	spBtn.TextSize = 12
	spBtn.TextWrapped = true
	spBtn.TextColor3 = Color3.fromRGB(245, 247, 250)
	spBtn.Text = "Auto\nऑटो"
	spBtn.Parent = jobBar
	addCorner(spBtn, 10)
	spawnButton = spBtn

	local actBtn = Instance.new("TextButton")
	actBtn.Name = "JobActionButton"
	actBtn.Size = UDim2.new(0, 86, 0, 44)
	actBtn.Position = UDim2.new(1, -92, 0.5, -22)
	actBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	actBtn.Font = Enum.Font.GothamBold
	actBtn.TextSize = 12
	actBtn.TextWrapped = true
	actBtn.TextColor3 = Color3.fromRGB(18, 24, 32)
	actBtn.Text = "Start Fare\nसवारी लें"
	actBtn.Parent = jobBar
	addCorner(actBtn, 10)
	actionButton = actBtn

	-- Toast banner (top-center)
	local toast = Instance.new("Frame")
	toast.Name = "ToastBanner"
	toast.AnchorPoint = Vector2.new(0.5, 0)
	toast.Size = UDim2.new(0, 320, 0, 50)
	toast.Position = UDim2.new(0.5, 0, 0, 116)
	toast.BackgroundColor3 = darkBg
	toast.BackgroundTransparency = 0.1
	toast.Visible = false
	toast.Parent = gui
	addCorner(toast, 10)
	addStroke(toast, Color3.fromRGB(56, 189, 248))
	toastFrame = toast

	local tLabel = Instance.new("TextLabel")
	tLabel.Size = UDim2.new(1, -18, 1, -8)
	tLabel.Position = UDim2.new(0, 9, 0, 4)
	tLabel.BackgroundTransparency = 1
	tLabel.Font = Enum.Font.GothamBold
	tLabel.TextSize = 13
	tLabel.TextWrapped = true
	tLabel.TextColor3 = Color3.fromRGB(245, 247, 250)
	tLabel.Parent = toast
	toastLabel = tLabel

	-- Subtle OpenStreetMap attribution footer
	local attrib = Instance.new("TextLabel")
	attrib.Name = "Attribution"
	attrib.AnchorPoint = Vector2.new(1, 1)
	attrib.Size = UDim2.new(0, 260, 0, 16)
	attrib.Position = UDim2.new(1, -12, 1, -4)
	attrib.BackgroundTransparency = 1
	attrib.Font = Enum.Font.Gotham
	attrib.TextSize = 10
	attrib.TextXAlignment = Enum.TextXAlignment.Right
	attrib.TextColor3 = Color3.fromRGB(190, 200, 212)
	attrib.TextTransparency = 0.35
	attrib.Text = Config.AttributionText
	attrib.Parent = gui

	-- Button wiring (client sends intent only; server validates everything)
	spBtn.Activated:Connect(function()
		getRemote(RemoteNames.RequestSpawnVehicle):FireServer("auto_rickshaw_starter")
	end)

	actBtn.Activated:Connect(function()
		if currentJobStage == "idle" then
			getRemote(RemoteNames.RequestStartJob):FireServer(Config.Job.typeId)
		else
			getRemote(RemoteNames.RequestCancelJob):FireServer()
		end
	end)
end

return HudController
