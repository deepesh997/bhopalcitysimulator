--!strict
-- Shared type definitions for Bhopal City Simulator.

export type LanguageMode = "bilingual" | "en" | "hi"

export type PlayerSettings = {
	language: LanguageMode,
}

export type PlayerProfile = {
	schemaVersion: number,
	cash: number,
	bankBalance: number,
	xp: number,
	level: number,
	completedRides: number,
	totalEarned: number,
	ownedVehicles: { string },
	settings: PlayerSettings,
	lastSavedAt: number,
}

export type ProfileSnapshot = {
	cash: number,
	xp: number,
	level: number,
	completedRides: number,
	totalEarned: number,
	language: LanguageMode,
}

export type BhopalLandmark = {
	id: string,
	nameEn: string,
	nameHi: string,
	district: string,
	lat: number,
	lon: number,
	position: Vector3,
	isSlice1Stop: boolean,
}

export type JobStage = "idle" | "pickup" | "dropoff"

export type JobStateSnapshot = {
	status: JobStage,
	jobType: string?,
	pickupId: string?,
	pickupNameEn: string?,
	pickupNameHi: string?,
	dropoffId: string?,
	dropoffNameEn: string?,
	dropoffNameHi: string?,
	targetPosition: Vector3?,
	estimatedFare: number,
	messageEn: string,
	messageHi: string,
}

export type ToastKind = "info" | "success" | "warning" | "error"

export type ToastPayload = {
	kind: ToastKind,
	textEn: string,
	textHi: string,
}

return {}
