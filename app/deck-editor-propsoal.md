# Deck Editor Proposal (V0.1)

## Overview

Deck Editor is a lightweight, construction-aware deck layout tool designed for contractors. It converts user intent (text or voice) into structured deck layouts and renders them visually in a top-down editor.

Unlike traditional CAD tools, this system prioritizes:

- Construction logic (attachments, spans, mounting)
- Fast iteration from natural language
- Separation of intent, layout, and geometry

---

## Tech Stack

- **Frontend:** Next.js
- **Rendering:** D3.js (2D top-down visualization)
- **State Management:** React state + local storage
- **AI Integration:** Text → Intent JSON (LLM)
- **Persistence:** Browser Local Storage (no backend required for V0)

---

## Core Architecture

### 1. Intent Layer (AI Editable)

Represents what the user _wants_, not exact geometry.

```json
{
  "deck": { "width": 240, "depth": 144, "height": 96 },
  "framing": {
    "joistSpacing": 16,
    "joistDirection": "perpendicular"
  },
  "beam": {
    "count": 1,
    "plies": 2
  },
  "posts": {
    "size": 5.5,
    "maxSpacing": 96
  },
  "railing": {
    "sides": ["front", "left", "right"],
    "postMount": "outside"
  },
  "stairs": [
    {
      "id": "stairs_1",
      "side": "right",
      "width": 36
    }
  ]
}
```

## Layout Layer (Resolved Decisions)

Applies rules and relationships. This is where construction intelligence lives.

```json
{
  "bands": [
    {
      "id": "band_front",
      "start": { "x": 0, "y": 144 },
      "end": { "x": 240, "y": 144 },
      "thickness": 3,
      "direction": "x"
    }
  ],
  "beams": [
    {
      "id": "beam_1",
      "start": { "x": 0, "y": 144 },
      "end": { "x": 240, "y": 144 }
    }
  ],
  "posts": [
    { "id": "post_1", "x": 0, "y": 144 },
    { "id": "post_2", "x": 96, "y": 144 }
  ],
  "railingPosts": [
    {
      "id": "rp_1",
      "attachTo": { "type": "band", "id": "band_front" },
      "face": "outside",
      "offset": { "along": 96 }
    }
  ],
  "stringers": [
    {
      "id": "stringer_1",
      "origin": { "x": 240, "y": 72 },
      "direction": "east",
      "width": 11.25
    }
  ]
}
```

Geometry Layer (Render Layer)

Pure shapes for D3 rendering.

```json
[
  {
    "type": "rect",
    "id": "deck_surface",
    "x": 0,
    "y": 0,
    "width": 240,
    "height": 144
  },
  {
    "type": "line",
    "id": "beam_1",
    "x1": 0,
    "y1": 144,
    "x2": 240,
    "y2": 144
  },
  {
    "type": "rect",
    "id": "post_1",
    "x": -2.75,
    "y": 141.25,
    "width": 5.5,
    "height": 5.5
  }
]
```

## Deck Primitives

- Structural
- ledger
- beam
- joist
- band (rim joist)
- post
- footing
- Surface
- decking (deck boards)
- Stairs
- stair
- stringer
- Railing
- railing_post
- railing_section

## Relationship Model (Critical)

All dependent objects must reference what they are attached to:

```json
{
  "railing": [
    {
      "id": "railing_front",
      "side": "front",
      "postMount": "outside",
      "attachTo": {
        "type": "band",
        "id": "band_front"
      },
      "face": "outside",
      "offset": {
        "along": 0,
        "edgeOffset": 0
      }
    },
    {
      "id": "railing_left",
      "side": "left",
      "postMount": "outside",
      "attachTo": {
        "type": "joist",
        "id": "joist_left"
      },
      "face": "outside",
      "offset": {
        "along": 0,
        "edgeOffset": 0
      }
    },
    {
      "id": "railing_right",
      "side": "right",
      "postMount": "outside",
      "attachTo": {
        "type": "joist",
        "id": "joist_right"
      },
      "face": "outside",
      "offset": {
        "along": 36,
        "edgeOffset": 0
      }
    }
  ]
}
}
```

This allows:

Correct movement direction (X vs Y vs vector)
Correct offset (based on member thickness)
Construction-aware transformations

## Intelligence Pipeline

Step 1: Input
Text prompt OR manual edit
Step 2: AI → Intent

Convert user input into structured intent JSON

```bash
curl -X POST https://api.pegasusdecks.com/ai/intent \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "prompt": "Create a 12x20 deck, 10 feet high, stairs on the right, inside mount railing posts",
    "existingIntent": null
  }'
```

```bash
curl -X POST https://api.pegasusdecks.com/ai/intent \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "prompt": "Move railing posts from outside to inside mount and make stairs 48 inches wide",
    "existingIntent": {
      "deck": { "width": 240, "depth": 144, "height": 96 },
      "railing": { "postMount": "outside" },
      "stairs": [{ "side": "right", "width": 36 }]
    }
  }'
```

```json
# Example response partial update of intent
{
  "patch": {
    "railing": { "postMount": "inside" },
    "stairs": [{ "width": 48 }]
  }
}

# Example response full replacement of intent
{
  "intent": {
    "deck": { "width": 240, "depth": 144, "height": 96 },
    "railing": { "postMount": "inside" },
    "stairs": [{ "side": "right", "width": 48 }]
  }
}
```

Step 3: Layout Resolver

Apply rules:

Post spacing
Beam placement
Stair alignment
Mount offsets (inside vs outside)
Step 4: Geometry Generator

Convert layout → renderable shapes

Step 5: Render (D3.js)

Top-down visualization

Example: Single Beam Deck with Stairs
12' x 20' deck (144" x 240")
Ledger attached to house
One beam at front
Posts at max 8' spacing
Stairs on right side
Railing on front + sides
User Stories

1. Move Railing Posts (Outside → Inside)

Input:

Move railing posts from outside mount to inside mount on the deck perimeter and stairs

System Behavior:

Update intent:
"railing": { "postMount": "inside" }
Layout resolver:
Detect attached members (band, stringer)
Compute inward normal direction
Offset posts by member thickness
Geometry updates automatically 2. Expand Stair Width

Input:

Change stairs from 36 inches to 48 inches

System Behavior:

Update intent:
"stairs": [{ "width": 48 }]
Layout resolver:
Adjust stringer spacing
Recalculate stair origin + footprint
Update railing posts on stairs 3. Create New Deck from Text

Input:

Create a 12x20 deck, 10 feet high, stairs on the right, inside mount railing posts

System Behavior:

Generate full intent JSON
Resolve layout
Render deck diagram 4. Update Existing Deck via Text

Input:

Add stairs to the left side and move beam in 12 inches

System Behavior:

Modify intent
Re-run layout resolver
Update geometry + render
Data Storage
Store all deck diagrams in local storage
Save:
intent
layout
geometry

Example key:

deck_editor_project_v1
V0 Scope (Keep This Tight)
Rectangular deck only
One beam
Uniform joist spacing
One stair
Railing with inside/outside toggle
Text → intent updates
Local storage persistence
Future Extensions (Not in V0)
3D rendering (Three.js or similar)
Structural validation (span tables, code rules)
Material takeoffs
Export to CAD formats (DXF, glTF)
Core Philosophy
Intent drives everything
Layout encodes construction knowledge
Geometry is just a projection

This is not a CAD tool.

This is a deck construction intelligence system with visualization.

```

```
