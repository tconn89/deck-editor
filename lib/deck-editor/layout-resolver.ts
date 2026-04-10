import type {
  DeckIntent,
  DeckLayout,
  LayoutBand,
  LayoutBeam,
  LayoutJoist,
  LayoutLedger,
  LayoutPost,
  LayoutRailingPost,
  LayoutRailingSection,
  LayoutStair,
  LayoutStringer,
  Point,
} from "./types";

const JOIST_THICKNESS = 1.5;
const BAND_THICKNESS = 1.5;
const BEAM_PLY_THICKNESS = 1.5;
const LEDGER_THICKNESS = 1.5;
const RAILING_POST_SIZE = 3.5;
const STAIR_RISE = 7.5; // Standard rise in inches
const STAIR_RUN = 10; // Standard run in inches

export function resolveLayout(intent: DeckIntent): DeckLayout {
  const { deck, framing, beam, posts, railing, stairs } = intent;

  // 1. Create ledger (attached to house at y=0)
  const ledger = createLedger(deck.width);

  // 2. Create bands (rim joists on left, right, front)
  const bands = createBands(deck.width, deck.depth, stairs);

  // 3. Create beams
  const beams = createBeams(deck.width, deck.depth, beam.count, beam.plies);

  // 4. Create joists
  const joists = createJoists(
    deck.width,
    deck.depth,
    framing.joistSpacing,
    framing.joistDirection
  );

  // 5. Create posts under beams
  const layoutPosts = createPosts(beams, posts.maxSpacing, posts.size);

  // 6. Create stairs
  const layoutStairs = createStairs(stairs, deck);

  // 7. Create stringers for stairs
  const stringers = createStringers(layoutStairs);

  // 8. Create railing posts
  const railingPosts = createRailingPosts(
    railing,
    bands,
    joists,
    deck,
    layoutStairs,
    stringers
  );

  // 9. Create railing sections connecting posts
  const railingSections = createRailingSections(railingPosts, railing.sides);

  return {
    ledger,
    bands,
    beams,
    joists,
    posts: layoutPosts,
    railingPosts,
    railingSections,
    stairs: layoutStairs,
    stringers,
  };
}

function createLedger(deckWidth: number): LayoutLedger {
  return {
    id: "ledger",
    start: { x: 0, y: 0 },
    end: { x: deckWidth, y: 0 },
    thickness: LEDGER_THICKNESS,
  };
}

function createBands(
  deckWidth: number,
  deckDepth: number,
  stairs: DeckIntent["stairs"]
): LayoutBand[] {
  const bands: LayoutBand[] = [];

  // Front band
  bands.push({
    id: "band_front",
    side: "front",
    start: { x: 0, y: deckDepth },
    end: { x: deckWidth, y: deckDepth },
    thickness: BAND_THICKNESS,
    direction: "x",
  });

  // Left band
  bands.push({
    id: "band_left",
    side: "left",
    start: { x: 0, y: 0 },
    end: { x: 0, y: deckDepth },
    thickness: BAND_THICKNESS,
    direction: "y",
  });

  // Right band - may be interrupted by stairs
  const rightStair = stairs.find((s) => s.side === "right");
  if (rightStair) {
    // Band from house to stair
    const stairPosition = rightStair.position ?? deckDepth / 2;
    bands.push({
      id: "band_right_top",
      side: "right",
      start: { x: deckWidth, y: 0 },
      end: { x: deckWidth, y: stairPosition - rightStair.width / 2 },
      thickness: BAND_THICKNESS,
      direction: "y",
    });
    // Band from stair to front
    bands.push({
      id: "band_right_bottom",
      side: "right",
      start: { x: deckWidth, y: stairPosition + rightStair.width / 2 },
      end: { x: deckWidth, y: deckDepth },
      thickness: BAND_THICKNESS,
      direction: "y",
    });
  } else {
    bands.push({
      id: "band_right",
      side: "right",
      start: { x: deckWidth, y: 0 },
      end: { x: deckWidth, y: deckDepth },
      thickness: BAND_THICKNESS,
      direction: "y",
    });
  }

  return bands;
}

function createBeams(
  deckWidth: number,
  deckDepth: number,
  beamCount: number,
  plies: number
): LayoutBeam[] {
  const beams: LayoutBeam[] = [];
  const beamThickness = BEAM_PLY_THICKNESS * plies;

  // For V0, single beam at front edge (just inside band)
  for (let i = 0; i < beamCount; i++) {
    const y = deckDepth - BAND_THICKNESS;
    beams.push({
      id: `beam_${i + 1}`,
      start: { x: 0, y },
      end: { x: deckWidth, y },
      plies,
      thickness: beamThickness,
    });
  }

  return beams;
}

function createJoists(
  deckWidth: number,
  deckDepth: number,
  spacing: number,
  direction: "perpendicular" | "parallel"
): LayoutJoist[] {
  const joists: LayoutJoist[] = [];

  if (direction === "perpendicular") {
    // Joists run from ledger to beam/band (along Y axis)
    const count = Math.floor(deckWidth / spacing);
    for (let i = 1; i < count; i++) {
      const x = i * spacing;
      joists.push({
        id: `joist_${i}`,
        start: { x, y: LEDGER_THICKNESS },
        end: { x, y: deckDepth - BAND_THICKNESS },
        thickness: JOIST_THICKNESS,
      });
    }
  } else {
    // Joists run along X axis
    const count = Math.floor(deckDepth / spacing);
    for (let i = 1; i < count; i++) {
      const y = i * spacing;
      joists.push({
        id: `joist_${i}`,
        start: { x: BAND_THICKNESS, y },
        end: { x: deckWidth - BAND_THICKNESS, y },
        thickness: JOIST_THICKNESS,
      });
    }
  }

  // Add outer joists as reference
  joists.unshift({
    id: "joist_left",
    start: { x: 0, y: 0 },
    end: { x: 0, y: deckDepth },
    thickness: JOIST_THICKNESS,
  });
  joists.push({
    id: "joist_right",
    start: { x: deckWidth, y: 0 },
    end: { x: deckWidth, y: deckDepth },
    thickness: JOIST_THICKNESS,
  });

  return joists;
}

function createPosts(
  beams: LayoutBeam[],
  maxSpacing: number,
  postSize: number
): LayoutPost[] {
  const posts: LayoutPost[] = [];

  beams.forEach((beam) => {
    const beamLength = beam.end.x - beam.start.x;
    const postCount = Math.ceil(beamLength / maxSpacing) + 1;
    const actualSpacing = beamLength / (postCount - 1);

    for (let i = 0; i < postCount; i++) {
      const x = beam.start.x + i * actualSpacing;
      posts.push({
        id: `post_${beam.id}_${i + 1}`,
        x,
        y: beam.start.y,
        size: postSize,
        supportedBy: beam.id,
      });
    }
  });

  return posts;
}

function createStairs(
  stairs: DeckIntent["stairs"],
  deck: DeckIntent["deck"]
): LayoutStair[] {
  return stairs.map((stair) => {
    const riseCount = Math.ceil(deck.height / STAIR_RISE);
    const runLength = (riseCount - 1) * STAIR_RUN;

    let origin: Point;
    const position = stair.position ?? deck.depth / 2;

    switch (stair.side) {
      case "right":
        origin = { x: deck.width, y: position };
        break;
      case "left":
        origin = { x: 0, y: position };
        break;
      case "front":
        origin = { x: stair.position ?? deck.width / 2, y: deck.depth };
        break;
      case "back":
        origin = { x: stair.position ?? deck.width / 2, y: 0 };
        break;
    }

    return {
      id: stair.id,
      side: stair.side,
      origin,
      width: stair.width,
      runLength,
      riseCount,
    };
  });
}

function createStringers(stairs: LayoutStair[]): LayoutStringer[] {
  const stringers: LayoutStringer[] = [];

  stairs.forEach((stair) => {
    const halfWidth = stair.width / 2;
    let leftOrigin: Point, rightOrigin: Point;
    let leftEnd: Point, rightEnd: Point;

    switch (stair.side) {
      case "right":
        leftOrigin = { x: stair.origin.x, y: stair.origin.y - halfWidth };
        rightOrigin = { x: stair.origin.x, y: stair.origin.y + halfWidth };
        leftEnd = {
          x: stair.origin.x + stair.runLength,
          y: stair.origin.y - halfWidth,
        };
        rightEnd = {
          x: stair.origin.x + stair.runLength,
          y: stair.origin.y + halfWidth,
        };
        break;
      case "left":
        leftOrigin = { x: stair.origin.x, y: stair.origin.y + halfWidth };
        rightOrigin = { x: stair.origin.x, y: stair.origin.y - halfWidth };
        leftEnd = {
          x: stair.origin.x - stair.runLength,
          y: stair.origin.y + halfWidth,
        };
        rightEnd = {
          x: stair.origin.x - stair.runLength,
          y: stair.origin.y - halfWidth,
        };
        break;
      case "front":
        leftOrigin = { x: stair.origin.x - halfWidth, y: stair.origin.y };
        rightOrigin = { x: stair.origin.x + halfWidth, y: stair.origin.y };
        leftEnd = {
          x: stair.origin.x - halfWidth,
          y: stair.origin.y + stair.runLength,
        };
        rightEnd = {
          x: stair.origin.x + halfWidth,
          y: stair.origin.y + stair.runLength,
        };
        break;
      default:
        leftOrigin = { x: stair.origin.x - halfWidth, y: stair.origin.y };
        rightOrigin = { x: stair.origin.x + halfWidth, y: stair.origin.y };
        leftEnd = {
          x: stair.origin.x - halfWidth,
          y: stair.origin.y - stair.runLength,
        };
        rightEnd = {
          x: stair.origin.x + halfWidth,
          y: stair.origin.y - stair.runLength,
        };
    }

    stringers.push(
      {
        id: `stringer_${stair.id}_left`,
        stairId: stair.id,
        origin: leftOrigin,
        end: leftEnd,
        position: "left",
      },
      {
        id: `stringer_${stair.id}_right`,
        stairId: stair.id,
        origin: rightOrigin,
        end: rightEnd,
        position: "right",
      }
    );
  });

  return stringers;
}

function createRailingPosts(
  railing: DeckIntent["railing"],
  bands: LayoutBand[],
  joists: LayoutJoist[],
  deck: DeckIntent["deck"],
  stairs: LayoutStair[],
  stringers: LayoutStringer[]
): LayoutRailingPost[] {
  const posts: LayoutRailingPost[] = [];
  const spacing = railing.postSpacing ?? 72;
  const isOutside = railing.postMount === "outside";
  const offset = isOutside ? RAILING_POST_SIZE / 2 : -RAILING_POST_SIZE / 2;

  railing.sides.forEach((side) => {
    const stairOnSide = stairs.find((s) => s.side === side);

    switch (side) {
      case "front": {
        const band = bands.find((b) => b.side === "front");
        if (!band) break;

        const length = deck.width;
        const postCount = Math.ceil(length / spacing) + 1;
        const actualSpacing = length / (postCount - 1);

        for (let i = 0; i < postCount; i++) {
          const x = i * actualSpacing;
          posts.push({
            id: `rp_front_${i + 1}`,
            x,
            y: deck.depth + (isOutside ? offset : -offset),
            attachTo: { type: "band", id: band.id },
            face: railing.postMount,
            size: RAILING_POST_SIZE,
          });
        }
        break;
      }
      case "left": {
        const band = bands.find((b) => b.side === "left");
        const joist = joists.find((j) => j.id === "joist_left");
        if (!band && !joist) break;

        const length = deck.depth;
        const postCount = Math.ceil(length / spacing) + 1;
        const actualSpacing = length / (postCount - 1);

        for (let i = 0; i < postCount; i++) {
          const y = i * actualSpacing;
          posts.push({
            id: `rp_left_${i + 1}`,
            x: isOutside ? -offset : offset,
            y,
            attachTo: band
              ? { type: "band", id: band.id }
              : { type: "joist", id: joist!.id },
            face: railing.postMount,
            size: RAILING_POST_SIZE,
          });
        }
        break;
      }
      case "right": {
        // Handle stair opening
        const rightBands = bands.filter(
          (b) => b.side === "right" || b.id.includes("right")
        );
        const joist = joists.find((j) => j.id === "joist_right");

        if (stairOnSide) {
          // Posts before stair
          const stairTop =
            stairOnSide.origin.y - stairOnSide.width / 2;
          const topLength = stairTop;
          const topPostCount = Math.max(2, Math.ceil(topLength / spacing) + 1);
          const topSpacing = topLength / Math.max(1, topPostCount - 1);

          for (let i = 0; i < topPostCount; i++) {
            const y = i * topSpacing;
            posts.push({
              id: `rp_right_top_${i + 1}`,
              x: deck.width + (isOutside ? offset : -offset),
              y,
              attachTo: rightBands[0]
                ? { type: "band", id: rightBands[0].id }
                : { type: "joist", id: joist!.id },
              face: railing.postMount,
              size: RAILING_POST_SIZE,
            });
          }

          // Posts after stair
          const stairBottom =
            stairOnSide.origin.y + stairOnSide.width / 2;
          const bottomLength = deck.depth - stairBottom;
          const bottomPostCount = Math.max(
            2,
            Math.ceil(bottomLength / spacing) + 1
          );
          const bottomSpacing =
            bottomLength / Math.max(1, bottomPostCount - 1);

          for (let i = 0; i < bottomPostCount; i++) {
            const y = stairBottom + i * bottomSpacing;
            posts.push({
              id: `rp_right_bottom_${i + 1}`,
              x: deck.width + (isOutside ? offset : -offset),
              y,
              attachTo:
                rightBands.length > 1
                  ? { type: "band", id: rightBands[1].id }
                  : { type: "joist", id: joist!.id },
              face: railing.postMount,
              size: RAILING_POST_SIZE,
            });
          }

          // Stair railing posts along stringers
          const stairStringers = stringers.filter(
            (s) => s.stairId === stairOnSide.id
          );
          stairStringers.forEach((stringer) => {
            const stringerLength = Math.sqrt(
              Math.pow(stringer.end.x - stringer.origin.x, 2) +
                Math.pow(stringer.end.y - stringer.origin.y, 2)
            );
            const stairPostCount = Math.max(
              2,
              Math.ceil(stringerLength / spacing) + 1
            );

            for (let i = 0; i < stairPostCount; i++) {
              const t = i / (stairPostCount - 1);
              const x =
                stringer.origin.x + t * (stringer.end.x - stringer.origin.x);
              const y =
                stringer.origin.y + t * (stringer.end.y - stringer.origin.y);

              // Offset perpendicular to stringer
              const perpOffset =
                stringer.position === "left" ? -offset : offset;
              const perpY =
                stairOnSide.side === "right" || stairOnSide.side === "left"
                  ? perpOffset
                  : 0;
              const perpX =
                stairOnSide.side === "front" || stairOnSide.side === "back"
                  ? perpOffset
                  : 0;

              posts.push({
                id: `rp_stair_${stringer.position}_${i + 1}`,
                x: x + perpX,
                y: y + perpY,
                attachTo: { type: "stringer", id: stringer.id },
                face: railing.postMount,
                size: RAILING_POST_SIZE,
              });
            }
          });
        } else {
          // No stair, full length railing
          const length = deck.depth;
          const postCount = Math.ceil(length / spacing) + 1;
          const actualSpacing = length / (postCount - 1);

          for (let i = 0; i < postCount; i++) {
            const y = i * actualSpacing;
            posts.push({
              id: `rp_right_${i + 1}`,
              x: deck.width + (isOutside ? offset : -offset),
              y,
              attachTo: rightBands[0]
                ? { type: "band", id: rightBands[0].id }
                : { type: "joist", id: joist!.id },
              face: railing.postMount,
              size: RAILING_POST_SIZE,
            });
          }
        }
        break;
      }
    }
  });

  return posts;
}

function createRailingSections(
  posts: LayoutRailingPost[],
  sides: ("front" | "left" | "right" | "back")[]
): LayoutRailingSection[] {
  const sections: LayoutRailingSection[] = [];

  sides.forEach((side) => {
    const sidePosts = posts.filter((p) => p.id.includes(side));
    if (sidePosts.length < 2) return;

    // Sort posts based on side
    const sorted = [...sidePosts].sort((a, b) => {
      if (side === "front" || side === "back") return a.x - b.x;
      return a.y - b.y;
    });

    sections.push({
      id: `railing_section_${side}`,
      start: { x: sorted[0].x, y: sorted[0].y },
      end: { x: sorted[sorted.length - 1].x, y: sorted[sorted.length - 1].y },
      side,
      postIds: sorted.map((p) => p.id),
    });
  });

  // Stair railing sections
  const stairLeftPosts = posts.filter((p) => p.id.includes("stair_left"));
  const stairRightPosts = posts.filter((p) => p.id.includes("stair_right"));

  if (stairLeftPosts.length >= 2) {
    const sorted = [...stairLeftPosts].sort(
      (a, b) => a.x - b.x || a.y - b.y
    );
    sections.push({
      id: "railing_section_stair_left",
      start: { x: sorted[0].x, y: sorted[0].y },
      end: { x: sorted[sorted.length - 1].x, y: sorted[sorted.length - 1].y },
      side: "stair",
      postIds: sorted.map((p) => p.id),
    });
  }

  if (stairRightPosts.length >= 2) {
    const sorted = [...stairRightPosts].sort(
      (a, b) => a.x - b.x || a.y - b.y
    );
    sections.push({
      id: "railing_section_stair_right",
      start: { x: sorted[0].x, y: sorted[0].y },
      end: { x: sorted[sorted.length - 1].x, y: sorted[sorted.length - 1].y },
      side: "stair",
      postIds: sorted.map((p) => p.id),
    });
  }

  return sections;
}
