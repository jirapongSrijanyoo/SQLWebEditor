import React, { useState, useMemo } from 'react';
import {
  EdgeProps,
  EdgeLabelRenderer,
  useReactFlow,
  getSmoothStepPath,
  getBezierPath,
  getStraightPath,
  Edge,
} from '@xyflow/react';
import { EdgeRelationData, Waypoint, RoutingType, LineStyle, RelationMarker } from '../types/db';
import { Trash2, X, Settings } from 'lucide-react';

const ROUTINGS: { value: RoutingType; label: string }[] = [
  { value: 'smoothstep', label: 'Smooth' },
  { value: 'step', label: 'Step' },
  { value: 'bezier', label: 'Bezier' },
  { value: 'straight', label: 'Straight' },
];

const LINE_STYLES: { value: LineStyle; label: string }[] = [
  { value: 'solid', label: 'Solid' },
  { value: 'double', label: 'Double' },
  { value: 'dashed', label: 'Dashed' },
  { value: 'dotted', label: 'Dotted' },
];

export default function CustomEdge(props: EdgeProps) {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    selected,
    data,
  } = props;

  const { screenToFlowPosition, setEdges, setNodes } = useReactFlow();
  const [activeToolbarTab, setActiveToolbarTab] = useState<'line' | 'markers' | null>(null);

  const edgeData = (data || {}) as EdgeRelationData;
  const waypoints = edgeData.waypoints || [];
  const sourceMarker = edgeData.sourceMarker || 'none';
  const targetMarker = edgeData.targetMarker || 'arrow';
  const lineStyle = edgeData.lineStyle || 'solid';
  const routing = edgeData.routing || 'smoothstep';
  const strokeWidth = edgeData.strokeWidth !== undefined ? edgeData.strokeWidth : 2.5;
  const strokeColor = edgeData.strokeColor || '#818cf8';
  const strokeColorEnd = edgeData.strokeColorEnd || '#f43f5e';
  const isGradient = edgeData.isGradient || false;

  const markerStartUrl = sourceMarker !== 'none' ? `url(#marker-${sourceMarker})` : undefined;
  const markerEndUrl = targetMarker !== 'none' ? `url(#marker-${targetMarker})` : undefined;

  const points = useMemo(() => {
    return [
      { x: sourceX, y: sourceY },
      ...waypoints,
      { x: targetX, y: targetY },
    ];
  }, [sourceX, sourceY, waypoints, targetX, targetY]);

  // ── Calculate SVG Path ──────────────────────────────────────
  const edgePath = useMemo(() => {
    if (waypoints.length === 0) {
      if (routing === 'straight') {
        const [p] = getStraightPath({ sourceX, sourceY, targetX, targetY });
        return p;
      }
      if (routing === 'bezier') {
        const [p] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
        return p;
      }
      const [p] = getSmoothStepPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        borderRadius: routing === 'smoothstep' ? 12 : 0,
      });
      return p;
    }

    // Path with Waypoints
    if (routing === 'straight') {
      let p = `M ${sourceX} ${sourceY}`;
      for (let i = 0; i < waypoints.length; i++) {
        p += ` L ${waypoints[i].x} ${waypoints[i].y}`;
      }
      p += ` L ${targetX} ${targetY}`;
      return p;
    }

    // Orthogonal step routing through all waypoints
    let currentPath = `M ${sourceX} ${sourceY}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const midX = p1.x + (p2.x - p1.x) / 2;

      if (routing === 'smoothstep') {
        const radius = Math.min(12, Math.abs(p2.x - p1.x) / 2, Math.abs(p2.y - p1.y) / 2);
        if (radius > 2) {
          currentPath += ` L ${midX - (p2.x > p1.x ? radius : -radius)} ${p1.y}`;
          currentPath += ` Q ${midX} ${p1.y} ${midX} ${p1.y + (p2.y > p1.y ? radius : -radius)}`;
          currentPath += ` L ${midX} ${p2.y - (p2.y > p1.y ? radius : -radius)}`;
          currentPath += ` Q ${midX} ${p2.y} ${midX + (p2.x > p1.x ? radius : -radius)} ${p2.y}`;
        } else {
          currentPath += ` L ${midX} ${p1.y} L ${midX} ${p2.y}`;
        }
      } else {
        // Sharp Step
        currentPath += ` L ${midX} ${p1.y} L ${midX} ${p2.y}`;
      }
    }
    currentPath += ` L ${targetX} ${targetY}`;
    return currentPath;
  }, [waypoints, routing, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, points]);

  // Center coordinate for floating toolbar
  const centerCoord = useMemo(() => {
    if (waypoints.length > 0) {
      const midIdx = Math.floor(waypoints.length / 2);
      return { x: waypoints[midIdx].x, y: waypoints[midIdx].y };
    }
    return { x: (sourceX + targetX) / 2, y: (sourceY + targetY) / 2 };
  }, [waypoints, sourceX, sourceY, targetX, targetY]);

  const updateEdgeData = (fields: Partial<EdgeRelationData>) => {
    setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id !== id) return edge;
        return {
          ...edge,
          data: { ...(edge.data || {}), ...fields },
        };
      })
    );
  };

  // ── Waypoint Dragging ───────────────────────────────────────
  const onWaypointPointerDown = (event: React.PointerEvent, index: number) => {
    event.stopPropagation();
    event.preventDefault();

    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);

    const handlePointerMove = (e: PointerEvent) => {
      const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });

      setEdges((eds: Edge[]) =>
        eds.map((edge) => {
          if (edge.id !== id) return edge;
          const oldWps = (edge.data as any)?.waypoints || [];
          const newWaypoints = [...oldWps];
          if (newWaypoints[index]) {
            let targetXVal = Math.round(flowPos.x / 5) * 5;
            let targetYVal = Math.round(flowPos.y / 5) * 5;

            // Alignment Snapping with adjacent points
            const snapThreshold = 8;
            const prevPoint = index === 0 ? { x: sourceX, y: sourceY } : newWaypoints[index - 1];
            const nextPoint = index === newWaypoints.length - 1 ? { x: targetX, y: targetY } : newWaypoints[index + 1];

            if (Math.abs(targetXVal - prevPoint.x) < snapThreshold) targetXVal = prevPoint.x;
            if (Math.abs(targetYVal - prevPoint.y) < snapThreshold) targetYVal = prevPoint.y;
            if (Math.abs(targetXVal - nextPoint.x) < snapThreshold) targetXVal = nextPoint.x;
            if (Math.abs(targetYVal - nextPoint.y) < snapThreshold) targetYVal = nextPoint.y;

            newWaypoints[index] = {
              ...newWaypoints[index],
              x: targetXVal,
              y: targetYVal,
            };
          }
          return {
            ...edge,
            data: {
              ...(edge.data || {}),
              waypoints: newWaypoints,
            },
          };
        })
      );
    };

    const handlePointerUp = () => {
      target.releasePointerCapture(event.pointerId);
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
    };

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
  };

  // ── Delete Waypoint ─────────────────────────────────────────
  const deleteWaypoint = (index: number) => {
    setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id !== id) return edge;
        const oldWps = (edge.data as any)?.waypoints || [];
        const newWaypoints = oldWps.filter((_: any, i: number) => i !== index);
        return {
          ...edge,
          data: {
            ...(edge.data || {}),
            waypoints: newWaypoints,
          },
        };
      })
    );
  };

  // ── Midpoint Drag / Add Bend ────────────────────────────────
  const handleMidpointPointerDown = (
    event: React.PointerEvent,
    insertIndex: number,
    midX: number,
    midY: number
  ) => {
    event.stopPropagation();
    event.preventDefault();

    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);

    const newWpId = `wp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newWp: Waypoint = {
      id: newWpId,
      x: Math.round(midX / 5) * 5,
      y: Math.round(midY / 5) * 5,
    };

    setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id !== id) return edge;
        const oldWps = (edge.data as any)?.waypoints || [];
        const newWps = [...oldWps];
        newWps.splice(insertIndex, 0, newWp);
        return {
          ...edge,
          data: {
            ...(edge.data || {}),
            waypoints: newWps,
          },
        };
      })
    );

    const handlePointerMove = (e: PointerEvent) => {
      const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      setEdges((eds) =>
        eds.map((edge) => {
          if (edge.id !== id) return edge;
          const oldWps = (edge.data as any)?.waypoints || [];
          const newWps = oldWps.map((wp: Waypoint) => {
            if (wp.id === newWpId) {
              return {
                ...wp,
                x: Math.round(flowPos.x / 5) * 5,
                y: Math.round(flowPos.y / 5) * 5,
              };
            }
            return wp;
          });
          return {
            ...edge,
            data: {
              ...(edge.data || {}),
              waypoints: newWps,
            },
          };
        })
      );
    };

    const handlePointerUp = () => {
      target.releasePointerCapture(event.pointerId);
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
    };

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
  };

  // ── Segment Dragging ────────────────────────────────────────
  const onSegmentPointerDown = (event: React.PointerEvent, segmentIndex: number) => {
    event.stopPropagation();
    event.preventDefault();

    const startFlowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });

    let initialWps = [...waypoints];
    if (waypoints.length === 0) {
      const midX = sourceX + (targetX - sourceX) / 2;
      const wp1: Waypoint = {
        id: `wp_auto_1_${Date.now()}`,
        x: Math.round(midX / 5) * 5,
        y: Math.round(sourceY / 5) * 5,
      };
      const wp2: Waypoint = {
        id: `wp_auto_2_${Date.now()}`,
        x: Math.round(midX / 5) * 5,
        y: Math.round(targetY / 5) * 5,
      };
      initialWps = [wp1, wp2];

      setEdges((eds) =>
        eds.map((edge) => {
          if (edge.id !== id) return edge;
          return {
            ...edge,
            data: {
              ...(edge.data || {}),
              waypoints: initialWps,
            },
          };
        })
      );
    }

    const initialWaypoints = initialWps;
    const p1 = points[segmentIndex];
    const p2 = points[segmentIndex + 1];
    const isHorizontal = p1 && p2 ? Math.abs(p1.y - p2.y) < 15 : false;
    const isVertical = p1 && p2 ? Math.abs(p1.x - p2.x) < 15 : false;
    const dragDirection = isHorizontal ? 'horizontal' : isVertical ? 'vertical' : 'both';

    const handlePointerMove = (e: PointerEvent) => {
      const currentFlowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const dx = Math.round((currentFlowPos.x - startFlowPos.x) / 5) * 5;
      const dy = Math.round((currentFlowPos.y - startFlowPos.y) / 5) * 5;

      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;

      setEdges((eds) =>
        eds.map((edge) => {
          if (edge.id !== id) return edge;
          const currentWps = [...((edge.data as any)?.waypoints || initialWaypoints)];

          const newWps = currentWps.map((wp: Waypoint, i: number) => {
            const initialWp = initialWaypoints[i] || wp;
            const isLeftBound = i === segmentIndex - 1;
            const isRightBound = i === segmentIndex;

            if (isLeftBound || isRightBound) {
              if (dragDirection === 'horizontal') {
                return { ...wp, y: initialWp.y + dy };
              } else if (dragDirection === 'vertical') {
                return { ...wp, x: initialWp.x + dx };
              } else {
                return {
                  ...wp,
                  x: initialWp.x + dx,
                  y: initialWp.y + dy,
                };
              }
            }
            return wp;
          });

          return {
            ...edge,
            data: {
              ...(edge.data || {}),
              waypoints: newWps,
            },
          };
        })
      );
    };

    const handlePointerUp = () => {
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
    };

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
  };

  // ── Delete Relation ─────────────────────────────────────────
  const handleDeleteRelation = () => {
    setEdges((eds) => eds.filter((e) => e.id !== id));
    // Clear FK status on target column if no other edges point to it
    const targetColId = edgeData.targetColumnId;
    const targetNodeId = props.target;
    if (targetNodeId && targetColId) {
      setNodes((prevNodes) =>
        prevNodes.map((n) => {
          if (n.id !== targetNodeId) return n;
          const d = n.data as any;
          const newCols = (d.columns || []).map((col: any) => {
            if (col.id !== targetColId) return col;
            return { ...col, isFK: false };
          });
          return { ...n, data: { ...d, columns: newCols } };
        })
      );
    }
  };

  const gradientId = `gradient-${id}`;

  return (
    <>
      {/* ── Gradient Definition if applicable ─────────────────── */}
      {isGradient && (
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={strokeColor} />
            <stop offset="100%" stopColor={strokeColorEnd} />
          </linearGradient>
        </defs>
      )}

      {/* ── Visible SVG Path ──────────────────────────────────── */}
      <g style={{ color: strokeColor }}>
        {lineStyle === 'double' ? (
          <>
            <path
              d={edgePath}
              fill="none"
              stroke={isGradient ? `url(#${gradientId})` : 'currentColor'}
              strokeWidth={strokeWidth + 3}
              markerStart={markerStartUrl}
              markerEnd={markerEndUrl}
              className="react-flow__edge-path"
              style={{ cursor: 'pointer', transition: 'stroke 0.15s, stroke-width 0.15s' }}
            />
            <path
              d={edgePath}
              fill="none"
              stroke="#09090b"
              strokeWidth={Math.max(1, strokeWidth - 0.5)}
              className="react-flow__edge-path"
              style={{ cursor: 'pointer' }}
            />
          </>
        ) : (
          <path
            d={edgePath}
            fill="none"
            stroke={isGradient ? `url(#${gradientId})` : 'currentColor'}
            strokeWidth={strokeWidth}
            strokeDasharray={
              lineStyle === 'dashed' ? '6,4' : lineStyle === 'dotted' ? '2,5' : undefined
            }
            strokeLinecap={lineStyle === 'dotted' ? 'round' : undefined}
            markerStart={markerStartUrl}
            markerEnd={markerEndUrl}
            className="react-flow__edge-path"
            style={{ cursor: 'pointer', transition: 'stroke 0.15s, stroke-width 0.15s' }}
          />
        )}

        {/* Thick Invisible Hit Area for Easy Selection */}
        <path
          d={edgePath}
          fill="none"
          stroke="transparent"
          strokeWidth={16}
          style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
        />
      </g>

      {/* ── Interactive Segments (Draggable Hit Areas) ─────────── */}
      {selected &&
        points.map((p, i) => {
          if (i === points.length - 1) return null;
          const p1 = points[i];
          const p2 = points[i + 1];
          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;

          const isHorizontal = Math.abs(p1.y - p2.y) < 15;
          const isVertical = Math.abs(p1.x - p2.x) < 15;
          const cursorStyle = isHorizontal ? 'ns-resize' : isVertical ? 'ew-resize' : 'move';

          let segmentPath = `M ${p1.x} ${p1.y}`;
          if (waypoints.length > 0 && (routing === 'step' || routing === 'smoothstep')) {
            segmentPath += ` L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
          } else {
            segmentPath += ` L ${p2.x} ${p2.y}`;
          }

          return (
            <g key={`seg-${i}`}>
              {/* Draggable segment path */}
              <path
                d={segmentPath}
                fill="none"
                stroke="transparent"
                strokeWidth={12}
                style={{ cursor: cursorStyle, pointerEvents: 'stroke' }}
                onPointerDown={(e) => onSegmentPointerDown(e, i)}
              />

              {/* Midpoint Handle (+) for adding new bends */}
              <EdgeLabelRenderer>
                <div
                  style={{
                    position: 'absolute',
                    transform: `translate(-50%, -50%) translate(${midX}px, ${midY}px)`,
                    pointerEvents: 'all',
                    zIndex: 999,
                  }}
                  className="nodrag nopan"
                >
                  <div
                    onPointerDown={(e) => handleMidpointPointerDown(e, i, midX, midY)}
                    className="w-3.5 h-3.5 rounded-full bg-zinc-950 border-2 border-indigo-400 hover:bg-indigo-500 hover:scale-125 hover:border-white transition-all shadow-md cursor-crosshair flex items-center justify-center"
                    title="คลิกหรือลากเพื่อเพิ่มมุมหักเส้น"
                  />
                </div>
              </EdgeLabelRenderer>
            </g>
          );
        })}

      {/* ── Waypoint Handles ──────────────────────────────────── */}
      {selected && (
        <EdgeLabelRenderer>
          {waypoints.map((wp: Waypoint, index: number) => (
            <div
              key={wp.id}
              style={{
                position: 'absolute',
                transform: `translate(-50%, -50%) translate(${wp.x}px, ${wp.y}px)`,
                pointerEvents: 'all',
                zIndex: 1000,
              }}
              className="nodrag nopan group"
            >
              <div
                onPointerDown={(e) => onWaypointPointerDown(e, index)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  deleteWaypoint(index);
                }}
                className="w-4 h-4 rounded-full bg-indigo-500 border-2 border-zinc-950 hover:bg-violet-400 hover:scale-125 transition-all shadow-lg cursor-move flex items-center justify-center"
                title="ลากขยับจุด หรือดับเบิลคลิกเพื่อลบ"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteWaypoint(index);
                }}
                className="absolute -top-3 -right-3 w-3.5 h-3.5 rounded-full bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow"
                title="Delete bend"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
        </EdgeLabelRenderer>
      )}

      {/* ── Floating Edge Toolbar on Canvas ───────────────────── */}
      {selected && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${centerCoord.x}px, ${centerCoord.y + 40}px)`,
              pointerEvents: 'all',
              zIndex: 1010,
            }}
            className="nodrag nopan flex flex-col items-center gap-1.5 animate-in fade-in zoom-in-95 duration-100 select-none"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Main Pill Toolbar */}
            <div className="bg-zinc-950/95 border border-zinc-700/90 backdrop-blur-md rounded-full px-3 py-1.5 shadow-2xl flex items-center gap-1.5">
              {/* Line Settings Toggle */}
              <button
                onClick={() => setActiveToolbarTab(activeToolbarTab === 'line' ? null : 'line')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeToolbarTab === 'line'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
                title="ปรับแต่งสไตล์เส้น"
              >
                <Settings className="w-3 h-3" />
                <span>เส้น</span>
              </button>

              <div className="w-px h-3.5 bg-zinc-800" />

              {/* Reset Waypoints */}
              <button
                onClick={() => updateEdgeData({ waypoints: [] })}
                disabled={waypoints.length === 0}
                className={`px-2 py-1 rounded-full text-[10px] font-mono font-semibold flex items-center gap-1 transition-all ${
                  waypoints.length > 0
                    ? 'text-amber-400 hover:text-amber-200 hover:bg-amber-950/40 cursor-pointer'
                    : 'text-zinc-700 cursor-not-allowed'
                }`}
                title="Reset เส้น (ล้างจุดดัดทั้งหมด)"
              >
                <span>Reset</span>
              </button>

              <div className="w-px h-3.5 bg-zinc-800" />

              {/* Delete Relation */}
              <button
                onClick={handleDeleteRelation}
                className="p-1 rounded-full text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition-all cursor-pointer"
                title="Delete Relation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Line Settings Popover */}
            {activeToolbarTab === 'line' && (
              <div className="bg-zinc-950/95 border border-zinc-700 rounded-2xl p-3 shadow-2xl flex flex-col gap-2.5 w-[240px] animate-in fade-in slide-in-from-top-1 duration-100 text-zinc-300 backdrop-blur-xl">
                <div className="flex items-center justify-between pb-1 border-b border-zinc-800">
                  <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider font-sans">
                    Line Settings
                  </span>
                  <button
                    onClick={() => setActiveToolbarTab(null)}
                    className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Routing buttons */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">
                    Routing
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {ROUTINGS.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => updateEdgeData({ routing: r.value })}
                        className={`py-1.5 rounded-lg border text-[9px] font-mono transition-all cursor-pointer ${
                          routing === r.value
                            ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300'
                            : 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Line Style buttons */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">
                    Style
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {LINE_STYLES.map((s) => (
                      <button
                        key={s.value}
                        onClick={() => updateEdgeData({ lineStyle: s.value })}
                        className={`py-1.5 rounded-lg border text-[9px] font-mono transition-all cursor-pointer ${
                          lineStyle === s.value
                            ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300'
                            : 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Palettes */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">
                    Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['#818cf8', '#10b981', '#f43f5e', '#f59e0b', '#06b6d4', '#64748b', '#ffffff'].map((c) => (
                      <button
                        key={c}
                        onClick={() => updateEdgeData({ strokeColor: c, isGradient: false })}
                        style={{ backgroundColor: c }}
                        className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                          strokeColor.toLowerCase() === c.toLowerCase() && !isGradient
                            ? 'scale-125 border-white ring-2 ring-indigo-500/50'
                            : 'border-zinc-700 hover:scale-110'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
