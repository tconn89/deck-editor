import type {
  DeckIntent,
  DeckLayout,
  Geometry,
  RectGeometry,
  LineGeometry,
} from "./types";

const HOUSE_DEPTH = 24; // Visual representation depth

export function generateGeometry(
  intent: DeckIntent,
  layout: DeckLayout
): Geometry[] {
  const geometries: Geometry[] = [];

  // 1. House representation (behind ledger)
  geometries.push(createHouseGeometry(intent.deck.width));

  // 2. Deck surface
  geometries.push(createDeckSurface(intent.deck));

  // 3. Ledger
  if (layout.ledger) {
    geometries.push(createLedgerGeometry(layout.ledger));
  }

  // 4. Bands
  layout.bands.forEach((band) => {
    geometries.push(createBandGeometry(band));
  });

  // 5. Beams
  layout.beams.forEach((beam) => {
    geometries.push(createBeamGeometry(beam));
  });

  // 6. Joists (simplified - show as lines)
  layout.joists.forEach((joist) => {
    if (!joist.id.includes("left") && !joist.id.includes("right")) {
      geometries.push(createJoistGeometry(joist));
    }
  });

  // 7. Posts
  layout.posts.forEach((post) => {
    geometries.push(createPostGeometry(post));
  });

  // 8. Stairs
  layout.stairs.forEach((stair) => {
    geometries.push(...createStairGeometry(stair, intent.deck));
  });

  // 9. Stringers
  layout.stringers.forEach((stringer) => {
    geometries.push(createStringerGeometry(stringer));
  });

  // 10. Railing posts
  layout.railingPosts.forEach((post) => {
    geometries.push(createRailingPostGeometry(post));
  });

  // 11. Railing sections
  layout.railingSections.forEach((section) => {
    geometries.push(createRailingSectionGeometry(section));
  });

  return geometries;
}

function createHouseGeometry(deckWidth: number): RectGeometry {
  return {
    type: "rect",
    id: "house",
    category: "house",
    x: -10,
    y: -HOUSE_DEPTH,
    width: deckWidth + 20,
    height: HOUSE_DEPTH,
    label: "House",
  };
}

function createDeckSurface(deck: DeckIntent["deck"]): RectGeometry {
  return {
    type: "rect",
    id: "deck_surface",
    category: "deck-surface",
    x: 0,
    y: 0,
    width: deck.width,
    height: deck.depth,
    label: `${Math.round(deck.width / 12)}' x ${Math.round(deck.depth / 12)}'`,
  };
}

function createLedgerGeometry(ledger: DeckLayout["ledger"]): LineGeometry {
  if (!ledger) {
    return {
      type: "line",
      id: "ledger",
      category: "ledger",
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      strokeWidth: 3,
    };
  }
  return {
    type: "line",
    id: ledger.id,
    category: "ledger",
    x1: ledger.start.x,
    y1: ledger.start.y,
    x2: ledger.end.x,
    y2: ledger.end.y,
    strokeWidth: ledger.thickness * 2,
    label: "Ledger",
  };
}

function createBandGeometry(band: DeckLayout["bands"][0]): LineGeometry {
  return {
    type: "line",
    id: band.id,
    category: "band",
    x1: band.start.x,
    y1: band.start.y,
    x2: band.end.x,
    y2: band.end.y,
    strokeWidth: band.thickness * 2,
    label: `Band (${band.side})`,
  };
}

function createBeamGeometry(beam: DeckLayout["beams"][0]): LineGeometry {
  return {
    type: "line",
    id: beam.id,
    category: "beam",
    x1: beam.start.x,
    y1: beam.start.y,
    x2: beam.end.x,
    y2: beam.end.y,
    strokeWidth: beam.thickness * 2,
    label: `Beam (${beam.plies}-ply)`,
  };
}

function createJoistGeometry(joist: DeckLayout["joists"][0]): LineGeometry {
  return {
    type: "line",
    id: joist.id,
    category: "joist",
    x1: joist.start.x,
    y1: joist.start.y,
    x2: joist.end.x,
    y2: joist.end.y,
    strokeWidth: joist.thickness,
  };
}

function createPostGeometry(post: DeckLayout["posts"][0]): RectGeometry {
  const halfSize = post.size / 2;
  return {
    type: "rect",
    id: post.id,
    category: "post",
    x: post.x - halfSize,
    y: post.y - halfSize,
    width: post.size,
    height: post.size,
    label: "Post",
  };
}

function createStairGeometry(
  stair: DeckLayout["stairs"][0],
  deck: DeckIntent["deck"]
): Geometry[] {
  const geometries: Geometry[] = [];
  const halfWidth = stair.width / 2;

  let x: number, y: number, width: number, height: number;

  switch (stair.side) {
    case "right":
      x = deck.width;
      y = stair.origin.y - halfWidth;
      width = stair.runLength;
      height = stair.width;
      break;
    case "left":
      x = -stair.runLength;
      y = stair.origin.y - halfWidth;
      width = stair.runLength;
      height = stair.width;
      break;
    case "front":
      x = stair.origin.x - halfWidth;
      y = deck.depth;
      width = stair.width;
      height = stair.runLength;
      break;
    default: // back
      x = stair.origin.x - halfWidth;
      y = -stair.runLength;
      width = stair.width;
      height = stair.runLength;
  }

  // Stair surface
  geometries.push({
    type: "rect",
    id: `${stair.id}_surface`,
    category: "stair-surface",
    x,
    y,
    width,
    height,
    label: `Stairs (${stair.riseCount} steps)`,
  });

  return geometries;
}

function createStringerGeometry(
  stringer: DeckLayout["stringers"][0]
): LineGeometry {
  return {
    type: "line",
    id: stringer.id,
    category: "stringer",
    x1: stringer.origin.x,
    y1: stringer.origin.y,
    x2: stringer.end.x,
    y2: stringer.end.y,
    strokeWidth: 1.5,
  };
}

function createRailingPostGeometry(
  post: DeckLayout["railingPosts"][0]
): RectGeometry {
  const halfSize = post.size / 2;
  return {
    type: "rect",
    id: post.id,
    category: "railing-post",
    x: post.x - halfSize,
    y: post.y - halfSize,
    width: post.size,
    height: post.size,
  };
}

function createRailingSectionGeometry(
  section: DeckLayout["railingSections"][0]
): LineGeometry {
  return {
    type: "line",
    id: section.id,
    category: "railing-section",
    x1: section.start.x,
    y1: section.start.y,
    x2: section.end.x,
    y2: section.end.y,
    strokeWidth: 1,
  };
}
