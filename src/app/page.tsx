'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useNodesState, useEdgesState, Edge, Node } from '@xyflow/react';
import { EdgeRelationData } from '../types/db';

import Sidebar from '../components/Sidebar';
import ControlPanel from '../components/ControlPanel';
import RelationPanel from '../components/RelationPanel';
import CustomDiagramCanvas from '../components/CustomDiagramCanvas';
import SQLModal from '../components/SQLModal';
import ConfirmModal from '../components/ConfirmModal';
import { ToastProvider, useToast } from '../components/Toast';

function DashboardContent() {
  const [projectName, setProjectName] = useState('my_database');
  const [nodes, setNodes] = useNodesState<Node>([]);
  const [edges, setEdges] = useEdgesState<Edge>([]);
  const [selectedEdge, setSelectedEdge] = useState<Edge<EdgeRelationData> | null>(null);
  const [isSQLModalOpen, setIsSQLModalOpen] = useState(false);
  const toast = useToast();

  // State for Custom Confirm Modal
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const showConfirm = useCallback(
    (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => {
      setConfirmModal({
        isOpen: true,
        title,
        message,
        onConfirm: () => {
          onConfirm();
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        },
        onCancel: () => {
          if (onCancel) onCancel();
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        },
      });
    },
    []
  );

  // Sync selected edge state
  useEffect(() => {
    if (selectedEdge) {
      const current = edges.find((e) => e.id === selectedEdge.id);
      if (current) {
        setSelectedEdge(current as Edge<EdgeRelationData>);
      } else {
        setSelectedEdge(null);
      }
    }
  }, [edges, selectedEdge?.id]);

  // Save Project as JSON
  const handleSaveJSON = useCallback(() => {
    const projectData = {
      projectName,
      nodes,
      edges,
      version: '1.0.0',
    };

    const dbName = projectName.trim().replace(/\s+/g, '_').toLowerCase() || 'my_database';
    const jsonString = JSON.stringify(projectData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${dbName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`ดาวน์โหลดไฟล์ "${dbName}.json" สำเร็จ`, 'บันทึกโปรเจกต์');
  }, [projectName, nodes, edges, toast]);

  // Load JSON Project
  const handleLoadJSON = useCallback(
    (loadedNodes: any[], loadedEdges: any[], loadedName: string) => {
      setNodes(loadedNodes);
      setEdges(loadedEdges);
      setProjectName(loadedName);
      setSelectedEdge(null);

      toast.success(`นำเข้าโครงสร้างโปรเจกต์ "${loadedName}" เรียบร้อย`, 'โหลดไฟล์สำเร็จ');
    },
    [setNodes, setEdges, toast]
  );

  // Clear Canvas
  const handleClearCanvas = useCallback(() => {
    showConfirm(
      'ล้างกระดานออกแบบ',
      'คุณต้องการลบข้อมูลตารางข้อมูลและเส้นเชื่อมความสัมพันธ์ทั้งหมดบนบอร์ดออกแบบใช่หรือไม่? ข้อมูลที่ออกแบบค้างไว้จะสูญหายทั้งหมด',
      () => {
        setNodes([]);
        setEdges([]);
        setSelectedEdge(null);
        toast.info('ล้างข้อมูลตารางและเส้นเชื่อมความสัมพันธ์ทั้งหมดแล้ว', 'ล้างกระดานสำเร็จ');
      }
    );
  }, [setNodes, setEdges, showConfirm, toast]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans">
      {/* 1. Header Control Panel */}
      <ControlPanel
        projectName={projectName}
        setProjectName={setProjectName}
        onOpenSQLModal={() => setIsSQLModalOpen(true)}
        onSaveJSON={handleSaveJSON}
        onLoadJSON={handleLoadJSON}
        onClearCanvas={handleClearCanvas}
      />

      {/* 2. Workspace Content */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar */}
        <Sidebar
          nodes={nodes}
          setNodes={setNodes}
          setEdges={setEdges}
          showConfirm={showConfirm}
        />

        {/* Center Diagram Canvas */}
        <CustomDiagramCanvas
          nodes={nodes}
          edges={edges}
          setNodes={setNodes}
          setEdges={setEdges}
          setSelectedEdge={setSelectedEdge}
          selectedEdge={selectedEdge}
          showConfirm={showConfirm}
        />

        {/* Right Relation Panel */}
        {selectedEdge && (
          <RelationPanel
            selectedEdge={selectedEdge}
            nodes={nodes}
            setEdges={setEdges}
          />
        )}
      </div>

      {/* 3. SQL Generator Modal */}
      <SQLModal
        isOpen={isSQLModalOpen}
        onClose={() => setIsSQLModalOpen(false)}
        projectName={projectName}
        nodes={nodes}
        edges={edges}
      />

      {/* 4. Custom Confirm Dialog */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={confirmModal.onCancel || (() => setConfirmModal((prev) => ({ ...prev, isOpen: false })))}
      />
    </div>
  );
}

export default function Page() {
  return (
    <ToastProvider>
      <DashboardContent />
    </ToastProvider>
  );
}
