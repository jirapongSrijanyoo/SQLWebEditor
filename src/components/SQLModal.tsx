import React, { useState, useEffect } from 'react';
import { generateProjectSQL, SQLDialect } from '../utils/sqlGenerator';
import { TableData } from '../types/db';
import { X, Copy, Check, Download, FileCode } from 'lucide-react';
import { useToast } from './Toast';

interface SQLModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  nodes: any[];
  edges: any[];
}

export default function SQLModal({ isOpen, onClose, projectName, nodes, edges }: SQLModalProps) {
  const [sqlCode, setSqlCode] = useState('');
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  // Dialect and filters states
  const [dialect, setDialect] = useState<SQLDialect>('mysql');
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([]);
  const [includeDatabase, setIncludeDatabase] = useState(true);
  const [includeForeignKeys, setIncludeForeignKeys] = useState(true);

  const tableNodes = nodes.filter((n) => n.type === 'databaseTable');
  const isSQL = dialect === 'mysql' || dialect === 'sqlite';

  // Initialize selected tables when modal opens or nodes change
  useEffect(() => {
    if (isOpen) {
      setSelectedTableIds(tableNodes.map((n) => n.id));
    }
  }, [isOpen, nodes]);

  // Regenerate schema/code on options change
  useEffect(() => {
    if (isOpen) {
      const sql = generateProjectSQL(projectName, nodes, edges, {
        dialect,
        selectedTableIds,
        includeDatabase,
        includeForeignKeys,
      });
      setSqlCode(sql);
    }
  }, [isOpen, projectName, nodes, edges, dialect, selectedTableIds, includeDatabase, includeForeignKeys]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlCode).then(() => {
      setCopied(true);
      const dialectName = 
        dialect === 'mysql' ? 'MySQL DDL' :
        dialect === 'sqlite' ? 'SQLite DDL' :
        dialect === 'mongodb' ? 'Mongoose Schema' : 'Prisma Schema';

      toast.success(`คัดลอก ${dialectName} เรียบร้อยแล้ว`, 'คัดลอกสำเร็จ');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownload = () => {
    const dbName = projectName.trim().replace(/\s+/g, '_').toLowerCase() || 'my_database';
    let filename = `${dbName}.sql`;
    let type = 'text/plain;charset=utf-8';

    if (dialect === 'prisma') {
      filename = 'schema.prisma';
    } else if (dialect === 'mongodb') {
      filename = 'mongoose_schemas.js';
      type = 'application/javascript;charset=utf-8';
    }

    const blob = new Blob([sqlCode], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`ดาวน์โหลดไฟล์ "${filename}" สำเร็จ`, 'ดาวน์โหลดสำเร็จ');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity"
      />

      {/* Modal Card */}
      <div className="relative glass-panel rounded-3xl border border-zinc-800 w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden glow-indigo z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-100 font-mono tracking-wider">
                SCHEMA & CODE GENERATOR
              </h3>
              <p className="text-[11px] text-zinc-500 font-mono">
                Project: <span className="text-indigo-400 font-semibold">{projectName}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multi-column layout body */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Column: Sidebar / Controls (320px) */}
          <div className="w-80 border-r border-zinc-800 bg-zinc-950/40 p-5 flex flex-col gap-5 overflow-y-auto shrink-0 select-none">
            
            {/* Dialect selector */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-zinc-400 font-mono tracking-wider uppercase">
                1. Database / ORM Dialect
              </span>
              <div className="grid grid-cols-4 gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800/80">
                {(['mysql', 'sqlite', 'mongodb', 'prisma'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDialect(d)}
                    className={`py-2 rounded-lg text-[9px] font-bold font-mono transition-all uppercase cursor-pointer ${
                      dialect === d
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {d === 'mongodb' ? 'Mongo' : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Options Checkboxes (Visible only for SQL database setups) */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-zinc-400 font-mono tracking-wider uppercase">
                2. Code Configs
              </span>
              {isSQL ? (
                <div className="flex flex-col gap-2.5 p-3.5 bg-zinc-900/40 border border-zinc-800/60 rounded-xl">
                  <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeDatabase}
                      onChange={(e) => setIncludeDatabase(e.target.checked)}
                      className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>Include Schema / Database</span>
                  </label>
                  {dialect === 'mysql' && (
                    <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeForeignKeys}
                        onChange={(e) => setIncludeForeignKeys(e.target.checked)}
                        className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>Include Foreign Keys</span>
                    </label>
                  )}
                  {dialect === 'sqlite' && (
                    <p className="text-[10px] text-zinc-500 font-sans italic leading-normal">
                      * SQLite foreign keys are generated inline directly inside the tables definitions.
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-3.5 bg-zinc-900/30 border border-zinc-900 rounded-xl text-[10px] text-zinc-500 font-sans leading-normal italic">
                  {dialect === 'mongodb' 
                    ? 'Mongoose maps references using ObjectIds and model relationships natively.' 
                    : 'Prisma uses declarative relations inside schema.prisma file directly.'}
                </div>
              )}
            </div>

            {/* Tables Checklist */}
            <div className="flex flex-col gap-2 flex-1 min-h-0">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-400 font-mono tracking-wider uppercase">
                  3. Select Tables ({selectedTableIds.length}/{tableNodes.length})
                </span>
              </div>
              <div className="flex gap-1.5 shrink-0 my-0.5">
                <button
                  onClick={() => setSelectedTableIds(tableNodes.map((n) => n.id))}
                  className="flex-1 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all font-semibold font-mono uppercase cursor-pointer"
                >
                  Select All
                </button>
                <button
                  onClick={() => setSelectedTableIds([])}
                  className="flex-1 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all font-semibold font-mono uppercase cursor-pointer"
                >
                  Clear All
                </button>
              </div>
              <div className="flex-1 border border-zinc-800/80 bg-zinc-950/60 rounded-xl p-2.5 flex flex-col gap-1.5 overflow-y-auto min-h-[140px]">
                {tableNodes.length === 0 ? (
                  <span className="text-[11px] text-zinc-500 font-mono italic text-center py-4">
                    No tables created yet
                  </span>
                ) : (
                  tableNodes.map((n) => {
                    const table: TableData = n.data;
                    const isChecked = selectedTableIds.includes(n.id);
                    return (
                      <label
                        key={n.id}
                        className={`flex items-center justify-between p-2 rounded-lg border transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-indigo-950/20 border-indigo-500/30 text-indigo-300 font-bold'
                            : 'bg-zinc-900/30 border-zinc-900 text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedTableIds((prev) =>
                                isChecked ? prev.filter((id) => id !== n.id) : [...prev, n.id]
                              );
                            }}
                            className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="text-xs font-mono truncate">
                            {table.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                          ({table.columns.length} cols)
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

          </div>

          {/* Right Column: Code Editor Preview */}
          <div className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
            <div className="flex-1 overflow-auto p-6 font-mono text-xs text-indigo-200/90 leading-relaxed select-all">
              <pre className="whitespace-pre-wrap font-mono">
                {sqlCode}
              </pre>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-zinc-900/80 border-t border-zinc-800 flex items-center justify-between gap-4 shrink-0">
          <span className="text-[11px] text-zinc-500 font-mono">
            Dialect: <span className="text-indigo-400 font-semibold uppercase">{dialect}</span> | Included Tables: {selectedTableIds.length}
          </span>

          <div className="flex items-center gap-3">
            <button
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'
                  : 'bg-zinc-800 border border-zinc-700 text-zinc-200 hover:bg-zinc-700 hover:text-white active:scale-95'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Code</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-lg shadow-indigo-600/20 active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span>Download Schema File</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
