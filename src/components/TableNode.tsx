import React, { useState, useEffect, useRef } from 'react';
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { TableData, ColumnData, DataType } from '../types/db';
import { Key, Link, Plus, Trash2, Copy, Check, Edit3 } from 'lucide-react';
import { generateTableSQL } from '../utils/sqlGenerator';
import { useToast } from './Toast';

const DATA_TYPES: DataType[] = [
  'INT',
  'BIGINT',
  'VARCHAR',
  'TEXT',
  'LONGTEXT',
  'DECIMAL',
  'FLOAT',
  'DOUBLE',
  'DATE',
  'DATETIME',
  'TIMESTAMP',
  'BOOLEAN',
  'BLOB',
  'ENUM',
];

export default function TableNode(props: NodeProps) {
  const id = props.id;
  const data = props.data as TableData;
  const selected = props.selected;

  const { setNodes, setEdges, getEdges } = useReactFlow();
  const [copied, setCopied] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tableNameInput, setTableNameInput] = useState(data.name || '');
  const [activeTypeDropdown, setActiveTypeDropdown] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    setTableNameInput(data.name || '');
  }, [data.name]);

  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  const handleSaveTableName = () => {
    setIsEditingName(false);
    const cleanedName = tableNameInput.trim().replace(/\s+/g, '_').toLowerCase();
    if (!cleanedName) {
      setTableNameInput(data.name || '');
      return;
    }
    
    setNodes((nodes) =>
      nodes.map((node) => {
        if (node.id !== id) return node;
        return {
          ...node,
          data: { ...node.data, name: cleanedName },
        };
      })
    );
  };

  const handleCopySQL = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allEdges = getEdges();
    const sql = generateTableSQL(data, allEdges);
    
    navigator.clipboard.writeText(sql).then(() => {
      setCopied(true);
      toast.success(`คัดลอก SQL ของตาราง "${data.name}" เรียบร้อยแล้ว`, 'คัดลอก SQL สำเร็จ');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDeleteNode = (e: React.MouseEvent) => {
    e.stopPropagation();
    const showConfirm = (data.showConfirm || (window as any).__showConfirm) as
      | ((title: string, message: string, onConfirm: () => void) => void)
      | undefined;
    const title = 'ลบตารางข้อมูล';
    const message = `คุณต้องการลบตาราง "${data.name}" และเส้นเชื่อมความสัมพันธ์ทั้งหมดของตารางนี้ใช่หรือไม่?`;
    
    const deleteAction = () => {
      setNodes((nodes) => nodes.filter((node) => node.id !== id));
      setEdges((edges) =>
        edges.filter((edge) => edge.source !== id && edge.target !== id)
      );
    };

    if (showConfirm) {
      showConfirm(title, message, deleteAction);
    } else {
      if (window.confirm(message)) {
        deleteAction();
      }
    }
  };

  const updateColumn = (colId: string, fields: Partial<ColumnData>) => {
    setNodes((nodes) =>
      nodes.map((node) => {
        if (node.id !== id) return node;
        const currentData = node.data as TableData;
        const newCols = currentData.columns.map((col: ColumnData) => {
          if (col.id !== colId) return col;
          
          const updated = { ...col, ...fields };
          if (fields.isPK) {
            updated.isNullable = false;
          }
          if (fields.type && !['INT', 'BIGINT', 'DECIMAL', 'FLOAT', 'DOUBLE'].includes(fields.type)) {
            updated.isAI = false;
          }
          return updated;
        });
        return {
          ...node,
          data: { ...currentData, columns: newCols },
        };
      })
    );
  };

  const handleDeleteColumn = (colId: string) => {
    setNodes((nodes) =>
      nodes.map((node) => {
        if (node.id !== id) return node;
        const currentData = node.data as TableData;
        const newCols = currentData.columns.filter((col: ColumnData) => col.id !== colId);
        return {
          ...node,
          data: { ...currentData, columns: newCols },
        };
      })
    );
    setEdges((edges) =>
      edges.filter(
        (edge) =>
          !(
            (edge.source === id && edge.data?.sourceColumnId === colId) ||
            (edge.target === id && edge.data?.targetColumnId === colId)
          )
      )
    );
  };

  const handleAddColumn = () => {
    const newCol: ColumnData = {
      id: `col_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: `column_${data.columns.length + 1}`,
      type: 'VARCHAR',
      length: '255',
      isPK: false,
      isFK: false,
      isAI: false,
      isNullable: true,
    };

    setNodes((nodes) =>
      nodes.map((node) => {
        if (node.id !== id) return node;
        const currentData = node.data as TableData;
        return {
          ...node,
          data: {
            ...currentData,
            columns: [...currentData.columns, newCol],
          },
        };
      })
    );
  };

  const checkIsFK = (colId: string) => {
    const allEdges = getEdges();
    return allEdges.some(
      (edge) => edge.target === id && edge.data?.targetColumnId === colId
    );
  };

  return (
    <div
      className={`glass-panel rounded-2xl border shadow-2xl transition-all duration-150 select-none ${
        selected
          ? 'border-indigo-500 ring-2 ring-indigo-500/25 glow-indigo'
          : 'border-zinc-800/90 hover:border-zinc-700/90'
      }`}
      style={{ width: '380px' }}
    >
      {/* ── Table Header (46px height) ────────────────────────── */}
      <div className="bg-gradient-to-r from-indigo-950/80 via-zinc-900 to-violet-950/80 px-4 h-[46px] rounded-t-2xl border-b border-zinc-800/80 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="p-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shrink-0">
            <Edit3
              className="w-3.5 h-3.5 cursor-pointer nodrag"
              onClick={() => setIsEditingName(true)}
            />
          </div>
          {isEditingName ? (
            <input
              ref={nameInputRef}
              type="text"
              value={tableNameInput}
              onChange={(e) => setTableNameInput(e.target.value)}
              onBlur={handleSaveTableName}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveTableName()}
              autoFocus
              className="bg-zinc-950 border border-indigo-500 rounded-lg px-2 py-1 text-xs w-full text-white font-mono font-bold focus:outline-none nodrag"
            />
          ) : (
            <span
              onDoubleClick={() => setIsEditingName(true)}
              className="font-bold text-sm text-zinc-100 truncate font-mono tracking-wide cursor-pointer hover:text-indigo-300 transition-colors"
              title="ดับเบิลคลิกเพื่อเปลี่ยนชื่อตาราง"
            >
              {data.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 nodrag">
          <button
            onClick={handleCopySQL}
            className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title="Copy CREATE TABLE SQL"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handleDeleteNode}
            className="p-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-400 hover:text-rose-400 hover:bg-rose-950/20 hover:border-rose-900/50 transition-all cursor-pointer"
            title="Delete table"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Columns List (40px per row) ────────────────────────── */}
      <div className="divide-y divide-zinc-900/80 bg-zinc-950/50">
        {data.columns.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-zinc-500 font-mono italic">
            ไม่มีคอลัมน์ กดปุ่ม "Add Column" ด้านล่างเพื่อเพิ่ม
          </div>
        ) : (
          data.columns.map((col) => {
            const isLinkedFK = checkIsFK(col.id);

            return (
              <div
                key={col.id}
                className="group/row relative px-3 h-[40px] flex items-center justify-between gap-1 transition-colors w-full hover:bg-zinc-900/40"
              >
                {/* Left Connection Handle */}
                <Handle
                  type="source"
                  position={Position.Left}
                  id={`${col.id}-left`}
                  className="!w-2.5 !h-2.5 !rounded-full !border-2 !border-indigo-400 !bg-zinc-950 hover:!bg-indigo-500 hover:!scale-125 !transition-all !cursor-crosshair !-left-[5px] z-20"
                  title="ลากเชื่อมความสัมพันธ์"
                />

                {/* Status Indicator (PK / FK) */}
                <div className="w-4 flex justify-center shrink-0">
                  {col.isPK && (
                    <Key className="w-3.5 h-3.5 text-amber-400 drop-shadow-[0_0_4px_rgba(251,191,36,0.4)]" />
                  )}
                  {!col.isPK && (col.isFK || isLinkedFK) && (
                    <Link className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                </div>

                {/* Column Controls */}
                <div
                  className="flex-1 flex items-center gap-1 nodrag justify-between"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {/* Column Name Input */}
                  <input
                    type="text"
                    value={col.name}
                    onChange={(e) => updateColumn(col.id, { name: e.target.value })}
                    onBlur={(e) => {
                      const clean = e.target.value.trim().replace(/\s+/g, '_').toLowerCase();
                      updateColumn(col.id, { name: clean || 'col' });
                    }}
                    className="bg-zinc-900/80 border border-zinc-800 rounded-lg px-1.5 h-[24px] text-xs text-zinc-100 font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-[92px] shrink-0"
                    placeholder="column_name"
                  />

                  {/* Custom Data Type Dropdown */}
                  <div className="relative w-[78px] shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTypeDropdown(activeTypeDropdown === col.id ? null : col.id);
                      }}
                      className="w-full bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-indigo-500/80 rounded-lg px-1.5 h-[24px] text-[10px] text-zinc-200 font-mono flex items-center justify-between transition-all cursor-pointer select-none"
                    >
                      <span className="truncate">{col.type}</span>
                      <span className="text-zinc-500 text-[8px]">▼</span>
                    </button>

                    {activeTypeDropdown === col.id && (
                      <>
                        <div
                          className="fixed inset-0 z-40 cursor-default"
                          onClick={() => setActiveTypeDropdown(null)}
                        />
                        <div
                          className="absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-zinc-950/95 border border-zinc-800/95 rounded-lg shadow-xl z-50 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-xl animate-in fade-in duration-100"
                        >
                          {DATA_TYPES.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                updateColumn(col.id, { type: t });
                                setActiveTypeDropdown(null);
                              }}
                              className={`w-full text-left px-2 py-1.5 hover:bg-indigo-600/30 hover:text-white transition-colors cursor-pointer ${
                                col.type === t ? 'text-indigo-400 font-bold bg-indigo-950/20' : ''
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Type Length / Precision */}
                  <div className="w-[32px] h-[24px] shrink-0 flex items-center justify-center">
                    {['VARCHAR', 'DECIMAL', 'ENUM', 'FLOAT', 'DOUBLE'].includes(col.type) ? (
                      <input
                        type="text"
                        value={col.length}
                        onChange={(e) => updateColumn(col.id, { length: e.target.value })}
                        placeholder="len"
                        className="bg-zinc-900/80 border border-zinc-800 rounded-lg text-xs text-zinc-200 font-mono focus:outline-none focus:border-indigo-500 w-full h-full text-center py-0"
                      />
                    ) : (
                      <span className="text-xs text-zinc-600 font-mono block text-center select-none">-</span>
                    )}
                  </div>

                  {/* PK Toggle */}
                  <button
                    type="button"
                    onClick={() => updateColumn(col.id, { isPK: !col.isPK })}
                    className={`w-[22px] h-[22px] flex items-center justify-center rounded-lg text-[9px] font-bold border transition-all shrink-0 cursor-pointer ${
                      col.isPK
                        ? 'badge-pk font-black ring-1 ring-amber-500/40'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                    }`}
                    title="Primary Key"
                  >
                    PK
                  </button>

                  {/* FK Toggle */}
                  <button
                    type="button"
                    onClick={() => updateColumn(col.id, { isFK: !col.isFK })}
                    className={`w-[22px] h-[22px] flex items-center justify-center rounded-lg text-[9px] font-bold border transition-all shrink-0 cursor-pointer ${
                      col.isFK || isLinkedFK
                        ? 'badge-fk font-black ring-1 ring-cyan-500/40'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                    }`}
                    title="Foreign Key"
                  >
                    FK
                  </button>

                  {/* AI (Auto Increment) Toggle */}
                  <div className="w-[22px] flex justify-center shrink-0">
                    {['INT', 'BIGINT'].includes(col.type) ? (
                      <button
                        type="button"
                        onClick={() => updateColumn(col.id, { isAI: !col.isAI })}
                        className={`w-full h-[22px] flex items-center justify-center rounded-lg text-[9px] font-bold border transition-all cursor-pointer ${
                          col.isAI
                            ? 'badge-ai font-black ring-1 ring-emerald-500/40'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                        }`}
                        title="Auto Increment"
                      >
                        AI
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-700 font-mono block text-center select-none">-</span>
                    )}
                  </div>

                  {/* Nullable Toggle (NN / N) */}
                  <button
                    type="button"
                    onClick={() => updateColumn(col.id, { isNullable: !col.isNullable })}
                    disabled={col.isPK}
                    className={`w-[22px] h-[22px] flex items-center justify-center rounded-lg text-[9px] font-bold border transition-all shrink-0 cursor-pointer ${
                      col.isNullable
                        ? 'badge-null'
                        : 'badge-nn font-black ring-1 ring-rose-500/40'
                    }`}
                    title={col.isNullable ? 'Allow NULL' : 'Not NULL'}
                  >
                    {col.isNullable ? 'N' : 'NN'}
                  </button>

                  {/* Delete Column Button */}
                  <button
                    type="button"
                    onClick={() => handleDeleteColumn(col.id)}
                    className="w-[22px] h-[22px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all shrink-0 cursor-pointer"
                    title="Delete column"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Right Connection Handle */}
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`${col.id}-right`}
                  className="!w-2.5 !h-2.5 !rounded-full !border-2 !border-indigo-400 !bg-zinc-950 hover:!bg-indigo-500 hover:!scale-125 !transition-all !cursor-crosshair !-right-[5px] z-20"
                  title="ลากเชื่อมความสัมพันธ์"
                />
              </div>
            );
          })
        )}
      </div>

      {/* ── Table Footer (Add Column Button) ───────────────────── */}
      <div
        className="bg-zinc-900/60 px-4 py-2 border-t border-zinc-900 flex justify-center nodrag rounded-b-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleAddColumn}
          className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-all py-1 px-4 rounded-xl hover:bg-indigo-950/40 border border-transparent hover:border-indigo-500/30 cursor-pointer active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Column</span>
        </button>
      </div>
    </div>
  );
}
