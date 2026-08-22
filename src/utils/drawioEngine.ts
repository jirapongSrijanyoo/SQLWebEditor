/**
 * Draw.io (mxGraph) Edge Routing & Rendering Engine
 * Self-contained TypeScript implementation of:
 *  - mxEdgeStyle.EntityRelation (Database ER diagram routing with jetty & obstacle avoidance)
 *  - mxEdgeStyle.Loop (Self-reference / same-table recursive relation routing)
 *  - mxEdgeStyle.SegmentConnector & OrthConnector (Orthogonal waypoint routing)
 *  - mxEdgeSegmentHandler (Interactive segment dragging with 90° preservation & auto-snapping)
 *  - mxShape.prototype.addPoints (Smooth rounded polyline quadTo fillet curves)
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
  length: number;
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
// 2. Draw.io mxEdgeStyle.Loop (Self-Reference Router)
// =========================================================

/**
 * Implements draw.io's Loop edge style for self-referencing foreign keys (same table).
 * Generates an elegant loop bracket on the side or routes around the table top/bottom without cutting across columns.
 */
export function drawioSelfLoopRoute(
  sourcePt: Point,
  targetPt: Point,
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  tableRect?: Rect,
  edgeIndex: number = 0,
  segmentSize: number = 28
): Point[] {
  const x0 = sourcePt.x;
  const y0 = sourcePt.y;
  const xe = targetPt.x;
  const ye = targetPt.y;

  const laneOffset = edgeIndex * 14;

  // Case 1: Both ports on the Right side
  if (!isSourceLeft && !isTargetLeft) {
    const tableRight = tableRect ? tableRect.x + tableRect.width : Math.max(x0, xe);
    const loopX = tableRight + segmentSize + laneOffset;
    return [
      { x: x0, y: y0 },
      { x: loopX, y: y0 },
      { x: loopX, y: ye },
      { x: xe, y: ye },
    ];
  }

  // Case 2: Both ports on the Left side
  if (isSourceLeft && isTargetLeft) {
    const tableLeft = tableRect ? tableRect.x : Math.min(x0, xe);
    const loopX = tableLeft - segmentSize - laneOffset;
    return [
      { x: x0, y: y0 },
      { x: loopX, y: y0 },
      { x: loopX, y: ye },
      { x: xe, y: ye },
    ];
  }

  // Case 3: Opposite sides on same table (e.g. Source on Right, Target on Left)
  // Must route around the top or bottom of the table to prevent cutting through rows
  const tableTop = tableRect ? tableRect.y : Math.min(y0, ye) - 40;
  const tableBottom = tableRect ? tableRect.y + tableRect.height : Math.max(y0, ye) + 40;
  const tableLeft = tableRect ? tableRect.x : Math.min(x0, xe);
  const tableRight = tableRect ? tableRect.x + tableRect.width : Math.max(x0, xe);

  const routeTop = (y0 + ye) / 2 <= (tableTop + tableBottom) / 2;

  const srcEscapeX = isSourceLeft ? tableLeft - segmentSize - laneOffset : tableRight + segmentSize + laneOffset;
  const tgtEscapeX = isTargetLeft ? tableLeft - segmentSize - laneOffset : tableRight + segmentSize + laneOffset;

  if (routeTop) {
    const detourY = tableTop - segmentSize - laneOffset;
    return [
      { x: x0, y: y0 },
      { x: srcEscapeX, y: y0 },
      { x: srcEscapeX, y: detourY },
      { x: tgtEscapeX, y: detourY },
      { x: tgtEscapeX, y: ye },
      { x: xe, y: ye },
    ];
  } else {
    const detourY = tableBottom + segmentSize + laneOffset;
    return [
      { x: x0, y: y0 },
      { x: srcEscapeX, y: y0 },
      { x: srcEscapeX, y: detourY },
      { x: tgtEscapeX, y: detourY },
      { x: tgtEscapeX, y: ye },
      { x: xe, y: ye },
    ];
  }
}

// =========================================================
// 3. Draw.io mxEdgeStyle.EntityRelation & Obstacle Router
// =========================================================

/**
 * Implements draw.io's EntityRelation edge router for database schema diagrams.
 * Calculates clean horizontal escape segments, handles table collision avoidance,
 * parallel lane distribution, and routes orthogonal lines between columns.
 */
export function drawioEntityRelationRoute(
  sourcePt: Point,
  targetPt: Point,
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  sourceRect?: Rect,
  targetRect?: Rect,
  edgeIndex: number = 0,
  totalEdgesInPair: number = 1,
  segmentSize: number = 28
): Point[] {
  const x0 = sourcePt.x;
  const y0 = sourcePt.y;
  const xe = targetPt.x;
  const ye = targetPt.y;

  // Multi-edge lane offset so parallel edges between the same tables don't stack directly
  const laneOffset = totalEdgesInPair > 1 ? (edgeIndex - (totalEdgesInPair - 1) / 2) * 12 : 0;

  const dxSrc = isSourceLeft ? -segmentSize : segmentSize;
  const dxTgt = isTargetLeft ? -segmentSize : segmentSize;

  const dep: Point = { x: x0 + dxSrc, y: y0 };
  const arr: Point = { x: xe + dxTgt, y: ye };

  const result: Point[] = [{ x: x0, y: y0 }];

  // Case 1: Both ports exit on the same side (both left or both right)
  if (isSourceLeft === isTargetLeft) {
    const x = isSourceLeft
      ? Math.min(x0, xe) - segmentSize - Math.abs(laneOffset)
      : Math.max(x0, xe) + segmentSize + Math.abs(laneOffset);

    result.push({ x, y: y0 });
    result.push({ x, y: ye });
  }
  // Case 2: Ports on opposite sides facing each other with clear forward channel
  // E.g. Source on Right (facing right) and Target is to the right (facing left) -> clean S-step
  else if (!isSourceLeft && isTargetLeft && dep.x < arr.x) {
    const midX = (dep.x + arr.x) / 2 + laneOffset;
    result.push({ x: midX, y: y0 });
    result.push({ x: midX, y: ye });
  }
  // Source on Left (facing left) and Target is to the left (facing right) -> clean S-step
  else if (isSourceLeft && !isTargetLeft && dep.x > arr.x) {
    const midX = (dep.x + arr.x) / 2 + laneOffset;
    result.push({ x: midX, y: y0 });
    result.push({ x: midX, y: ye });
  }
  // Case 3: Reversed Orientation or Overlapping (Source and Target facing away from each other)
  // E.g. Source is on Right, but Target table is located to the LEFT of Source table.
  // Must detour around the bounding boxes of the tables to avoid cutting across tables.
  else {
    const sTop = sourceRect ? sourceRect.y : y0 - 30;
    const sBottom = sourceRect ? sourceRect.y + sourceRect.height : y0 + 30;
    const tTop = targetRect ? targetRect.y : ye - 30;
    const tBottom = targetRect ? targetRect.y + targetRect.height : ye + 30;

    // Check whether top detour or bottom detour is shorter
    const topClearance = Math.min(sTop, tTop) - segmentSize - Math.abs(laneOffset);
    const bottomClearance = Math.max(sBottom, tBottom) + segmentSize + Math.abs(laneOffset);

    const distTop = Math.abs(y0 - topClearance) + Math.abs(ye - topClearance);
    const distBottom = Math.abs(y0 - bottomClearance) + Math.abs(ye - bottomClearance);

    const detourY = distTop <= distBottom ? topClearance : bottomClearance;

    result.push(dep);
    result.push({ x: dep.x, y: detourY });
    result.push({ x: arr.x, y: detourY });
    result.push(arr);
  }

  result.push({ x: xe, y: ye });
  return simplifyDrawioPoints(result);
}

// =========================================================
// 4. Draw.io mxEdgeStyle.SegmentConnector (Orthogonal Waypoint Router)
// =========================================================

/**
 * Routes orthogonally through a list of user waypoints: [start, ...waypoints, end].
 * Ensures all intermediate segments are strictly orthogonal (horizontal / vertical).
 */
/**
 * Routes orthogonally through a list of user waypoints: [start, ...waypoints, end].
 * Ensures all intermediate segments are strictly orthogonal (horizontal / vertical) with 0 diagonals.
 */
export function drawioOrthogonalRoute(
  startPt: Point,
  endPt: Point,
  waypoints: Waypoint[] = [],
  isSourceLeft: boolean = false,
  isTargetLeft: boolean = true,
  sourceRect?: Rect,
  targetRect?: Rect,
  edgeIndex: number = 0,
  totalEdges: number = 1,
  segmentSize: number = 24
): Point[] {
  if (!waypoints || waypoints.length === 0) {
    return drawioEntityRelationRoute(
      startPt,
      endPt,
      isSourceLeft,
      isTargetLeft,
      sourceRect,
      targetRect,
      edgeIndex,
      totalEdges,
      segmentSize
    );
  }

  const rawPts: Point[] = [startPt, ...waypoints.map((w) => ({ x: w.x, y: w.y })), endPt];
  const orthoPts: Point[] = [rawPts[0]];

  for (let i = 0; i < rawPts.length - 1; i++) {
    const p1 = orthoPts[orthoPts.length - 1];
    const p2 = rawPts[i + 1];

    const dx = Math.abs(p1.x - p2.x);
    const dy = Math.abs(p1.y - p2.y);

    if (dx < 1 || dy < 1) {
      orthoPts.push(p2);
    } else {
      // Connect orthogonally with an elbow corner (horizontal first for ERD ports)
      if (i === 0) {
        orthoPts.push({ x: p2.x, y: p1.y });
      } else if (i === rawPts.length - 2) {
        orthoPts.push({ x: p1.x, y: p2.y });
      } else {
        orthoPts.push({ x: p2.x, y: p1.y });
      }
      orthoPts.push(p2);
    }
  }

  return simplifyDrawioPoints(orthoPts);
}

/**
 * Returns the full array of routed points for an edge (guaranteed strictly 90° orthogonal)
 */
export function getDrawioEdgePoints(
  sourcePt: Point,
  targetPt: Point,
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  waypoints: Waypoint[] = [],
  routing: string = 'smoothstep',
  sourceRect?: Rect,
  targetRect?: Rect,
  isSelfLoop: boolean = false,
  edgeIndex: number = 0,
  totalEdges: number = 1
): Point[] {
  if (routing === 'straight') {
    return [sourcePt, ...waypoints.map((w) => ({ x: w.x, y: w.y })), targetPt];
  }

  if (isSelfLoop && (!waypoints || waypoints.length === 0)) {
    return drawioSelfLoopRoute(sourcePt, targetPt, isSourceLeft, isTargetLeft, sourceRect, edgeIndex, 30);
  }

  if (!waypoints || waypoints.length === 0) {
    return drawioEntityRelationRoute(
      sourcePt,
      targetPt,
      isSourceLeft,
      isTargetLeft,
      sourceRect,
      targetRect,
      edgeIndex,
      totalEdges,
      28
    );
  }

  // Waypoints contain user-modified orthogonal vertices
  return drawioOrthogonalRoute(
    sourcePt,
    targetPt,
    waypoints,
    isSourceLeft,
    isTargetLeft,
    sourceRect,
    targetRect,
    edgeIndex,
    totalEdges,
    28
  );
}

// =========================================================
// 5. Draw.io Segment Extraction & Dragging Calculations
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
    const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    segs.push({
      index: i,
      p1,
      p2,
      isHorizontal,
      mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
      length,
    });
  }

  return segs;
}

/**
 * Snaps a coordinate if it's close to any target reference coordinate within tolerance
 */
export function snapCoordinate(val: number, targets: number[], tol: number = 8): number {
  for (const t of targets) {
    if (Math.abs(val - t) <= tol) {
      return t;
    }
  }
  return val;
}

/**
 * Adjusts points when dragging a segment (Draw.io mxEdgeSegmentHandler algorithm)
 * Strictly preserves 90° orthogonality and keeps endpoints anchored to table ports.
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

  const startPt = { ...pts[0] };
  const endPt = { ...pts[pts.length - 1] };

  if (isHorizontal) {
    const otherYs = pts.filter((_, idx) => idx !== segIdx && idx !== segIdx + 1).map((p) => p.y);
    const targetY = snapCoordinate(newY, otherYs, 8);

    if (pts.length === 2) {
      const midX1 = p1.x + (p2.x - p1.x) * 0.33;
      const midX2 = p1.x + (p2.x - p1.x) * 0.67;
      return simplifyDrawioPoints([
        p1,
        { x: midX1, y: p1.y },
        { x: midX1, y: targetY },
        { x: midX2, y: targetY },
        { x: midX2, y: p2.y },
        p2,
      ]);
    }

    if (segIdx === 0) {
      const midX = p1.x + (p2.x - p1.x) / 2;
      result.splice(1, 0, { x: midX, y: p1.y }, { x: midX, y: targetY });
      result[3].y = targetY;
    } else if (segIdx === result.length - 2) {
      const midX = p1.x + (p2.x - p1.x) / 2;
      result[segIdx].y = targetY;
      result.splice(segIdx + 1, 0, { x: midX, y: targetY }, { x: midX, y: p2.y });
    } else {
      result[segIdx].y = targetY;
      result[segIdx + 1].y = targetY;
    }
  } else {
    // Vertical segment
    const otherXs = pts.filter((_, idx) => idx !== segIdx && idx !== segIdx + 1).map((p) => p.x);
    const targetX = snapCoordinate(newX, otherXs, 8);

    if (pts.length === 2) {
      const midY1 = p1.y + (p2.y - p1.y) * 0.33;
      const midY2 = p1.y + (p2.y - p1.y) * 0.67;
      return simplifyDrawioPoints([
        p1,
        { x: p1.x, y: midY1 },
        { x: targetX, y: midY1 },
        { x: targetX, y: midY2 },
        { x: p2.x, y: midY2 },
        p2,
      ]);
    }

    if (segIdx === 0) {
      const midY = p1.y + (p2.y - p1.y) / 2;
      result.splice(1, 0, { x: p1.x, y: midY }, { x: targetX, y: midY });
      result[3].x = targetX;
    } else if (segIdx === result.length - 2) {
      const midY = p1.y + (p2.y - p1.y) / 2;
      result[segIdx].x = targetX;
      result.splice(segIdx + 1, 0, { x: targetX, y: midY }, { x: p2.x, y: midY });
    } else {
      result[segIdx].x = targetX;
      result[segIdx + 1].x = targetX;
    }
  }

  // Ensure terminal connection points remain anchored at table ports
  result[0] = startPt;
  result[result.length - 1] = endPt;

  return simplifyDrawioPoints(result);
}

/**
 * Simplifies a polyline point array by:
 * 1. Removing duplicate/near-duplicate consecutive points (< 2px)
 * 2. Merging collinear points (horizontal or vertical within 2px)
 * 3. Collapsing zero-length or inverted U-turns/hairpins (backtracking spurs)
 */
export function simplifyDrawioPoints(pts: Point[]): Point[] {
  if (!pts || pts.length <= 2) return pts;

  let current = pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  let changed = true;
  let iterations = 0;

  while (changed && iterations < 15) {
    changed = false;
    iterations++;

    // Step 1: Remove duplicate adjacent points (< 2px)
    const noDups: Point[] = [current[0]];
    for (let i = 1; i < current.length; i++) {
      const prev = noDups[noDups.length - 1];
      const curr = current[i];
      if (i === current.length - 1 || Math.hypot(curr.x - prev.x, curr.y - prev.y) >= 2) {
        noDups.push(curr);
      } else {
        changed = true;
      }
    }
    current = noDups;
    if (current.length <= 2) break;

    // Step 2: Merge collinear points (Draw.io rule: remove pt1 if pt0-pt1-pt2 is a straight line)
    const noCollinear: Point[] = [current[0]];
    for (let i = 1; i < current.length - 1; i++) {
      const pt0 = noCollinear[noCollinear.length - 1];
      const pt1 = current[i];
      const pt2 = current[i + 1];

      const isStraightX = Math.abs(pt0.x - pt1.x) <= 2 && Math.abs(pt1.x - pt2.x) <= 2;
      const isStraightY = Math.abs(pt0.y - pt1.y) <= 2 && Math.abs(pt1.y - pt2.y) <= 2;

      if (!isStraightX && !isStraightY) {
        noCollinear.push(pt1);
      } else {
        changed = true;
      }
    }
    noCollinear.push(current[current.length - 1]);
    current = noCollinear;
    if (current.length <= 2) break;

    // Step 3: Remove U-turns / Hairpins / Backtracking Spurs
    const noHairpins: Point[] = [];
    let i = 0;
    while (i < current.length) {
      // 4-point hairpin: p0-p1 is parallel to p2-p3 and p1-p2 is tiny
      if (i + 3 < current.length) {
        const p0 = current[i];
        const p1 = current[i + 1];
        const p2 = current[i + 2];
        const p3 = current[i + 3];

        // Vertical hairpin: p0-p1 is vertical, p1-p2 is tiny horizontal, p2-p3 is vertical
        if (Math.abs(p0.x - p1.x) <= 3 && Math.abs(p1.x - p2.x) <= 5 && Math.abs(p2.x - p3.x) <= 3) {
          noHairpins.push(p0);
          i += 3;
          changed = true;
          continue;
        }

        // Horizontal hairpin: p0-p1 is horizontal, p1-p2 is tiny vertical, p2-p3 is horizontal
        if (Math.abs(p0.y - p1.y) <= 3 && Math.abs(p1.y - p2.y) <= 5 && Math.abs(p2.y - p3.y) <= 3) {
          noHairpins.push(p0);
          i += 3;
          changed = true;
          continue;
        }
      }

      // 3-point reverse overshoot / dead-end spur
      if (i + 2 < current.length) {
        const p0 = current[i];
        const p1 = current[i + 1];
        const p2 = current[i + 2];

        // Vertical overshoot spur
        if (Math.abs(p0.x - p1.x) <= 2 && Math.abs(p1.x - p2.x) <= 2) {
          const minP = Math.min(p0.y, p2.y);
          const maxP = Math.max(p0.y, p2.y);
          if (p1.y < minP || p1.y > maxP) {
            noHairpins.push(p0);
            i += 2;
            changed = true;
            continue;
          }
        }

        // Horizontal overshoot spur
        if (Math.abs(p0.y - p1.y) <= 2 && Math.abs(p1.y - p2.y) <= 2) {
          const minP = Math.min(p0.x, p2.x);
          const maxP = Math.max(p0.x, p2.x);
          if (p1.x < minP || p1.x > maxP) {
            noHairpins.push(p0);
            i += 2;
            changed = true;
            continue;
          }
        }
      }

      noHairpins.push(current[i]);
      i++;
    }
    current = noHairpins;
  }

  return current;
}
