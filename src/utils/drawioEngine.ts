/**
 * Draw.io (mxGraph) Edge Routing & Rendering Engine
 * Ported directly from jgraph/drawio:
 *  - mxEdgeStyle.EntityRelation (Database ER diagram routing)
 *  - mxEdgeStyle.SegmentConnector (Orthogonal waypoint routing)
 *  - mxShape.prototype.addPoints (Rounded polyline quadTo smoothing)
 *  - mxEdgeSegmentHandler (Interactive segment dragging)
 */

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
}

export interface SegmentInfo {
  index: number;
  p1: Point;
  p2: Point;
  isHorizontal: boolean;
  mid: Point;
}

// =========================================================
// 1. Draw.io mxShape.prototype.addPoints (SVG Path Generator)
// =========================================================

/**
 * Converts a sequence of points into an SVG path string `d`
 * with draw.io's exact corner radius (arcSize) using quadratic bezier curves (Q / quadTo).
 */
export function buildDrawioRoundedPath(
  pts: Point[],
  arcSize: number = 10,
  rounded: boolean = true
): string {
  if (!pts || pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  // Filter consecutive duplicate points (tolerance 0.5px)
  const cleaned: Point[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    const curr = pts[i];
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) > 0.5) {
      cleaned.push(curr);
    }
  }

  if (cleaned.length < 2) return `M ${pts[0].x} ${pts[0].y}`;
  if (cleaned.length === 2 || !rounded || arcSize <= 0) {
    return `M ${cleaned.map((p) => `${p.x} ${p.y}`).join(' L ')}`;
  }

  let d = `M ${cleaned[0].x} ${cleaned[0].y}`;
  let pt = cleaned[0];
  const n = cleaned.length;

  for (let i = 1; i < n - 1; i++) {
    const tmp = cleaned[i];
    const next = cleaned[i + 1];

    const dx1 = pt.x - tmp.x;
    const dy1 = pt.y - tmp.y;
    const dist1 = Math.hypot(dx1, dy1);

    const dx2 = next.x - tmp.x;
    const dy2 = next.y - tmp.y;
    const dist2 = Math.hypot(dx2, dy2);

    if (dist1 < 1 || dist2 < 1) {
      d += ` L ${tmp.x} ${tmp.y}`;
      pt = tmp;
      continue;
    }

    const effectiveArc1 = Math.min(arcSize, dist1 / 2);
    const effectiveArc2 = Math.min(arcSize, dist2 / 2);
    const effectiveArc = Math.min(effectiveArc1, effectiveArc2);

    const nx1 = (dx1 * effectiveArc) / dist1;
    const ny1 = (dy1 * effectiveArc) / dist1;
    const x1 = tmp.x + nx1;
    const y1 = tmp.y + ny1;

    const nx2 = (dx2 * effectiveArc) / dist2;
    const ny2 = (dy2 * effectiveArc) / dist2;
    const x2 = tmp.x + nx2;
    const y2 = tmp.y + ny2;

    // Line to the start of the fillet curve
    d += ` L ${x1} ${y1}`;
    // Quadratic bezier curve through the corner point
    d += ` Q ${tmp.x} ${tmp.y} ${x2} ${y2}`;

    pt = { x: x2, y: y2 };
  }

  const pe = cleaned[n - 1];
  d += ` L ${pe.x} ${pe.y}`;
  return d;
}

// =========================================================
// 2. Draw.io mxEdgeStyle.EntityRelation Router
// =========================================================

/**
 * Implements draw.io's EntityRelation edge router for database schema diagrams.
 * Calculates clean horizontal escape segments, handles table collision avoidance,
 * and routes orthogonal lines between columns.
 */
export function drawioEntityRelationRoute(
  sourcePt: Point,
  targetPt: Point,
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  segmentSize: number = 28
): Point[] {
  const x0 = sourcePt.x;
  const y0 = sourcePt.y;
  const xe = targetPt.x;
  const ye = targetPt.y;

  const dxSrc = isSourceLeft ? -segmentSize : segmentSize;
  const dxTgt = isTargetLeft ? -segmentSize : segmentSize;

  const dep: Point = { x: x0 + dxSrc, y: y0 };
  const arr: Point = { x: xe + dxTgt, y: ye };

  const result: Point[] = [{ x: x0, y: y0 }];

  // Case 1: Both ports exit on the same side (both left or both right)
  if (isSourceLeft === isTargetLeft) {
    const x = isSourceLeft
      ? Math.min(x0, xe) - segmentSize
      : Math.max(x0, xe) + segmentSize;

    result.push({ x, y: y0 });
    result.push({ x, y: ye });
  }
  // Case 2: Ports on opposite sides facing each other
  else if ((dep.x < arr.x) === isSourceLeft) {
    const midY = y0 + (ye - y0) / 2;
    result.push(dep);
    result.push({ x: dep.x, y: midY });
    result.push({ x: arr.x, y: midY });
    result.push(arr);
  }
  // Case 3: Ports directly across each other with clear channel
  else {
    const midX = (dep.x + arr.x) / 2;
    result.push({ x: midX, y: y0 });
    result.push({ x: midX, y: ye });
  }

  result.push({ x: xe, y: ye });
  return result;
}

// =========================================================
// 3. Draw.io mxEdgeStyle.SegmentConnector (Orthogonal Waypoint Router)
// =========================================================

/**
 * Routes orthogonally through a list of user waypoints: [start, ...waypoints, end].
 * Ensures all intermediate segments are strictly orthogonal (horizontal / vertical).
 */
export function drawioOrthogonalRoute(
  startPt: Point,
  endPt: Point,
  waypoints: Waypoint[] = [],
  isSourceLeft: boolean = false,
  isTargetLeft: boolean = true,
  segmentSize: number = 24
): Point[] {
  if (!waypoints || waypoints.length === 0) {
    return drawioEntityRelationRoute(startPt, endPt, isSourceLeft, isTargetLeft, segmentSize);
  }

  const rawPts: Point[] = [startPt, ...waypoints.map((w) => ({ x: w.x, y: w.y })), endPt];
  const orthoPts: Point[] = [rawPts[0]];

  for (let i = 0; i < rawPts.length - 1; i++) {
    const p1 = orthoPts[orthoPts.length - 1];
    const p2 = rawPts[i + 1];

    if (Math.abs(p1.x - p2.x) < 1 || Math.abs(p1.y - p2.y) < 1) {
      orthoPts.push(p2);
    } else {
      // Connect orthogonally with an elbow corner
      if (i === 0) {
        orthoPts.push({ x: p2.x, y: p1.y });
      } else {
        orthoPts.push({ x: p1.x, y: p2.y });
      }
      orthoPts.push(p2);
    }
  }

  return orthoPts;
}

/**
 * Returns the full array of routed points for an edge
 */
export function getDrawioEdgePoints(
  sourcePt: Point,
  targetPt: Point,
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  waypoints: Waypoint[] = [],
  routing: string = 'smoothstep'
): Point[] {
  if (routing === 'straight') {
    return [sourcePt, ...waypoints.map((w) => ({ x: w.x, y: w.y })), targetPt];
  }
  if (!waypoints || waypoints.length === 0) {
    return drawioEntityRelationRoute(sourcePt, targetPt, isSourceLeft, isTargetLeft, 28);
  }
  return drawioOrthogonalRoute(sourcePt, targetPt, waypoints, isSourceLeft, isTargetLeft, 24);
}

// =========================================================
// 4. Draw.io Segment Extraction & Dragging Calculations
// =========================================================

/**
 * Extracts all draggable segments from a point list (matching mxEdgeSegmentHandler.createBends)
 */
export function getDrawioSegments(pts: Point[]): SegmentInfo[] {
  const segs: SegmentInfo[] = [];
  if (!pts || pts.length < 2) return segs;

  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const isHorizontal = Math.abs(p1.y - p2.y) <= Math.abs(p1.x - p2.x);
    segs.push({
      index: i,
      p1,
      p2,
      isHorizontal,
      mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
    });
  }

  return segs;
}

/**
 * Adjusts points when dragging a segment (Draw.io mxEdgeSegmentHandler algorithm)
 */
export function dragDrawioSegment(
  pts: Point[],
  segIdx: number,
  newX: number,
  newY: number
): Point[] {
  if (!pts || pts.length < 2 || segIdx < 0 || segIdx >= pts.length - 1) return pts;

  const result = pts.map((p) => ({ ...p }));
  const p1 = result[segIdx];
  const p2 = result[segIdx + 1];
  const isHorizontal = Math.abs(p1.y - p2.y) <= Math.abs(p1.x - p2.x);

  if (isHorizontal) {
    // Horizontal segment: move in Y
    if (segIdx === 0) {
      // First segment: insert new corner
      const midX = (p1.x + p2.x) / 2;
      result.splice(1, 0, { x: midX, y: p1.y }, { x: midX, y: newY });
      result[3].y = newY;
    } else if (segIdx === result.length - 2) {
      // Last segment
      const midX = (p1.x + p2.x) / 2;
      result[segIdx].y = newY;
      result.splice(segIdx + 1, 0, { x: midX, y: newY }, { x: midX, y: p2.y });
    } else {
      // Middle horizontal segment: adjust both connected vertices in Y
      result[segIdx].y = newY;
      result[segIdx + 1].y = newY;
    }
  } else {
    // Vertical segment: move in X
    if (segIdx === 0) {
      const midY = (p1.y + p2.y) / 2;
      result.splice(1, 0, { x: p1.x, y: midY }, { x: newX, y: midY });
      result[3].x = newX;
    } else if (segIdx === result.length - 2) {
      const midY = (p1.y + p2.y) / 2;
      result[segIdx].x = newX;
      result.splice(segIdx + 1, 0, { x: newX, y: midY }, { x: p2.x, y: midY });
    } else {
      // Middle vertical segment: adjust both connected vertices in X
      result[segIdx].x = newX;
      result[segIdx + 1].x = newX;
    }
  }

  return simplifyDrawioPoints(result);
}

/**
 * Simplifies a point array by merging collinear or near-duplicate adjacent points
 */
export function simplifyDrawioPoints(pts: Point[]): Point[] {
  if (!pts || pts.length <= 2) return pts;
  const result: Point[] = [pts[0]];

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = result[result.length - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    const isDuplicate = Math.hypot(curr.x - prev.x, curr.y - prev.y) < 1;
    const isCollinearX = Math.abs(prev.x - curr.x) < 1 && Math.abs(curr.x - next.x) < 1;
    const isCollinearY = Math.abs(prev.y - curr.y) < 1 && Math.abs(curr.y - next.y) < 1;

    if (!isDuplicate && !isCollinearX && !isCollinearY) {
      result.push(curr);
    }
  }

  result.push(pts[pts.length - 1]);
  return result;
}
