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
  const nameInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  // อัปเดต state ท้องถิ่นเมื่อ props เปลี่ยน
  useEffect(() => {
    setTableNameInput(data.name || '');
  }, [data.name]);

  // โฟกัสอินพุตเมื่อคลิกแก้ไขชื่อตาราง
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  // จัดเก็บชื่อตารางใหม่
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

  // คัดลอก SQL DDL ของตารางนี้เดี่ยวๆ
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

  // ลบตารางนี้ออกด้วย Custom Confirm Modal
  const handleDeleteNode = (e: React.MouseEvent) => {
    e.stopPropagation();
    const showConfirm = data.showConfirm as ((title: string, message: string, onConfirm: () => void) => void) | undefined;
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

  // อัปเดตฟิลด์ข้อมูลในคอลัมน์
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

  // ลบคอลัมน์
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

  // เพิ่มคอลัมน์ใหม่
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

  // ตรวจสอบว่าคอลัมน์นี้เป็น FK หรือไม่ (โดยอิงจากความสัมพันธ์ที่มีการวาดจริง)
  const checkIsFK = (colId: string) => {
    const allEdges = getEdges();
    return allEdges.some(
      (edge) => edge.target === id && edge.data?.targetColumnId === colId
    );
  };

  return (
    <div
      className={`glass-panel rounded-xl overflow-hidden w-[340px] border-2 transition-all duration-200 shadow-2xl ${
        selected
          ? 'border-indigo-500 ring-2 ring-indigo-500/20 glow-indigo scale-[1.01]'
          : 'border-zinc-800'
      }`}
    >
      {/* ส่วนหัวของตาราง (Header) - ลบ nodrag ออกเพื่อให้คลิกลากขยับตารางจากส่วนหัวได้สะดวก */}
      <div className="bg-gradient-to-r from-indigo-900/60 to-violet-950/60 px-3.5 py-2.5 border-b border-zinc-800 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <Edit3 className="w-3.5 h-3.5 text-indigo-400 shrink-0 cursor-pointer nodrag" onClick={() => setIsEditingName(true)} />
          {isEditingName ? (
            <input
              ref={nameInputRef}
              type="text"
              value={tableNameInput}
              onChange={(e) => setTableNameInput(e.target.value)}
              onBlur={handleSaveTableName}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveTableName()}
              className="bg-zinc-950/90 border border-indigo-500 rounded px-1.5 py-0.5 text-xs w-full text-white font-mono focus:outline-none nodrag"
            />
          ) : (
            <span
              onDoubleClick={() => setIsEditingName(true)}
              className="font-bold text-xs text-zinc-100 truncate font-mono tracking-wide cursor-pointer hover:text-white"
              title="Double click to edit table name"
            >
              {data.name}
            </span>
          )}
        </div>

        {/* ปุ่มคำสั่งหัวตาราง */}
        <div className="flex items-center gap-1 shrink-0 nodrag">
          <button
            onClick={handleCopySQL}
            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
            title="Copy SQL CREATE TABLE script"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          </button>
          <button
            onClick={handleDeleteNode}
            className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 hover:bg-red-950/20 hover:border-red-900/50 transition-all cursor-pointer"
            title="Delete table"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* รายชื่อฟิลด์ข้อมูล (Columns List) - แสดงแบบฟูลอินพุตเต็มที่ตั้งแต่แรกเริ่มเพื่อไม่ให้ความกว้างตารางขยายหรือย่อ */}
      <div className="divide-y divide-zinc-900 bg-zinc-950/40">
        {data.columns.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-zinc-500 italic">
            ไม่มีคอลัมน์ในตารางนี้ กดปุ่ม "+" ด้านล่างเพื่อเพิ่ม
          </div>
        ) : (
          data.columns.map((col: ColumnData, index: number) => {
            const isFK = checkIsFK(col.id);
            return (
              <div
                key={col.id}
                className={`group/row relative px-3.5 py-2 flex items-center gap-2 hover:bg-zinc-900/30 transition-colors ${
                  col.isPK ? 'bg-indigo-950/5' : ''
                }`}
              >
                {/* Handle ซ้ายมือสำหรับโยงปลายทางความสัมพันธ์ */}
                <Handle
                  type="target"
                  position={Position.Left}
                  id={`${col.id}-left`}
                  style={{ left: '0px', top: '50%', transform: 'translate(-50%, -50%)', zIndex: 10 }}
                />

                {/* ตัวบ่งชี้ความสำคัญ (PK / FK) */}
                <div className="w-3.5 flex justify-center shrink-0">
                  {col.isPK && (
                    <div title="Primary Key">
                      <Key className="w-3 h-3 text-amber-400 drop-shadow-[0_0_3px_rgba(251,191,36,0.4)]" />
                    </div>
                  )}
                  {!col.isPK && isFK && (
                    <div title="Foreign Key Reference">
                      <Link className="w-3 h-3 text-cyan-400" />
                    </div>
                  )}
                </div>

                {/* แสดงผลแบบกล่องแก้ไขข้อมูลเต็มพิกัด (Full UI) ตั้งแต่เริ่มต้น */}
                <div className="flex-1 flex items-center gap-1 nodrag">
                  {/* ชื่อคอลัมน์ */}
                  <input
                    type="text"
                    value={col.name}
                    onChange={(e) => updateColumn(col.id, { name: e.target.value.trim().replace(/\s+/g, '_').toLowerCase() })}
                    className="bg-zinc-900/60 border border-zinc-800 rounded px-1 py-0.5 text-[10px] text-zinc-200 font-mono focus:outline-none focus:border-indigo-500 w-[95px]"
                    placeholder="field_name"
                  />

                  {/* ประเภทข้อมูล */}
                  <select
                    value={col.type}
                    onChange={(e) => updateColumn(col.id, { type: e.target.value as DataType })}
                    className="bg-zinc-900/60 border border-zinc-800 rounded px-0.5 py-0.5 text-[9px] text-zinc-300 font-mono focus:outline-none focus:border-indigo-500 cursor-pointer w-[65px]"
                  >
                    {DATA_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  {/* ขนาดข้อมูล (แสดงเมื่อจำเป็น และมีขนาดคงที่) */}
                  <div className="w-[30px] shrink-0">
                    {['VARCHAR', 'DECIMAL', 'ENUM', 'FLOAT', 'DOUBLE'].includes(col.type) ? (
                      <input
                        type="text"
                        value={col.length}
                        onChange={(e) => updateColumn(col.id, { length: e.target.value })}
                        className="bg-zinc-900/60 border border-zinc-800 rounded px-0.5 py-0.5 text-[9px] text-zinc-300 font-mono focus:outline-none focus:border-indigo-500 w-full text-center"
                        placeholder="255"
                      />
                    ) : (
                      <span className="text-[9px] text-zinc-600 block text-center">-</span>
                    )}
                  </div>

                  {/* ปุ่ม PK */}
                  <button
                    onClick={() => updateColumn(col.id, { isPK: !col.isPK })}
                    className={`px-1 py-0.5 rounded text-[8px] font-bold border transition-colors shrink-0 cursor-pointer ${
                      col.isPK
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                    }`}
                    title="Toggle Primary Key"
                  >
                    PK
                  </button>

                  {/* ปุ่ม AI (Auto Increment) */}
                  {['INT', 'BIGINT'].includes(col.type) ? (
                    <button
                      onClick={() => updateColumn(col.id, { isAI: !col.isAI })}
                      className={`px-1 py-0.5 rounded text-[8px] font-bold border transition-colors shrink-0 cursor-pointer ${
                        col.isAI
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                      }`}
                      title="Toggle Auto Increment"
                    >
                      AI
                    </button>
                  ) : (
                    <div className="w-[14px] h-[14px] shrink-0" />
                  )}

                  {/* ปุ่ม Nullable */}
                  <button
                    onClick={() => updateColumn(col.id, { isNullable: !col.isNullable })}
                    disabled={col.isPK}
                    className={`px-1 py-0.5 rounded text-[8px] font-bold border transition-colors shrink-0 cursor-pointer ${
                      col.isNullable
                        ? 'bg-zinc-900/80 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                        : 'bg-red-500/20 border-red-500/40 text-red-400'
                    }`}
                    title={col.isPK ? "PK cannot be NULL" : "Toggle Not Null"}
                  >
                    {col.isNullable ? 'N' : 'NN'}
                  </button>

                  {/* ปุ่มลบฟิลด์ */}
                  <button
                    onClick={() => handleDeleteColumn(col.id)}
                    className="p-0.5 rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                    title="Delete field"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                {/* Handle ขวามือสำหรับลากต้นทางความสัมพันธ์ */}
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`${col.id}-right`}
                  style={{ right: '0px', top: '50%', transform: 'translate(50%, -50%)', zIndex: 10 }}
                />
              </div>
            );
          })
        )}
      </div>

      {/* ส่วนท้ายตาราง: ปุ่มเพิ่มฟิลด์ (Footer) */}
      <div className="bg-zinc-900/40 px-4 py-2 border-t border-zinc-900 flex justify-center nodrag">
        <button
          onClick={handleAddColumn}
          className="flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold transition-colors py-1 px-3 rounded-lg hover:bg-indigo-950/20 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Add Column</span>
        </button>
      </div>
    </div>
  );
}
