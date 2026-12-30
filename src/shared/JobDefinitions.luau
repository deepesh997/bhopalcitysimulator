--!strict
-- Pure fare calculation and route selection helpers shared by server & UI preview.

local Config = require(script.Parent.Config)
local BhopalLocations = require(script.Parent.BhopalLocations)

local JobDefinitions = {}

function JobDefinitions.calculateFare(pickupPos: Vector3, dropoffPos: Vector3): number
	local dist = (dropoffPos - pickupPos).Magnitude
	local raw = Config.Job.baseFare + math.floor(dist * Config.Job.farePerStud + 0.5)
	return math.clamp(raw, Config.Job.minFare, Config.Job.maxFare)
end

function JobDefinitions.pickRandomRoute(rng: Random): (string, string, number)
	local stops = BhopalLocations.getSlice1Stops()
	local pickupIdx = rng:NextInteger(1, #stops)
	local dropoffIdx = rng:NextInteger(1, #stops - 1)
	if dropoffIdx >= pickupIdx then
		dropoffIdx += 1
	end
	local pickup = stops[pickupIdx]
	local dropoff = stops[dropoffIdx]
	local fare = JobDefinitions.calculateFare(pickup.position, dropoff.position)
	return pickup.id, dropoff.id, fare
end

return JobDefinitions
