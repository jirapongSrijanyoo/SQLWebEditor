import { describe, it, expect } from 'bun:test';
import {
  drawioEntityRelationRoute,
  drawioSelfLoopRoute,
  drawioOrthogonalRoute,
  dragDrawioSegment,
  simplifyDrawioPoints,
  buildDrawioRoundedPath,
  getDrawioEdgePoints,
  getDrawioSegments,
} from '../drawioEngine';
import { calculateAlignmentGuides } from '../alignmentGuide';

describe('Draw.io Routing & Engine Tests', () => {
  // ── 1. Entity Relation Routing ─────────────────────────────
  it('routes standard facing Left-to-Right columns cleanly with 90° corners', () => {
    // Table A (x: 100, y: 100, w: 250), Port Right = (350, 150)
    // Table B (x: 500, y: 100, w: 250), Port Left = (500, 150)
    const sourcePt = { x: 350, y: 150 };
    const targetPt = { x: 500, y: 250 };
    const isSourceLeft = false; // Right port
    const isTargetLeft = true;  // Left port

    const pts = drawioEntityRelationRoute(sourcePt, targetPt, isSourceLeft, isTargetLeft, undefined, undefined, 0, 1, 28);
    expect(pts.length).toBeGreaterThanOrEqual(4);
    expect(pts[0]).toEqual(sourcePt);
    expect(pts[pts.length - 1]).toEqual(targetPt);

    // Verify all segments are orthogonal (either dx === 0 or dy === 0)
    for (let i = 0; i < pts.length - 1; i++) {
      const isH = Math.abs(pts[i].y - pts[i + 1].y) < 0.01;
      const isV = Math.abs(pts[i].x - pts[i + 1].x) < 0.01;
      expect(isH || isV).toBe(true);
    }
  });

  it('routes reversed orientation (obstacle avoidance) around tables without cutting through', () => {
    // Table A is at (500, 100), Port Right = (750, 150)
    // Table B is at (100, 100), Port Left = (100, 150)
    // Connecting Table A's right port to Table B's left port -> must detour around tables!
    const sourcePt = { x: 750, y: 150 };
    const targetPt = { x: 100, y: 150 };
    const sRect = { x: 500, y: 100, width: 250, height: 200 };
    const tRect = { x: 100, y: 100, width: 250, height: 200 };

    const pts = drawioEntityRelationRoute(sourcePt, targetPt, false, true, sRect, tRect, 0, 1, 28);
    expect(pts.length).toBeGreaterThanOrEqual(6);

    // Verify detour routes above or below the table top/bottom bounds
    const intermediateYs = pts.slice(1, -1).map((p) => p.y);
    const minDetourY = Math.min(...intermediateYs);
    const maxDetourY = Math.max(...intermediateYs);
    const detoured = minDetourY <= sRect.y - 20 || maxDetourY >= sRect.y + sRect.height + 20;
    expect(detoured).toBe(true);
  });

  it('separates parallel edges between the same table pair with distinct lane offsets', () => {
    const sourcePt = { x: 350, y: 150 };
    const targetPt = { x: 500, y: 250 };

    const pts0 = drawioEntityRelationRoute(sourcePt, targetPt, false, true, undefined, undefined, 0, 2, 28);
    const pts1 = drawioEntityRelationRoute(sourcePt, targetPt, false, true, undefined, undefined, 1, 2, 28);

    // Mid channel X should be different between the 2 parallel edges
    expect(pts0[1].x).not.toEqual(pts1[1].x);
  });

  // ── 2. Self-Reference Loop Routing ─────────────────────────
  it('routes self-referencing foreign keys on same side with clean loop bracket', () => {
    // Table A (x: 100, y: 100, w: 250)
    // Source: col 1 on Right = (350, 140)
    // Target: col 0 on Right = (350, 110)
    const sourcePt = { x: 350, y: 140 };
    const targetPt = { x: 350, y: 110 };
    const tableRect = { x: 100, y: 100, width: 250, height: 180 };

    const pts = drawioSelfLoopRoute(sourcePt, targetPt, false, false, tableRect, 0, 28);
    expect(pts.length).toBe(4);
    expect(pts[0]).toEqual(sourcePt);
    expect(pts[pts.length - 1]).toEqual(targetPt);
    expect(pts[1].x).toBeGreaterThan(tableRect.x + tableRect.width);
    expect(pts[2].x).toBeGreaterThan(tableRect.x + tableRect.width);
    expect(pts[1].x).toEqual(pts[2].x); // Vertical bracket
  });

  it('routes self-referencing foreign keys on opposite sides around table top/bottom', () => {
    const sourcePt = { x: 350, y: 120 }; // Right side
    const targetPt = { x: 100, y: 140 }; // Left side
    const tableRect = { x: 100, y: 100, width: 250, height: 180 };

    const pts = drawioSelfLoopRoute(sourcePt, targetPt, false, true, tableRect, 0, 28);
    expect(pts.length).toBe(6);

    // Verify it loops around the top of the table
    const loopY = pts[2].y;
    expect(loopY).toBeLessThan(tableRect.y);
  });

  // ── 3. Interactive Segment Dragging ────────────────────────
  it('drags horizontal segment in Y while maintaining 90° orthogonal connections', () => {
    const initialPts = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 200, y: 200 },
      { x: 300, y: 200 },
    ];

    // Drag segment 0 (horizontal between 100,100 and 200,100) to Y = 130
    const dragged = dragDrawioSegment(initialPts, 0, 150, 130);
    expect(dragged[0]).toEqual(initialPts[0]);

    // All segments in result must remain strictly orthogonal
    for (let i = 0; i < dragged.length - 1; i++) {
      const isH = Math.abs(dragged[i].y - dragged[i + 1].y) < 1;
      const isV = Math.abs(dragged[i].x - dragged[i + 1].x) < 1;
      expect(isH || isV).toBe(true);
    }
  });

  // ── 4. Simplification & Path Generator ─────────────────────
  it('simplifies collinear points and removes backtracking hairpins', () => {
    const noisyPts = [
      { x: 100, y: 100 },
      { x: 150, y: 100 }, // Collinear
      { x: 200, y: 100 },
      { x: 200, y: 150 },
      { x: 200, y: 200 }, // Collinear
    ];

    const simplified = simplifyDrawioPoints(noisyPts);
    expect(simplified.length).toBe(3);
    expect(simplified).toEqual([
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 200, y: 200 },
    ]);
  });

  it('generates rounded SVG path string with quadratic bezier Q fillets', () => {
    const pts = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 200, y: 200 },
    ];

    const path = buildDrawioRoundedPath(pts, 10, true);
    expect(path).toContain('M 100 100');
    expect(path).toContain('Q 200 100');
    expect(path).toContain('200 200');
  });

  // ── 5. Alignment Guide System ──────────────────────────────
  it('snaps 6 points (Left, Center, Right, Top, Middle, Bottom) and returns guidelines', () => {
    const allNodes = [
      { id: 'nodeA', x: 100, y: 100, width: 250, height: 180 },
    ];

    // Dragging nodeB close to Center-X of nodeA (100 + 125 = 225)
    // nodeB is at x = 103 (diff = 3 <= tolerance 6)
    const res = calculateAlignmentGuides('nodeB', 103, 98, 250, 180, allNodes, 6);

    expect(res.snappedX).toBe(100); // Snapped to Left-to-Left
    expect(res.snappedY).toBe(100); // Snapped to Top-to-Top
    expect(res.guides.some((g) => g.orientation === 'vertical')).toBe(true);
    expect(res.guides.some((g) => g.orientation === 'horizontal')).toBe(true);
  });

  // ── 6. Strict Orthogonality Guarantee (Zero Diagonals) ──
  it('guarantees 100% strictly orthogonal segments (zero diagonal lines) even with arbitrary waypoints', () => {
    const start = { x: 100, y: 120 };
    const end = { x: 500, y: 340 };
    const rawWaypoints = [
      { id: 'wp1', x: 233, y: 187 }, // Arbitrary diagonal positions
      { id: 'wp2', x: 412, y: 290 },
    ];

    const routed = getDrawioEdgePoints(start, end, false, true, rawWaypoints, 'smoothstep');
    expect(routed[0]).toEqual(start);
    expect(routed[routed.length - 1]).toEqual(end);

    for (let i = 0; i < routed.length - 1; i++) {
      const p1 = routed[i];
      const p2 = routed[i + 1];
      const isH = Math.abs(p1.y - p2.y) < 0.01;
      const isV = Math.abs(p1.x - p2.x) < 0.01;
      expect(isH || isV).toBe(true);
    }
  });

  it('preserves start and end table port anchor positions during segment drag on 2-point direct line', () => {
    const startPt = { x: 100, y: 150 };
    const endPt = { x: 400, y: 150 };
    const twoPts = [startPt, endPt];

    // Drag the horizontal line down to Y = 200
    const dragged = dragDrawioSegment(twoPts, 0, 250, 200);

    expect(dragged[0]).toEqual(startPt);
    expect(dragged[dragged.length - 1]).toEqual(endPt);

    for (let i = 0; i < dragged.length - 1; i++) {
      const p1 = dragged[i];
      const p2 = dragged[i + 1];
      const isH = Math.abs(p1.y - p2.y) < 0.01;
      const isV = Math.abs(p1.x - p2.x) < 0.01;
      expect(isH || isV).toBe(true);
    }
  });
});
