# UI Design Brief — Slice 1: Wallet, Auto-Rickshaw Job & Basic GPS HUD

Status: draft (awaiting user approval during Studio visual review)
Dependencies: `design/DESIGN.md`

## User Goal

Show the player their `₹` Rupee wallet, active auto-rickshaw mission status (pickup/drop-off landmark + fare), and live GPS direction + distance without blocking driving sightlines on mobile, tablet, or desktop.

## Layout & Responsive Behavior

- **Top-Left Cluster (Wallet & Profile):**
  - Compact rounded pill displaying `₹ <cash>` in bold marigold-tinted white, plus `Lv.<level> • <rides> rides`.
  - Stays well clear of Roblox's top-left hamburger/chat safe zone (`Position: UDim2.new(0, 16, 0, 56)`).
- **Top-Center / Top-Right Cluster (Basic GPS Compass & Distance):**
  - Compact directional arrow rotated relative to camera/vehicle look direction pointing toward the active objective (`pickup` = marigold, `dropoff` = emerald).
  - Landmark name (bilingual EN/HI) + distance in meters (`e.g. 142 m`).
- **Bottom-Center Compact Job Bar (above safe area, clear of thumb zones):**
  - Action button (`Start Fare / सवारी लें`, `Complete Pickup / पिकअप`, `Cancel / रद्द करें`) with minimum height `44 px`.
  - Hidden/collapsed when not needed so the viewport stays unobstructed.
- **Vehicle Driving Controls (Mobile):**
  - Roblox's built-in `VehicleSeat` thumbstick/gas works automatically on touch.
  - Extra `Horn / हॉर्न` button positioned above bottom-right jump zone.
- **Toast Banner (Top-Center below GPS):**
  - 3-second auto-dismiss feedback for payouts (`+₹180`), errors, and milestones.

## States

| State | Wallet Pill | GPS Pill | Job Action Bar |
|-------|-------------|----------|----------------|
| **Loading** | `₹ ---` | Hidden | Disabled / waiting for profile |
| **Idle (No Job)** | `₹ 500` | Points to Boat Club Auto-Rickshaw if not seated | `Start Auto Fare / सवारी लें` |
| **En Route to Pickup** | Current cash | Marigold arrow + Pickup EN/HI + distance | `Cancel / रद्द करें` (or `Pick Up` when near) |
| **Passenger Onboard (En Route to Drop-off)** | Current cash | Emerald arrow + Drop-off EN/HI + distance | `Cancel / रद्द करें` (or `Drop Off` when near) |
| **Error / Cooldown** | Current cash | Unchanged | Coral toast message (e.g. "Wait 2s") |

## Copy Rules

- Always prefix currency with `₹` and integer formatting (`₹500`, `₹1,250`).
- Bilingual labels keep short English + Hindi pairs.
