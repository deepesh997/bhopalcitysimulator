--!strict
-- Procedural world builder for Slice 1: Bhopal Upper Lake (Bhojtal), VIP Road,
-- Boat Club Promenade, Shyamla Hills Viewpoint, and bilingual Hindi/English signage.
-- © OpenStreetMap contributors (ODbL 1.0) for geographic inspiration & coordinates.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))

local WorldBuilder = {}

local function makePart(
	parent: Instance,
	name: string,
	size: Vector3,
	cframe: CFrame,
	color: Color3,
	material: Enum.Material?,
	canCollide: boolean?,
	castShadow: boolean?
): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cframe
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = if canCollide == nil then true else canCollide
	p.CastShadow = if castShadow == nil then false else castShadow
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

local function makeBilingualSign(parent: Instance, pos: Vector3, yawDeg: number, textEn: string, textHi: string, boardColor: Color3?)
	local post = makePart(parent, "SignPost", Vector3.new(0.45, 9, 0.45), CFrame.new(pos + Vector3.new(0, 4.5, 0)), Color3.fromRGB(70, 76, 84), Enum.Material.Metal, false, false)
	post.CanQuery = false

	local board = makePart(
		parent,
		"SignBoard_" .. textEn,
		Vector3.new(11, 3.4, 0.35),
		CFrame.new(pos + Vector3.new(0, 9.2, 0)) * CFrame.Angles(0, math.rad(yawDeg), 0),
		boardColor or Color3.fromRGB(16, 88, 52),
		Enum.Material.SmoothPlastic,
		false,
		false
	)
	board.CanQuery = false

	for _, face in { Enum.NormalId.Front, Enum.NormalId.Back } do
		local gui = Instance.new("SurfaceGui")
		gui.Face = face
		gui.SizingMode = Enum.SizingMode.PixelsPerStud
		gui.PixelsPerStud = 35
		gui.Parent = board

		local label = Instance.new("TextLabel")
		label.Size = UDim2.fromScale(0.94, 0.88)
		label.Position = UDim2.fromScale(0.03, 0.06)
		label.BackgroundTransparency = 1
		label.TextColor3 = Color3.fromRGB(250, 252, 255)
		label.Font = Enum.Font.GothamBold
		label.TextScaled = true
		label.Text = string.format("%s\n%s", textEn, textHi)
		label.Parent = gui
	end
end

local function makeStreetLight(parent: Instance, pos: Vector3)
	local pole = makePart(parent, "LightPole", Vector3.new(0.4, 15, 0.4), CFrame.new(pos + Vector3.new(0, 7.5, 0)), Color3.fromRGB(48, 54, 62), Enum.Material.Metal, false, false)
	pole.CanQuery = false
	local lamp = makePart(parent, "LampHead", Vector3.new(1.4, 0.5, 1.4), CFrame.new(pos + Vector3.new(0, 15.1, 0)), Color3.fromRGB(255, 232, 175), Enum.Material.Neon, false, false)
	lamp.CanQuery = false
	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(255, 214, 145)
	light.Brightness = 0.8
	light.Range = 28
	light.Shadows = false
	light.Parent = lamp
end

local function makeRoadSegment(parent: Instance, name: string, center: Vector3, length: number, width: number, alongX: boolean)
	local size = if alongX then Vector3.new(length, 1.0, width) else Vector3.new(width, 1.0, length)
	local road = makePart(parent, name, size, CFrame.new(center), Color3.fromRGB(48, 52, 58), Enum.Material.Asphalt, true, false)

	-- Center dashed lane marking
	local dashLen = 10
	local dashGap = 14
	local step = dashLen + dashGap
	local count = math.floor(length / step)
	local startOffset = -length / 2 + dashLen
	for i = 0, count - 1 do
		local d = startOffset + i * step
		if d > length / 2 - dashLen then
			break
		end
		local dashPos = if alongX then center + Vector3.new(d, 0.52, 0) else center + Vector3.new(0, 0.52, d)
		local dashSize = if alongX then Vector3.new(dashLen, 0.08, 0.6) else Vector3.new(0.6, 0.08, dashLen)
		local dash = makePart(parent, "LaneDash", dashSize, CFrame.new(dashPos), Color3.fromRGB(240, 240, 232), Enum.Material.SmoothPlastic, false, false)
		dash.CanQuery = false
	end

	-- Footpaths & painted Indian curbs
	local fpWidth = Config.World.FootpathWidth
	for _, side in { -1, 1 } do
		local offset = side * (width / 2 + fpWidth / 2)
		local fpPos = if alongX then center + Vector3.new(0, 0.35, offset) else center + Vector3.new(offset, 0.35, 0)
		local fpSize = if alongX then Vector3.new(length, 1.2, fpWidth) else Vector3.new(fpWidth, 1.2, length)
		makePart(parent, "Footpath", fpSize, CFrame.new(fpPos), Color3.fromRGB(168, 162, 152), Enum.Material.Concrete, true, false)

		local curbOffset = side * (width / 2 + 0.3)
		local curbPos = if alongX then center + Vector3.new(0, 0.72, curbOffset) else center + Vector3.new(curbOffset, 0.72, 0)
		local curbSize = if alongX then Vector3.new(length, 0.45, 0.6) else Vector3.new(0.6, 0.45, length)
		makePart(parent, "Curb", curbSize, CFrame.new(curbPos), Color3.fromRGB(235, 235, 230), Enum.Material.Concrete, false, false)
	end

	return road
end

local function makeStylizedBuilding(parent: Instance, name: string, center: Vector3, size: Vector3, color: Color3)
	local body = makePart(parent, name, size, CFrame.new(center + Vector3.new(0, size.Y / 2, 0)), color, Enum.Material.Concrete, true, true)
	-- Roof parapet trim for warm Bhopal silhouette
	makePart(parent, name .. "_Trim", Vector3.new(size.X + 0.8, 1.2, size.Z + 0.8), CFrame.new(center + Vector3.new(0, size.Y + 0.6, 0)), Color3.fromRGB(185, 118, 72), Enum.Material.Concrete, false, false)
	return body
end

function WorldBuilder.build()
	local existing = workspace:FindFirstChild("BhopalSlice1World")
	if existing then
		return
	end

	local root = Instance.new("Folder")
	root.Name = "BhopalSlice1World"

	local roadY = Config.World.RoadY
	local waterY = Config.World.WaterY
	local rw = Config.World.RoadWidth

	-- Base ground slab (south/land side) & Upper Lake water plane (north side: -Z)
	makePart(root, "CityGround", Vector3.new(900, 2, 420), CFrame.new(0, -0.5, 200), Color3.fromRGB(118, 146, 92), Enum.Material.Grass, true, false)

	local upperLake = makePart(
		root,
		"UpperLake_Bhojtal",
		Vector3.new(1200, 1.5, 560),
		CFrame.new(0, waterY, -285),
		Color3.fromRGB(26, 112, 165),
		Enum.Material.Glass,
		true,
		false
	)
	upperLake.Transparency = 0.28

	-- Lakefront embankment wall along VIP Road
	makePart(root, "LakeEmbankment", Vector3.new(620, 3.2, 4), CFrame.new(0, 1.5, -2.5), Color3.fromRGB(218, 206, 186), Enum.Material.Sandstone, true, true)

	-- Drivable Loop Road Network:
	-- 1. VIP Road (North, lakeside, east-west)
	makeRoadSegment(root, "VIPRoad_North", Vector3.new(0, roadY, 18), 460, rw, true)
	-- 2. Shyamla Hills Connector (South, east-west)
	makeRoadSegment(root, "ShyamlaHillsRoad_South", Vector3.new(0, roadY, 175), 460, rw, true)
	-- 3. West Link (Sunset Point <-> Lower Lake Gate)
	makeRoadSegment(root, "WestConnector", Vector3.new(-210, roadY, 96.5), 185, rw, false)
	-- 4. Center Link (Boat Club <-> Lake View Chowk)
	makeRoadSegment(root, "CenterConnector", Vector3.new(0, roadY, 96.5), 185, rw, false)
	-- 5. East Link (Heritage Gate <-> Shyamla Hills Viewpoint)
	makeRoadSegment(root, "EastConnector", Vector3.new(210, roadY, 96.5), 185, rw, false)

	-- Boat Club Pier extending over Upper Lake
	makePart(root, "BoatClubPier", Vector3.new(34, 1.4, 52), CFrame.new(-16, 1.2, -30), Color3.fromRGB(168, 132, 92), Enum.Material.WoodPlanks, true, true)
	makeStylizedBuilding(root, "BoatClubPavilion", Vector3.new(-42, 0.5, 58), Vector3.new(34, 14, 22), Color3.fromRGB(238, 225, 204))

	-- Shyamla Hills & Lake View Chowk stylized Bhopal blocks
	makeStylizedBuilding(root, "ShyamlaBlock_1", Vector3.new(130, 0.5, 86), Vector3.new(44, 22, 34), Color3.fromRGB(232, 212, 188))
	makeStylizedBuilding(root, "ShyamlaBlock_2", Vector3.new(64, 0.5, 118), Vector3.new(38, 16, 30), Color3.fromRGB(224, 198, 172))
	makeStylizedBuilding(root, "LakeViewBlock_1", Vector3.new(-92, 0.5, 96), Vector3.new(42, 18, 36), Color3.fromRGB(235, 220, 198))
	makeStylizedBuilding(root, "LakeViewBlock_2", Vector3.new(-148, 0.5, 122), Vector3.new(34, 24, 30), Color3.fromRGB(218, 188, 162))
	makeStylizedBuilding(root, "SouthTerrace_1", Vector3.new(105, 0.5, 232), Vector3.new(64, 18, 34), Color3.fromRGB(236, 226, 210))
	makeStylizedBuilding(root, "SouthTerrace_2", Vector3.new(-105, 0.5, 232), Vector3.new(58, 20, 32), Color3.fromRGB(226, 208, 186))

	-- VIP Road Heritage Arch (East entrance landmark)
	makePart(root, "ArchPillarL", Vector3.new(4, 22, 4), CFrame.new(210, 11, 0), Color3.fromRGB(224, 196, 152), Enum.Material.Sandstone, true, true)
	makePart(root, "ArchPillarR", Vector3.new(4, 22, 4), CFrame.new(210, 11, 36), Color3.fromRGB(224, 196, 152), Enum.Material.Sandstone, true, true)
	makePart(root, "ArchTop", Vector3.new(5, 4.5, 42), CFrame.new(210, 23, 18), Color3.fromRGB(214, 178, 128), Enum.Material.Sandstone, true, true)

	-- Streetlights along VIP Road lakefront
	for x = -200, 200, 50 do
		makeStreetLight(root, Vector3.new(x, 0.8, 1))
	end

	-- Bilingual Hindi + English signage
	makeBilingualSign(root, Vector3.new(-16, 1.0, 4), 0, "Boat Club • Upper Lake", "बोट क्लब • बड़ा तालाब", Color3.fromRGB(18, 86, 134))
	makeBilingualSign(root, Vector3.new(-210, 1.0, 0), 0, "VIP Road Sunset Point", "वीआईपी रोड सूर्यास्त पॉइंट", Color3.fromRGB(16, 88, 52))
	makeBilingualSign(root, Vector3.new(200, 1.0, 0), 0, "VIP Road Heritage Gate", "वीआईपी रोड द्वार", Color3.fromRGB(16, 88, 52))
	makeBilingualSign(root, Vector3.new(210, 1.0, 195), 180, "Shyamla Hills Viewpoint", "श्यामला हिल्स व्यूपॉइंट", Color3.fromRGB(16, 88, 52))
	makeBilingualSign(root, Vector3.new(0, 1.0, 195), 180, "Lake View Chowk", "लेक व्यू चौक", Color3.fromRGB(16, 88, 52))
	makeBilingualSign(root, Vector3.new(-210, 1.0, 195), 180, "Lower Lake Gate", "छोटा तालाब पुल", Color3.fromRGB(18, 86, 134))

	-- SpawnLocation at Boat Club Promenade facing Upper Lake & starter auto-rickshaw
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "BoatClubSpawn"
	spawn.Size = Vector3.new(12, 1, 12)
	spawn.CFrame = CFrame.new(Config.World.SpawnPosition - Vector3.new(0, 2.5, 0))
	spawn.Anchored = true
	spawn.Neutral = true
	spawn.Transparency = 0.25
	spawn.Color = Color3.fromRGB(245, 158, 11)
	spawn.Material = Enum.Material.SmoothPlastic
	spawn.Parent = root

	root.Parent = workspace
end

return WorldBuilder
