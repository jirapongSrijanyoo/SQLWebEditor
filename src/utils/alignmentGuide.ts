/**
 * Draw.io (mxGuide) Smart Alignment & Snapping Engine
 * Ported and enhanced from jgraph/drawio mxGuide:
 *  - Snaps moving nodes to other nodes on the canvas
 *  - Supports 6-point alignment on both X and Y axes:
 *      X: Left-to-Left, Left-to-Right, Center-to-Center, Right-to-Left, Right-to-Right
 *      Y: Top-to-Top, Top-to-Bottom, Center-to-Center, Bottom-to-Top, Bottom-to-Bottom
 *  - Calculates active guideline segments with coordinate bounds
 */

export interface GuideLine {
  id: string;
  orientation: 'horizontal' | 'vertical';
  coordinate: number;
  start: number;
  end: number;
}

export interface NodeBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AlignmentResult {
  snappedX: number;
  snappedY: number;
  guides: GuideLine[];
}

/**
 * Calculates smart snapping and active guide lines when dragging a node.
 * Matches draw.io mxGuide.prototype.move behavior.
 */
export function calculateAlignmentGuides(
  movingId: string,
  rawX: number,
  rawY: number,
  width: number,
  height: number,
  allNodes: NodeBox[],
  tolerance: number = 6
): AlignmentResult {
  let snappedX = rawX;
  let snappedY = rawY;
  const guides: GuideLine[] = [];

  const others = allNodes.filter((n) => n.id !== movingId);
  if (others.length === 0) {
    return { snappedX, snappedY, guides };
  }

  const movingLeft = rawX;
  const movingCenter = rawX + width / 2;
  const movingRight = rawX + width;

  const movingTop = rawY;
  const movingMiddle = rawY + height / 2;
  const movingBottom = rawY + height;

  let minDiffX = tolerance + 1;
  let matchedX: number | null = null;
  let guideLineX: GuideLine | null = null;

  // ── 1. Vertical Guide & X Snapping ─────────────────────────
  for (const other of others) {
    const oLeft = other.x;
    const oCenter = other.x + other.width / 2;
    const oRight = other.x + other.width;

    const oTop = other.y;
    const oBottom = other.y + other.height;

    // Checks Left, Center, Right matches
    const xAlignments = [
      { movingVal: movingLeft, otherVal: oLeft, offset: 0 },
      { movingVal: movingCenter, otherVal: oCenter, offset: -width / 2 },
      { movingVal: movingRight, otherVal: oRight, offset: -width },
      { movingVal: movingLeft, otherVal: oRight, offset: 0 },
      { movingVal: movingRight, otherVal: oLeft, offset: -width },
    ];

    for (const align of xAlignments) {
      const diff = Math.abs(align.movingVal - align.otherVal);
      if (diff <= tolerance && diff < minDiffX) {
        minDiffX = diff;
        snappedX = align.otherVal + align.offset;
        matchedX = align.otherVal;

        const yMin = Math.min(movingTop, oTop) - 20;
        const yMax = Math.max(movingBottom, oBottom) + 20;

        guideLineX = {
          id: `guide-v-${other.id}`,
          orientation: 'vertical',
          coordinate: matchedX,
          start: yMin,
          end: yMax,
        };
      }
    }
  }

  if (guideLineX) {
    guides.push(guideLineX);
  }

  // ── 2. Horizontal Guide & Y Snapping ───────────────────────
  let minDiffY = tolerance + 1;
  let matchedY: number | null = null;
  let guideLineY: GuideLine | null = null;

  for (const other of others) {
    const oTop = other.y;
    const oMiddle = other.y + other.height / 2;
    const oBottom = other.y + other.height;

    const oLeft = other.x;
    const oRight = other.x + other.width;

    // Checks Top, Middle, Bottom matches
    const yAlignments = [
      { movingVal: movingTop, otherVal: oTop, offset: 0 },
      { movingVal: movingMiddle, otherVal: oMiddle, offset: -height / 2 },
      { movingVal: movingBottom, otherVal: oBottom, offset: -height },
      { movingVal: movingTop, otherVal: oBottom, offset: 0 },
      { movingVal: movingBottom, otherVal: oTop, offset: -height },
    ];

    for (const align of yAlignments) {
      const diff = Math.abs(align.movingVal - align.otherVal);
      if (diff <= tolerance && diff < minDiffY) {
        minDiffY = diff;
        snappedY = align.otherVal + align.offset;
        matchedY = align.otherVal;

        const xMin = Math.min(movingLeft, oLeft) - 20;
        const xMax = Math.max(movingRight, oRight) + 20;

        guideLineY = {
          id: `guide-h-${other.id}`,
          orientation: 'horizontal',
          coordinate: matchedY,
          start: xMin,
          end: xMax,
        };
      }
    }
  }

  if (guideLineY) {
    guides.push(guideLineY);
  }

  return {
    snappedX: Math.round(snappedX),
    snappedY: Math.round(snappedY),
    guides,
  };
}
