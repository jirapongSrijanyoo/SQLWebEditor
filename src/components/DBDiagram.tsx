import React, { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  addEdge,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
  ConnectionMode,
  ConnectionLineType, // นำเข้าประเภทเส้นเชื่อมต่อชั่วคราว
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { TableData, EdgeRelationData } from '../types/db';
import TableNode from './TableNode';
import CustomEdge from './CustomEdge';
import ArrowDefs from './ArrowDefs';

const nodeTypes = {
  databaseTable: TableNode,
};

const edgeTypes = {
  relationEdge: CustomEdge,
};

interface DBDiagramProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: any;
  onEdgesChange: any;
  setNodes: any;
  setEdges: any;
  setSelectedEdge: (edge: Edge<EdgeRelationData> | null) => void;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
}

export default function DBDiagram({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  setNodes,
  setEdges,
  setSelectedEdge,
  showConfirm,
}: DBDiagramProps) {

  // เมื่อลากเชื่อมเส้นความสัมพันธ์ใหม่
  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      
      const sourceColId = connection.sourceHandle?.replace('-right', '').replace('-left', '') || '';
      const targetColId = connection.targetHandle?.replace('-left', '').replace('-right', '') || '';

      const newEdge: Edge = {
        id: `edge_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle || null,
        targetHandle: connection.targetHandle || null,
        type: 'relationEdge',
        selected: false,
        data: {
          waypoints: [],
          sourceMarker: 'none', 
          targetMarker: 'arrow', 
          lineStyle: 'solid',
          routing: 'smoothstep',
          sourceColumnId: sourceColId,
          targetColumnId: targetColId,
        },
      };

      setEdges((eds: Edge[]) => addEdge(newEdge, eds));
    },
    [setEdges]
  );

  // เมื่อคลิกเลือกเส้นความสัมพันธ์บนบอร์ด
  const onEdgeClick = useCallback(
    (_event: React.MouseEvent, edge: Edge) => {
      setSelectedEdge(edge as Edge<EdgeRelationData>);
    },
    [setSelectedEdge]
  );

  // เมื่อคลิกพื้นที่ว่างบน Canvas
  const onPaneClick = useCallback(() => {
    setSelectedEdge(null);
  }, [setSelectedEdge]);

  // ดักจับการลบผ่านปุ่มคีย์บอร์ด (Delete / Backspace)
  // เพื่อเปิดใช้งาน Custom Confirm Modal ก่อนลบจริง
  const onBeforeDelete = useCallback(
    async ({ nodes: nodesToDelete, edges: edgesToDelete }: { nodes: Node[]; edges: Edge[] }) => {
      const hasNodes = nodesToDelete.length > 0;
      const hasEdges = edgesToDelete.length > 0;
      
      if (!hasNodes && !hasEdges) return false;

      const title = hasNodes ? 'ยืนยันการลบตาราง' : 'ยืนยันการลบเส้นความสัมพันธ์';
      const message = hasNodes
        ? `คุณต้องการลบตารางข้อมูลที่เลือกจำนวน ${nodesToDelete.length} ตาราง และเส้นเชื่อมทั้งหมดที่เกี่ยวข้องใช่หรือไม่?`
        : `คุณต้องการลบเส้นเชื่อมความสัมพันธ์ที่เลือกจำนวน ${edgesToDelete.length} เส้นใช่หรือไม่?`;

      return new Promise<boolean>((resolve) => {
        showConfirm(title, message, () => {
          resolve(true);
        });
        
        // กรณีคลิกยกเลิกใน modal จะมี handle cancel ใน ConfirmModal ของ page.tsx ซึ่งต้องเคลียร์ Promise
        // เพื่อให้บอร์ดทำงานสมบูรณ์ เราจะเซ็ต callbacks ทั้งสองฝั่ง
      });
    },
    [showConfirm]
  );

  // หุ้มข้อมูล nodeTypes/edgeTypes ด้วย Node data เสริม (ส่ง showConfirm ไปให้ TableNode)
  const memoizedNodes = useMemo(() => {
    return nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        showConfirm, // ส่งต่อไปให้ TableNode เพื่อให้เรียกใช้ Modal แทน confirm() ของเบราว์เซอร์
      },
    }));
  }, [nodes, showConfirm]);

  const useMemoNodeTypes = useMemo(() => nodeTypes, []);
  const useMemoEdgeTypes = useMemo(() => edgeTypes, []);

  return (
    <div className="flex-1 h-full relative bg-zinc-950">
      <ArrowDefs />

      <ReactFlow
        nodes={memoizedNodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodeTypes={useMemoNodeTypes}
        edgeTypes={useMemoEdgeTypes}
        proOptions={{ hideAttribution: true }}
        connectionMode={ConnectionMode.Loose} // ปลดล็อกให้เชื่อมโยงได้จากทุก Handles ซ้าย/ขวา อย่างอิสระ
        connectionLineType={ConnectionLineType.SmoothStep} // ปรับชนิดเส้นจูงชั่วคราวตอนลากให้เป็น SmoothStep หักฉากพรีเมียม
        onlyRenderVisibleElements={false} // บังคับเรนเดอร์ตารางทั้งหมดตลอดเวลาเพื่อแก้ไขปัญหาโหนดกะพริบ/วูบหายเมื่อทำการลากเส้น
        deleteKeyCode={['Delete', 'Backspace']} // รองรับการลบ Edge/Node ผ่านปุ่ม Delete บนคีย์บอร์ด
        onBeforeDelete={onBeforeDelete} // ดักจับยืนยันการลบด้วย Custom Confirm Modal
        fitView
        snapToGrid
        snapGrid={[10, 10]}
        minZoom={0.2}
        maxZoom={2}
        className="react-flow-custom"
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#27272a" />
        <Controls showInteractive={false} />
        <MiniMap 
          nodeColor="#1f1f23"
          maskColor="rgba(9, 9, 11, 0.7)"
          style={{ height: 110, width: 150 }}
          className="border-zinc-800"
        />
        <Panel position="bottom-center" className="bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-md px-3 py-1.5 rounded-lg text-[9px] text-zinc-500 font-mono pointer-events-none select-none">
          Click edge & press Delete/Backspace to delete • Drag middle circles to bend line
        </Panel>
      </ReactFlow>
    </div>
  );
}

