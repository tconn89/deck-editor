// ==========================================
// INTENT LAYER - What the user wants
// ==========================================

export interface DeckIntent {
  deck: {
    width: number; // in inches
    depth: number; // in inches
    height: number; // in inches
  };
  framing: {
    joistSpacing: number; // typically 16 or 24
    joistDirection: "perpendicular" | "parallel";
  };
  beam: {
    count: number;
    plies: number;
  };
  posts: {
    size: number; // typically 5.5 for 6x6
    maxSpacing: number; // typically 96 (8 feet)
  };
  railing: {
    sides: ("front" | "left" | "right" | "back")[];
    postMount: "inside" | "outside";
    postSpacing?: number; // typically 72 (6 feet)
  };
  stairs: StairIntent[];
}

export interface StairIntent {
  id: string;
  side: "front" | "left" | "right" | "back";
  width: number; // in inches
  position?: number; // offset along the side in inches
}

// ==========================================
// LAYOUT LAYER - Resolved decisions
// ==========================================

export interface DeckLayout {
  ledger: LayoutLedger | null;
  bands: LayoutBand[];
  beams: LayoutBeam[];
  joists: LayoutJoist[];
  posts: LayoutPost[];
  railingPosts: LayoutRailingPost[];
  railingSections: LayoutRailingSection[];
  stairs: LayoutStair[];
  stringers: LayoutStringer[];
}

export interface LayoutLedger {
  id: string;
  start: Point;
  end: Point;
  thickness: number;
}

export interface LayoutBand {
  id: string;
  side: "front" | "left" | "right";
  start: Point;
  end: Point;
  thickness: number;
  direction: "x" | "y";
}

export interface LayoutBeam {
  id: string;
  start: Point;
  end: Point;
  plies: number;
  thickness: number;
}

export interface LayoutJoist {
  id: string;
  start: Point;
  end: Point;
  thickness: number;
}

export interface LayoutPost {
  id: string;
  x: number;
  y: number;
  size: number;
  supportedBy: string; // beam id
}

export interface LayoutRailingPost {
  id: string;
  x: number;
  y: number;
  attachTo: {
    type: "band" | "joist" | "stringer";
    id: string;
  };
  face: "inside" | "outside";
  size: number;
}

export interface LayoutRailingSection {
  id: string;
  start: Point;
  end: Point;
  side: "front" | "left" | "right" | "stair";
  postIds: string[];
}

export interface LayoutStair {
  id: string;
  side: "front" | "left" | "right" | "back";
  origin: Point;
  width: number;
  runLength: number; // horizontal projection
  riseCount: number;
}

export interface LayoutStringer {
  id: string;
  stairId: string;
  origin: Point;
  end: Point;
  position: "left" | "right" | "center";
}

export interface Point {
  x: number;
  y: number;
}

// ==========================================
// GEOMETRY LAYER - Pure shapes for rendering
// ==========================================

export type Geometry = RectGeometry | LineGeometry | CircleGeometry | PathGeometry;

export interface RectGeometry {
  type: "rect";
  id: string;
  category: GeometryCategory;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
}

export interface LineGeometry {
  type: "line";
  id: string;
  category: GeometryCategory;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth?: number;
  label?: string;
}

export interface CircleGeometry {
  type: "circle";
  id: string;
  category: GeometryCategory;
  cx: number;
  cy: number;
  r: number;
  label?: string;
}

export interface PathGeometry {
  type: "path";
  id: string;
  category: GeometryCategory;
  d: string;
  label?: string;
}

export type GeometryCategory =
  | "deck-surface"
  | "ledger"
  | "band"
  | "beam"
  | "joist"
  | "post"
  | "railing-post"
  | "railing-section"
  | "stair-surface"
  | "stringer"
  | "house";

// ==========================================
// PROJECT STATE
// ==========================================

export interface DeckProject {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  intent: DeckIntent;
  layout: DeckLayout;
  geometry: Geometry[];
}

// ==========================================
// DEFAULTS
// ==========================================

export const DEFAULT_INTENT: DeckIntent = {
  deck: {
    width: 240, // 20 feet
    depth: 144, // 12 feet
    height: 96, // 8 feet
  },
  framing: {
    joistSpacing: 16,
    joistDirection: "perpendicular",
  },
  beam: {
    count: 1,
    plies: 2,
  },
  posts: {
    size: 5.5,
    maxSpacing: 96,
  },
  railing: {
    sides: ["front", "left", "right"],
    postMount: "outside",
    postSpacing: 72,
  },
  stairs: [
    {
      id: "stairs_1",
      side: "right",
      width: 36,
    },
  ],
};
