import React from 'react';
import {
  BaseEdge,
  EdgeProps,
  EdgeLabelRenderer,
  useReactFlow,
  getSmoothStepPath,
  Edge,
} from '@xyflow/react';
import { EdgeRelationData, Waypoint } from '../types/db';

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

  const { screenToFlowPosition, setEdges } = useReactFlow();
  const edgeData = (data || {}) as EdgeRelationData;

  const waypoints = edgeData.waypoints || [];
  const sourceMarker = edgeData.sourceMarker || 'none';
  const targetMarker = edgeData.targetMarker || 'arrow';
  const lineStyle = edgeData.lineStyle || 'solid';
  const routing = edgeData.routing || 'smoothstep';
  const strokeWidth = edgeData.strokeWidth || 2.5; // ความหนาของเส้นสัมพันธ์ ดึงมาจากแผงด้านขวา

  const markerStartUrl = sourceMarker !== 'none' ? `url(#marker-${sourceMarker})` : undefined;
  const markerEndUrl = targetMarker !== 'none' ? `url(#marker-${targetMarker})` : undefined;

  // รายการพิกัดจุดทั้งหมดบนเส้นเชื่อม (Source -> Waypoints -> Target)
  const points = [
    { x: sourceX, y: sourceY },
    ...waypoints,
    { x: targetX, y: targetY },
  ];

  // 1. คำนวณเส้น SVG Path
  let path = '';
  
  if (waypoints.length > 0) {
    // พล็อตเส้นหักฉาก 90 องศาผ่านทุก Waypoints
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
      } else if (routing === 'straight') {
        currentPath += ` L ${p2.x} ${p2.y}`;
      } else {
        // step (orthogonal)
        currentPath += ` L ${midX} ${p1.y} L ${midX} ${p2.y}`;
      }
    }
    currentPath += ` L ${targetX} ${targetY}`;
    path = currentPath;
  } else {
    // ไม่มี Waypoints เลย ใช้ routing หักฉากมาตรฐานของ React Flow
    if (routing === 'straight') {
      path = `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`;
    } else {
      const [p] = getSmoothStepPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        borderRadius: routing === 'smoothstep' ? 12 : 0,
      });
      path = p;
    }
  }

  // ดับเบิลคลิกบนเส้นตรงช่วงใดก็ได้ เพื่อสร้างจุดเลี้ยว (Waypoint)
  const onEdgeDoubleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    const flowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
    
    setEdges((eds: Edge[]) =>
      eds.map((edge) => {
        if (edge.id !== id) return edge;
        const oldWps = (edge.data as any)?.waypoints || [];
        const newWaypoint: Waypoint = {
          id: `wp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          x: Math.round(flowPos.x / 5) * 5,
          y: Math.round(flowPos.y / 5) * 5,
        };
        return {
          ...edge,
          data: {
            ...(edge.data || {}),
            waypoints: [...oldWps, newWaypoint],
          },
        };
      })
    );
  };

  // จัดการการลากขยับจุดควบคุม Waypoint
  const onWaypointPointerDown = (event: React.PointerEvent<SVGCircleElement>, index: number) => {
    event.stopPropagation();
    event.preventDefault();
    
    const target = event.currentTarget;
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

            // ตรวจสอบการ Snap หาแนวระนาบตรงของจุดก่อนหน้า/ถัดไป (ป้องกันการเยื้องเขยื้อนเล็กน้อย)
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

  // ดับเบิลคลิกจุดควบคุมเพื่อลบ Waypoint
  const deleteWaypoint = (index: number) => {
    setEdges((eds: Edge[]) =>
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

  // 2. จัดการการลากส่วนของเส้นตรง (Segment Dragging) สไตล์ draw.io
  const onSegmentPointerDown = (event: React.PointerEvent<SVGPathElement>, segmentIndex: number) => {
    event.stopPropagation();
    event.preventDefault();

    const startFlowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
    
    // 2.1 ถ้ายังไม่มี Waypoints เลย ให้สร้าง 2 จุดทันทีใน Edge state เพื่อให้โครงสร้างและดัชนีพร้อมทำงาน ณ เสี้ยววินาทีเริ่มลาก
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
      
      // บันทึกลง state ทันทีในจังหวะ pointerdown
      setEdges((eds: Edge[]) =>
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

    // ล็อกแนวการลาก (แนวนอน หรือ แนวตั้ง) ตั้งแต่จุดเริ่มจิ้มคลิก เพื่อไม่ให้เส้นพลิกทิศทางสะเปะสะปะระหว่างลาก
    const p1 = points[segmentIndex];
    const p2 = points[segmentIndex + 1];
    const isHorizontal = p1 && p2 ? Math.abs(p1.y - p2.y) < 15 : false;
    const isVertical = p1 && p2 ? Math.abs(p1.x - p2.x) < 15 : false;
    const dragDirection = isHorizontal ? 'horizontal' : isVertical ? 'vertical' : 'both';

    const handlePointerMove = (e: PointerEvent) => {
      const currentFlowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      
      // ระยะขยับสัมพันธ์กับจุดเริ่มต้น และ snap ละเอียดทีละ 5px
      const dx = Math.round((currentFlowPos.x - startFlowPos.x) / 5) * 5;
      const dy = Math.round((currentFlowPos.y - startFlowPos.y) / 5) * 5;

      // ป้องกันการลากเพี้ยนเมื่อไม่ได้ลากจริง (ขจัดปัญหาแค่วางนิ้วจิ้มแล้วดีด)
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;

      setEdges((eds: Edge[]) =>
        eds.map((edge) => {
          if (edge.id !== id) return edge;
          
          const currentWps = [...((edge.data as any)?.waypoints || initialWaypoints)];
          
          // ปรับค่าของ Waypoints ที่เกี่ยวพันรอบข้างของ segment ท่อนที่เลือก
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

          // ดักจับการจัดแนว Snap ระนาบเดียวกัน (Orthogonal Alignment Snapping)
          // หากจุดหักมุมใดๆ มีค่า X หรือ Y ใกล้เคียงกับจุดข้างเคียงต่ำกว่า 8px ให้ดึงมาตรงกันเป๊ะ!
          const snapThreshold = 8;
          const alignedWps = newWps.map((wp: Waypoint, idx: number) => {
            const prevPoint = idx === 0 ? { x: sourceX, y: sourceY } : newWps[idx - 1];
            const nextPoint = idx === newWps.length - 1 ? { x: targetX, y: targetY } : newWps[idx + 1];
            
            let alignedX = wp.x;
            let alignedY = wp.y;
            
            // เทียบจุดก่อนหน้า
            if (Math.abs(alignedX - prevPoint.x) < snapThreshold) alignedX = prevPoint.x;
            if (Math.abs(alignedY - prevPoint.y) < snapThreshold) alignedY = prevPoint.y;
            
            // เทียบจุดถัดไป
            if (Math.abs(alignedX - nextPoint.x) < snapThreshold) alignedX = nextPoint.x;
            if (Math.abs(alignedY - nextPoint.y) < snapThreshold) alignedY = nextPoint.y;
            
            return { ...wp, x: alignedX, y: alignedY };
          });

          return {
            ...edge,
            data: {
              ...(edge.data || {}),
              waypoints: alignedWps,
            },
          };
        })
      );
    };

    const handlePointerMoveRef = handlePointerMove;

    const handlePointerUp = () => {
      document.removeEventListener('pointermove', handlePointerMoveRef);
      document.removeEventListener('pointerup', handlePointerUp);
    };

    document.addEventListener('pointermove', handlePointerMoveRef);
    document.addEventListener('pointerup', handlePointerUp);
  };

  // 3. เพิ่มจุดเลี้ยวผ่านปุ่มด้ามจับกึ่งกลางท่อนเส้น (Midpoint handles)
  const handleMidpointPointerDown = (
    event: React.PointerEvent<SVGCircleElement>,
    segmentIndex: number,
    midX: number,
    midY: number
  ) => {
    event.stopPropagation();
    event.preventDefault();

    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);

    const newWpId = `wp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const insertIndex = segmentIndex;

    setEdges((eds: Edge[]) =>
      eds.map((edge) => {
        if (edge.id !== id) return edge;
        const oldWps = (edge.data as any)?.waypoints || [];
        const newWps = [...oldWps];
        
        const newWp: Waypoint = {
          id: newWpId,
          x: Math.round(midX / 5) * 5,
          y: Math.round(midY / 5) * 5,
        };
        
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
      setEdges((eds: Edge[]) =>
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

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerStart={markerStartUrl}
        markerEnd={markerEndUrl}
        style={{
          strokeDasharray: lineStyle === 'dashed' ? '6,4' : undefined,
          cursor: 'pointer',
          strokeWidth: strokeWidth, // ปรับความหนาตามสถานะแผงด้านขวา
        }}
        interactionWidth={8} // ลดขนาด Hit Area ลงจาก 15 เพื่อการปรับแต่งที่ละเอียดขึ้น
        onDoubleClick={onEdgeDoubleClick}
      />
      
      {/* 4. เส้นล่องหนหนา (Invisible Interaction Paths) */}
      {points.map((p, i) => {
        if (i === points.length - 1) return null;
        const p1 = points[i];
        const p2 = points[i + 1];
        
        const midX = p1.x + (p2.x - p1.x) / 2;
        const midY = p1.y + (p2.y - p1.y) / 2;
        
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
          <g key={`seg-${i}`} className="react-flow__edge-interaction">
            <path
              d={segmentPath}
              fill="none"
              stroke="transparent"
              strokeWidth={8} // ลดขนาด Hit Area ของการลากท่อนเส้นลงจาก 14 เพื่อความละเอียดสูงขึ้น
              style={{ cursor: cursorStyle, pointerEvents: 'stroke' }}
              onPointerDown={(e) => onSegmentPointerDown(e, i)}
              onDoubleClick={onEdgeDoubleClick}
            />
            
            {/* ด้ามจับกึ่งกลางท่อนเส้น (Midpoint handle) ขยาย Hit Area เพิ่มเติม เพื่อความแม่นยำสไตล์ draw.io */}
            {selected && (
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
                  <svg width="24" height="24" style={{ cursor: 'crosshair' }}>
                    {/* จุดพรีวิวกลมสีครามเล็กๆ */}
                    <circle
                      cx="12"
                      cy="12"
                      r="4"
                      className="fill-zinc-800/80 stroke-indigo-400 stroke-2 hover:fill-indigo-500 hover:scale-125 transition-all duration-150 opacity-50 hover:opacity-100"
                      pointerEvents="none"
                    />
                    {/* วงกลมล่องหนขนาดใหญ่สำหรับขยาย Hit Area ในการจับลากโยงสร้างจุดเลี้ยว (ลากง่ายขึ้นมาก) */}
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      fill="transparent"
                      onPointerDown={(e) => handleMidpointPointerDown(e, i, midX, midY)}
                    />
                  </svg>
                </div>
              </EdgeLabelRenderer>
            )}
          </g>
        );
      })}
      
      {/* 5. จุดลากควบคุม Waypoints (เพิ่ม Hit Area ด้วยวงกลมครอบทับ) */}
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
              className="nodrag nopan"
            >
              <svg width="32" height="32" className="group">
                {/* จุดกลมสีม่วงพรีวิวที่มองเห็น */}
                <circle
                  cx="16"
                  cy="16"
                  r="6.5"
                  className="fill-indigo-500 stroke-zinc-950 stroke-2 hover:fill-violet-400 hover:r-8 transition-all duration-150"
                  pointerEvents="none"
                />

                {/* วงกลมล่องหนขนาดใหญ่ เพื่อให้คลิกลากจุดควบคุมได้แม่นยำ ไม่เพี้ยน หลุดมือยาก */}
                <circle
                  cx="16"
                  cy="16"
                  r="14"
                  fill="transparent"
                  style={{ cursor: 'move' }}
                  onPointerDown={(e) => onWaypointPointerDown(e, index)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    deleteWaypoint(index);
                  }}
                />
                
                {/* วงกลมไอคอนปุ่มลบ X จิ๋ว ด้านข้าง */}
                <circle
                  cx="25"
                  cy="7"
                  r="4.5"
                  className="fill-red-500 opacity-0 group-hover:opacity-100 cursor-pointer stroke-white stroke-[0.5]"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteWaypoint(index);
                  }}
                >
                  <title>Delete waypoint</title>
                </circle>
                <line
                  x1="23" y1="5" x2="27" y2="9"
                  className="stroke-white stroke-[1.2] opacity-0 group-hover:opacity-100 pointer-events-none"
                />
                <line
                  x1="27" y1="5" x2="23" y2="9"
                  className="stroke-white stroke-[1.2] opacity-0 group-hover:opacity-100 pointer-events-none"
                />
              </svg>
            </div>
          ))}
        </EdgeLabelRenderer>
      )}
    </>
  );
}
