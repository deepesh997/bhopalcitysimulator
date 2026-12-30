--!strict
-- Geographically grounded Bhopal landmark registry.
-- Reference coordinates sourced from OpenStreetMap / public geographic data.
-- © OpenStreetMap contributors (ODbL 1.0).

local Types = require(script.Parent.Types)

local BhopalLocations = {}

-- Projection origin: Bhopal Boat Club / Upper Lake Promenade
BhopalLocations.ORIGIN_LAT = 23.24273
BhopalLocations.ORIGIN_LON = 77.38105
BhopalLocations.STUDS_PER_METER = 0.25

function BhopalLocations.projectLatLon(lat: number, lon: number): Vector3
	local metersPerDegLat = 110750
	local metersPerDegLon = 111320 * math.cos(math.rad(BhopalLocations.ORIGIN_LAT))
	local eastMeters = (lon - BhopalLocations.ORIGIN_LON) * metersPerDegLon
	local northMeters = (lat - BhopalLocations.ORIGIN_LAT) * metersPerDegLat
	return Vector3.new(
		eastMeters * BhopalLocations.STUDS_PER_METER,
		1.0,
		-northMeters * BhopalLocations.STUDS_PER_METER
	)
end

-- Slice 1 uses hand-tuned hero positions along the playable VIP Road / Upper Lake corridor
-- while keeping exact real-world lat/lon metadata for future OSM expansion chunks.
local LIST: { Types.BhopalLandmark } = {
	{
		id = "boat_club",
		nameEn = "Boat Club Promenade",
		nameHi = "बोट क्लब घाट",
		district = "Upper Lake",
		lat = 23.24273,
		lon = 77.38105,
		position = Vector3.new(0, 1.5, 22),
		isSlice1Stop = true,
	},
	{
		id = "vip_road_west",
		nameEn = "VIP Road Sunset Point",
		nameHi = "वीआईपी रोड सूर्यास्त पॉइंट",
		district = "VIP Road",
		lat = 23.24400,
		lon = 77.37650,
		position = Vector3.new(-210, 1.5, 16),
		isSlice1Stop = true,
	},
	{
		id = "vip_road_arch",
		nameEn = "VIP Road Heritage Gate",
		nameHi = "वीआईपी रोड द्वार",
		district = "VIP Road",
		lat = 23.24520,
		lon = 77.38600,
		position = Vector3.new(210, 1.5, 16),
		isSlice1Stop = true,
	},
	{
		id = "shyamla_hills",
		nameEn = "Shyamla Hills Viewpoint",
		nameHi = "श्यामला हिल्स व्यूपॉइंट",
		district = "Shyamla Hills",
		lat = 23.23750,
		lon = 77.38950,
		position = Vector3.new(210, 1.5, 175),
		isSlice1Stop = true,
	},
	{
		id = "lake_view_chowk",
		nameEn = "Lake View Chowk",
		nameHi = "लेक व्यू चौक",
		district = "Upper Lake",
		lat = 23.24010,
		lon = 77.38020,
		position = Vector3.new(0, 1.5, 175),
		isSlice1Stop = true,
	},
	{
		id = "lower_lake_gate",
		nameEn = "Lower Lake Overbridge Gate",
		nameHi = "छोटा तालाब पुल",
		district = "Lower Lake",
		lat = 23.24650,
		lon = 77.39450,
		position = Vector3.new(-210, 1.5, 175),
		isSlice1Stop = true,
	},
	-- Future city expansion landmarks (real coordinates retained for OSM pipeline)
	{
		id = "van_vihar",
		nameEn = "Van Vihar National Park",
		nameHi = "वन विहार राष्ट्रीय उद्यान",
		district = "Van Vihar",
		lat = 23.23000,
		lon = 77.36640,
		position = BhopalLocations.projectLatLon(23.23000, 77.36640),
		isSlice1Stop = false,
	},
	{
		id = "taj_ul_masajid",
		nameEn = "Taj-ul-Masajid",
		nameHi = "ताज-उल-मसाजिद",
		district = "Old Bhopal",
		lat = 23.26300,
		lon = 77.39300,
		position = BhopalLocations.projectLatLon(23.26300, 77.39300),
		isSlice1Stop = false,
	},
	{
		id = "new_market",
		nameEn = "New Market",
		nameHi = "न्यू मार्केट",
		district = "New Market",
		lat = 23.23560,
		lon = 77.40060,
		position = BhopalLocations.projectLatLon(23.23560, 77.40060),
		isSlice1Stop = false,
	},
	{
		id = "bhopal_junction",
		nameEn = "Bhopal Junction Railway Station",
		nameHi = "भोपाल जंक्शन रेलवे स्टेशन",
		district = "Old Bhopal",
		lat = 23.26720,
		lon = 77.41300,
		position = BhopalLocations.projectLatLon(23.26720, 77.41300),
		isSlice1Stop = false,
	},
	{
		id = "mp_nagar",
		nameEn = "MP Nagar",
		nameHi = "एमपी नगर",
		district = "MP Nagar",
		lat = 23.23350,
		lon = 77.43260,
		position = BhopalLocations.projectLatLon(23.23350, 77.43260),
		isSlice1Stop = false,
	},
	{
		id = "db_city_mall",
		nameEn = "DB City Mall",
		nameHi = "डीबी सिटी मॉल",
		district = "MP Nagar",
		lat = 23.23260,
		lon = 77.43000,
		position = BhopalLocations.projectLatLon(23.23260, 77.43000),
		isSlice1Stop = false,
	},
	{
		id = "rani_kamlapati",
		nameEn = "Rani Kamlapati Railway Station",
		nameHi = "रानी कमलापति स्टेशन",
		district = "MP Nagar",
		lat = 23.22160,
		lon = 77.44010,
		position = BhopalLocations.projectLatLon(23.22160, 77.44010),
		isSlice1Stop = false,
	},
	{
		id = "arera_colony",
		nameEn = "Arera Colony",
		nameHi = "अरेरा कॉलोनी",
		district = "Arera Colony",
		lat = 23.21120,
		lon = 77.43290,
		position = BhopalLocations.projectLatLon(23.21120, 77.43290),
		isSlice1Stop = false,
	},
	{
		id = "shahpura_lake",
		nameEn = "Shahpura Lake",
		nameHi = "शाहपुरा झील",
		district = "Shahpura",
		lat = 23.20000,
		lon = 77.42170,
		position = BhopalLocations.projectLatLon(23.20000, 77.42170),
		isSlice1Stop = false,
	},
	{
		id = "kolar_road",
		nameEn = "Kolar Road",
		nameHi = "कोलार रोड",
		district = "Kolar",
		lat = 23.20510,
		lon = 77.41750,
		position = BhopalLocations.projectLatLon(23.20510, 77.41750),
		isSlice1Stop = false,
	},
	{
		id = "bhel_township",
		nameEn = "BHEL Township",
		nameHi = "भेल टाउनशिप",
		district = "BHEL",
		lat = 23.24010,
		lon = 77.46450,
		position = BhopalLocations.projectLatLon(23.24010, 77.46450),
		isSlice1Stop = false,
	},
	{
		id = "raja_bhoj_airport",
		nameEn = "Raja Bhoj Airport",
		nameHi = "राजा भोज एयरपोर्ट",
		district = "Gandhi Nagar",
		lat = 23.28750,
		lon = 77.33740,
		position = BhopalLocations.projectLatLon(23.28750, 77.33740),
		isSlice1Stop = false,
	},
}

local BY_ID: { [string]: Types.BhopalLandmark } = {}
local SLICE1_STOPS: { Types.BhopalLandmark } = {}

for _, loc in LIST do
	BY_ID[loc.id] = loc
	if loc.isSlice1Stop then
		table.insert(SLICE1_STOPS, loc)
	end
end

function BhopalLocations.getAll(): { Types.BhopalLandmark }
	return LIST
end

function BhopalLocations.getById(id: string): Types.BhopalLandmark?
	return BY_ID[id]
end

function BhopalLocations.getSlice1Stops(): { Types.BhopalLandmark }
	return SLICE1_STOPS
end

return BhopalLocations
