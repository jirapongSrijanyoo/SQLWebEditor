import React, { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  addEdge,
  reconnectEdge,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
  ConnectionMode,
  ConnectionLineType,
  OnNodesChange,
  OnEdgesChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { EdgeRelationData } from '../types/db';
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
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  setSelectedEdge: (edge: Edge<EdgeRelationData> | null) => void;
  showConfirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => void;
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
  // ── Create New Connection ─────────────────────────────────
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
        selected: true,
        data: {
          waypoints: [],
          sourceMarker: 'none',
          targetMarker: 'arrow',
          lineStyle: 'solid',
          routing: 'smoothstep',
          sourceColumnId: sourceColId,
          targetColumnId: targetColId,
          strokeColor: '#818cf8',
          strokeWidth: 2.5,
        },
      };

      setEdges((eds: Edge[]) => addEdge(newEdge, eds));
      setSelectedEdge(newEdge as Edge<EdgeRelationData>);
    },
    [setEdges, setSelectedEdge]
  );

  // ── Reconnect Edge Endpoint to Different Column ────────────
  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      if (!newConnection.source || !newConnection.target) return;

      const sourceColId = newConnection.sourceHandle?.replace('-right', '').replace('-left', '') || '';
      const targetColId = newConnection.targetHandle?.replace('-left', '').replace('-right', '') || '';

      setEdges((eds) =>
        reconnectEdge(oldEdge, newConnection, eds).map((e) => {
          if (e.id !== oldEdge.id) return e;
          return {
            ...e,
            data: {
              ...(e.data || {}),
              sourceColumnId: sourceColId,
              targetColumnId: targetColId,
            },
          };
        })
      );
    },
    [setEdges]
  );

  // ── Edge Selection ─────────────────────────────────────────
  const onEdgeClick = useCallback(
    (_event: React.MouseEvent, edge: Edge) => {
      setSelectedEdge(edge as Edge<EdgeRelationData>);
    },
    [setSelectedEdge]
  );

  // ── Pane Click (Deselect) ──────────────────────────────────
  const onPaneClick = useCallback(() => {
    setSelectedEdge(null);
  }, [setSelectedEdge]);

  // ── Deletion Interception with Custom Modal ────────────────
  const onBeforeDelete = useCallback(
    async ({ nodes: nodesToDelete, edges: edgesToDelete }: { nodes: Node[]; edges: Edge[] }) => {
      const hasNodes = nodesToDelete.length > 0;
      const hasEdges = edgesToDelete.length > 0;

      if (!hasNodes && !hasEdges) return false;

      const title = hasNodes ? 'ยืนยันการลบตาราง' : 'ยืนยันการลบเส้นความสัมพันธ์';
      const message = hasNodes
        ? `คุณต้องการลบตารางที่เลือกจำนวน ${nodesToDelete.length} ตาราง และเส้นเชื่อมทั้งหมดที่เกี่ยวข้องใช่หรือไม่?`
        : `คุณต้องการลบเส้นเชื่อมความสัมพันธ์ที่เลือกจำนวน ${edgesToDelete.length} เส้นใช่หรือไม่?`;

      return new Promise<boolean>((resolve) => {
        showConfirm(
          title,
          message,
          () => resolve(true),
          () => resolve(false)
        );
      });
    },
    [showConfirm]
  );

  // Pass showConfirm to TableNodes
  const memoizedNodes = useMemo(() => {
    return nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        showConfirm,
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
        onReconnect={onReconnect}
        reconnectRadius={25}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        nodeTypes={useMemoNodeTypes}
        edgeTypes={useMemoEdgeTypes}
        proOptions={{ hideAttribution: true }}
        connectionMode={ConnectionMode.Loose}
        connectionLineType={ConnectionLineType.SmoothStep}
        connectionLineStyle={{ stroke: '#818cf8', strokeWidth: 2.5, strokeDasharray: '6,4' }}
        deleteKeyCode={['Delete', 'Backspace']}
        selectionKeyCode={['Shift']}
        multiSelectionKeyCode={['Meta', 'Control']}
        onBeforeDelete={onBeforeDelete}
        fitView
        snapToGrid
        snapGrid={[10, 10]}
        minZoom={0.2}
        maxZoom={2.5}
        className="react-flow-custom"
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#27272a" />
        <Controls
          showInteractive={false}
          className="!bg-zinc-950/80 !border-zinc-800/80 !rounded-xl !shadow-2xl !backdrop-blur-md [&>button]:!bg-zinc-900/90 [&>button]:!border-zinc-800 [&>button]:!text-zinc-300 [&>button:hover]:!bg-zinc-800"
        />
        <MiniMap
          nodeColor="#1f1f23"
          maskColor="rgba(9, 9, 11, 0.75)"
          style={{ height: 110, width: 150 }}
          className="!bg-zinc-950/90 !border-zinc-800/80 !rounded-xl !overflow-hidden !shadow-2xl"
        />
        <Panel
          position="bottom-center"
          className="bg-zinc-950/80 border border-zinc-800/80 backdrop-blur-md px-3.5 py-1.5 rounded-full text-[10px] text-zinc-400 font-mono pointer-events-none select-none shadow-xl flex items-center gap-2"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
          <span>ลากจุดต่อเพื่อเชื่อมโยง • ดับเบิลคลิก/ลากจุดบนเส้นเพื่อดัดมุม • Delete เพื่อลบ</span>
        </Panel>
      </ReactFlow>
    </div>
  );
}
