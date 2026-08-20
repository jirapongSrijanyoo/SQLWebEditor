import React, { useState } from 'react';
import { Node, Edge } from '@xyflow/react';
import { Plus, Search, Table, Trash2, HelpCircle } from 'lucide-react';
import { TableData } from '../types/db';
import { useToast } from './Toast';

interface SidebarProps {
  nodes: Node[];
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
}

export default function Sidebar({
  nodes,
  setNodes,
  setEdges,
  showConfirm,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const toast = useToast();

  const tableNodes = nodes.filter(
    (node) =>
      node.type === 'databaseTable' &&
      ((node.data as any).name as string).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddNewTable = () => {
    const tableCount = nodes.filter((n) => n.type === 'databaseTable').length;
    const newTableId = `tbl_${Date.now()}`;
    const newTableName = `table_${tableCount + 1}`;

    const newTableNode: Node = {
      id: newTableId,
      type: 'databaseTable',
      position: {
        x: 120 + Math.random() * 100,
        y: 80 + Math.random() * 100,
      },
      selected: true,
      data: {
        id: newTableId,
        name: newTableName,
        columns: [
          {
            id: `col_${Date.now()}_id`,
            name: 'id',
            type: 'INT' as const,
            length: '',
            isPK: true,
            isFK: false,
            isAI: true,
            isNullable: false,
          },
        ],
      },
    };

    setNodes((prevNodes) => [...prevNodes.map((n) => ({ ...n, selected: false })), newTableNode]);
    toast.success(`สร้างตาราง "${newTableName}" ใหม่เรียบร้อยแล้ว`, 'สร้างตารางสำเร็จ');
  };

  const focusOnTable = (tableId: string) => {
    setNodes((prevNodes) =>
      prevNodes.map((node) => ({
        ...node,
        selected: node.id === tableId,
      }))
    );
  };

  const handleDeleteTable = (e: React.MouseEvent, tableId: string, name: string) => {
    e.stopPropagation();
    showConfirm(
      'ลบตารางข้อมูล',
      `คุณต้องการลบตาราง "${name}" และเส้นเชื่อมความสัมพันธ์ทั้งหมดใช่หรือไม่?`,
      () => {
        setNodes((prevNodes) => prevNodes.filter((n) => n.id !== tableId));
        setEdges((prevEdges) => prevEdges.filter((edge) => edge.source !== tableId && edge.target !== tableId));
        toast.info(`ลบตาราง "${name}" เรียบร้อยแล้ว`, 'ลบตาราง');
      }
    );
  };

  return (
    <aside className="w-80 border-r border-zinc-800/90 bg-zinc-950/80 backdrop-blur-xl flex flex-col h-full shrink-0 z-20 shadow-lg">
      {/* Header & Add Table Button */}
      <div className="p-4 border-b border-zinc-900 flex flex-col gap-3">
        <button
          onClick={handleAddNewTable}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-indigo-600/15 hover:shadow-indigo-600/25 active:scale-[0.98] transition-all text-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Table</span>
        </button>

        {/* Search Field */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search tables..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-zinc-900/90 border border-zinc-800 rounded-xl text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
          />
        </div>
      </div>

      {/* Tables List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1 font-mono">
          <span>Tables ({tableNodes.length})</span>
          <Table className="w-3.5 h-3.5 text-zinc-500" />
        </div>

        {tableNodes.length === 0 ? (
          <div className="text-center py-10 text-xs text-zinc-500 font-mono italic">
            {searchQuery ? 'No matching tables found' : 'No tables added yet'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {tableNodes.map((node) => {
              const table = node.data as TableData;
              const isSelected = node.selected;
              return (
                <div
                  key={node.id}
                  onClick={() => focusOnTable(node.id)}
                  className={`group w-full flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none font-mono ${
                    isSelected
                      ? 'bg-indigo-950/30 border-indigo-500 text-indigo-300 font-semibold shadow-sm'
                      : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Table className={`w-4 h-4 shrink-0 ${isSelected ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    <span className="text-xs truncate">{table.name}</span>
                    <span className="text-[10px] text-zinc-600 font-semibold">
                      ({table.columns?.length || 0})
                    </span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteTable(e, node.id, table.name)}
                    className="p-1 rounded-lg text-zinc-600 hover:text-rose-400 hover:bg-rose-950/30 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                    title="Delete table"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Guide Footer */}
      <div className="p-4 border-t border-zinc-900 bg-zinc-950/40 text-[11px] text-zinc-500 font-mono leading-relaxed space-y-1.5">
        <div className="flex items-center gap-1.5 text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
          <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
          <span>Diagram Tips</span>
        </div>
        <p>• คลิกจุดกลมข้างคอลัมน์แล้วลากเพื่อเชื่อมโยงเส้น</p>
        <p>• ดับเบิลคลิกบนเส้นเพื่อเพิ่มจุดหักมุม (Waypoint)</p>
        <p>• ดับเบิลคลิกจุดกลมบนเส้นเพื่อลบจุดหักมุม</p>
      </div>
    </aside>
  );
}
