import React, { useRef, useState } from 'react';
import { Database, Download, Upload, Code2, Sparkles, Trash2, LayoutTemplate } from 'lucide-react';
import { TEMPLATES } from '../utils/templates';
import { useToast } from './Toast';

interface ControlPanelProps {
  projectName: string;
  setProjectName: (name: string) => void;
  onOpenSQLModal: () => void;
  onSaveJSON: () => void;
  onLoadJSON: (nodes: any[], edges: any[], name: string) => void;
  onClearCanvas: () => void;
}

export default function ControlPanel({
  projectName,
  setProjectName,
  onOpenSQLModal,
  onSaveJSON,
  onLoadJSON,
  onClearCanvas,
}: ControlPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const toast = useToast();

  // Load JSON file
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.nodes && data.edges) {
          onLoadJSON(data.nodes, data.edges, data.projectName || 'imported_database');
        } else {
          toast.error('โครงสร้างไฟล์ JSON ไม่ถูกต้อง ข้อมูลตารางหรือความสัมพันธ์สูญหาย', 'นำเข้าไฟล์ล้มเหลว');
        }
      } catch (err) {
        toast.error('ไม่สามารถอ่านไฟล์ JSON ได้ รูปแบบไฟล์อาจชำรุดเสียหาย', 'อ่านไฟล์ล้มเหลว');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
    setProjectName(cleaned);
  };

  const handleSelectTemplate = (templateKey: string) => {
    const tmpl = TEMPLATES[templateKey];
    if (!tmpl) return;
    setIsTemplateMenuOpen(false);
    onLoadJSON(tmpl.nodes, tmpl.edges, tmpl.projectName);
    toast.success(`โหลด Schema ตัวอย่าง "${tmpl.projectName}" สำเร็จ`, 'โหลด Template สำเร็จ');
  };

  return (
    <header className="h-16 border-b border-zinc-800/90 bg-zinc-950/80 backdrop-blur-xl px-6 flex items-center justify-between gap-6 shrink-0 z-30 shadow-md">
      {/* Left: Project / Database Name */}
      <div className="flex items-center gap-3.5">
        <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl text-indigo-400 shadow-sm shadow-indigo-500/10">
          <Database className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono">
            Database / Project
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={projectName}
              onChange={handleNameChange}
              placeholder="my_database"
              className="bg-transparent text-sm font-bold text-zinc-100 focus:outline-none focus:border-indigo-500 border-b border-transparent hover:border-zinc-700 py-0.5 font-mono w-48 transition-all"
              title="Database name (used in SQL script & export filename)"
            />
          </div>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2.5">
        {/* Template Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsTemplateMenuOpen((prev) => !prev)}
            className="flex items-center gap-1.5 bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:bg-zinc-800/80 active:scale-95 shadow-sm"
            title="Load ready-made database schema templates"
          >
            <LayoutTemplate className="w-4 h-4 text-indigo-400" />
            <span>Templates</span>
          </button>

          {isTemplateMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsTemplateMenuOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-72 bg-zinc-900 border border-zinc-800 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-xl">
                <div className="px-3 py-2 border-b border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">
                  Preset Schemas
                </div>
                <div className="space-y-1 mt-1">
                  {Object.entries(TEMPLATES).map(([key, t]) => (
                    <button
                      key={key}
                      onClick={() => handleSelectTemplate(key)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-zinc-800/80 text-zinc-200 hover:text-white transition-all cursor-pointer group flex flex-col"
                    >
                      <span className="text-xs font-bold font-mono text-indigo-300 group-hover:text-indigo-200">
                        {t.name}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono mt-0.5 line-clamp-1">
                        {t.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Save JSON */}
        <button
          onClick={onSaveJSON}
          className="flex items-center gap-1.5 bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:bg-zinc-800/80 active:scale-95 shadow-sm"
          title="Save project config as JSON file"
        >
          <Download className="w-4 h-4 text-zinc-400" />
          <span>Save JSON</span>
        </button>

        {/* Load JSON */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:bg-zinc-800/80 active:scale-95 shadow-sm"
          title="Load project config from JSON file"
        >
          <Upload className="w-4 h-4 text-zinc-400" />
          <span>Load JSON</span>
        </button>

        {/* Clear Board */}
        <button
          onClick={onClearCanvas}
          className="flex items-center gap-1.5 bg-zinc-900/90 border border-zinc-800 text-zinc-400 hover:text-rose-400 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:bg-rose-950/20 hover:border-rose-900/40 active:scale-95 shadow-sm"
          title="Clear all tables on the canvas"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear Board</span>
        </button>

        <div className="w-px h-6 bg-zinc-800 mx-1.5" />

        {/* Generate SQL Button */}
        <button
          onClick={onOpenSQLModal}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 hover:from-indigo-400 hover:via-indigo-500 hover:to-violet-500 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 active:scale-95"
          title="Generate final MySQL CREATE TABLE SQL statements"
        >
          <Code2 className="w-4 h-4" />
          <span>Generate SQL</span>
        </button>
      </div>
    </header>
  );
}
