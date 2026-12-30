# UI Design Artifacts

Roblox UI is built in Studio (ScreenGui/Luau), so a design artifact here is a **markdown design brief** (optionally with reference images/screenshots). It is the visual contract a UI slice is built against.

## Layout

```
design/
├── DESIGN.md                       <- global UI kit: palette, type scale, spacing,
│                                      button/panel patterns, mobile safe-area rules
└── features/
    └── <feature-slug>/
        ├── design.md               <- this surface's brief (Status: draft | approved)
        └── screenshots/            <- reference mockups or Studio captures
```

## What a feature `design.md` must cover

- User goal and which surface/flow it is (HUD, shop, reward, menu...).
- Layout and responsive behavior across **mobile, tablet, and desktop**, including safe areas and thumb zones.
- Every relevant state: default, empty, loading, error, and permission/locked.
- Interactions and copy rules (including Hindi/English bilingual labels where appropriate).
- Dependencies on the global `DESIGN.md`.
- A `Status:` line — `draft` until the user approves, then `approved`.
