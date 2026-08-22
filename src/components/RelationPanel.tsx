import React, { useState } from 'react';
import { Edge, Node } from '@xyflow/react';
import { RelationMarker, LineStyle, RoutingType, EdgeRelationData } from '../types/db';
import { Settings, Info, RefreshCw, Minus, Compass, ArrowRightLeft } from 'lucide-react';

interface RelationPanelProps {
  selectedEdge: Edge | null;
  nodes: Node[];
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
}

const MARKERS: { value: RelationMarker; label: string; svg: React.ReactNode }[] = [
  { value: 'none', label: 'None', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="35" y2="10" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'arrow', label: 'Arrow', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'filled-arrow', label: 'Filled ▶', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16 Z" fill="currentColor" /></svg> },
  { value: 'hollow-arrow', label: 'Hollow ▷', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'double-arrow', label: 'Double »', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 22 4 L 28 10 L 22 16 M 28 4 L 34 10 L 28 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'reverse-arrow', label: 'Reverse ◄', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 33 4 L 26 10 L 33 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'filled-circle', label: 'Circle ●', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="30" cy="10" r="4" fill="currentColor" /></svg> },
  { value: 'hollow-circle', label: 'Circle ○', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="30" cy="10" r="4" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'filled-diamond', label: 'Diamond ◆', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 10 L 31 5 L 36 10 L 31 15 Z" fill="currentColor" /></svg> },
  { value: 'hollow-diamond', label: 'Diamond ◇', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 10 L 31 5 L 36 10 L 31 15 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'square-filled', label: 'Square ■', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><rect x="27" y="6" width="8" height="8" fill="currentColor" /></svg> },
  { value: 'square-hollow', label: 'Square □', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><rect x="27" y="6" width="8" height="8" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'crow-foot-one', label: 'Exactly 1 (||)', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="35" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="2" /><line x1="28" y1="4" x2="28" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-many', label: 'One-or-Many (|<)', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="28" y1="4" x2="28" y2="16" stroke="currentColor" strokeWidth="2" /><path d="M 35 4 L 28 10 L 35 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-many-plain', label: 'Many (<)', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 35 4 L 28 10 L 35 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-zero-one', label: 'Zero-or-One (O|)', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="35" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="20" cy="10" r="3" fill="#09090b" stroke="currentColor" strokeWidth="2" /><line x1="29" y1="4" x2="29" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-zero-many', label: 'Zero-or-Many (O<)', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="23" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="23" cy="10" r="3" fill="#09090b" stroke="currentColor" strokeWidth="2" /><path d="M 35 4 L 29 10 L 35 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'uml-generalization', label: 'Generalization', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 35 10 L 26 16 Z" fill="#09090b" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'uml-composition', label: 'Composition', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 22 10 L 28 5 L 34 10 L 28 15 Z" fill="currentColor" /></svg> },
  { value: 'uml-aggregation', label: 'Aggregation', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 22 10 L 28 5 L 34 10 L 28 15 Z" fill="#09090b" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'uml-association', label: 'Association', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'cross', label: 'Cross ×', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="30" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="30" y1="5" x2="36" y2="15" stroke="currentColor" strokeWidth="2" /><line x1="36" y1="5" x2="30" y2="15" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'cross-in-circle', label: 'Cross-in-Circle', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="30" cy="10" r="4" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /><line x1="26" y1="10" x2="34" y2="10" stroke="currentColor" strokeWidth="1" /><line x1="30" y1="6" x2="30" y2="14" stroke="currentColor" strokeWidth="1" /></svg> },
  { value: 'double-line-marker', label: 'Double Line', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="28" y1="4" x2="28" y2="16" stroke="currentColor" strokeWidth="2" /><line x1="32" y1="4" x2="32" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-one-only', label: 'One Only (|)', svg: <svg className="w-10 h-5" viewBox="0 0 40 20"><line x1="5" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="30" y1="4" x2="30" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
];

const ROUTINGS: { value: RoutingType; label: string; svg: React.ReactNode }[] = [
  { value: 'smoothstep', label: 'Smooth', svg: <svg className="w-6 h-5" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M 2 18 L 7 18 Q 12 18 12 12 L 12 8 Q 12 2 17 2 L 22 2" /></svg> },
  { value: 'step', label: 'Step', svg: <svg className="w-6 h-5" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M 2 18 L 12 18 L 12 2 L 22 2" /></svg> },
  { value: 'bezier', label: 'Bezier', svg: <svg className="w-6 h-5" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M 2 18 C 12 18 12 2 22 2" /></svg> },
  { value: 'straight', label: 'Straight', svg: <svg className="w-6 h-5" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2"><line x1="2" y1="18" x2="22" y2="2" /></svg> },
];

export default function RelationPanel({ selectedEdge, nodes, setEdges }: RelationPanelProps) {
  const [activeMarkerSelect, setActiveMarkerSelect] = useState<'source' | 'target' | null>(null);

  if (!selectedEdge) return null;

  const edgeData = (selectedEdge.data || {}) as EdgeRelationData;
  const sourceTable = nodes.find((n) => n.id === selectedEdge.source)?.data as any;
  const targetTable = nodes.find((n) => n.id === selectedEdge.target)?.data as any;
  const sourceCol = sourceTable?.columns?.find((c: any) => c.id === edgeData.sourceColumnId);
  const targetCol = targetTable?.columns?.find((c: any) => c.id === edgeData.targetColumnId);

  const updateEdgeData = (fields: Partial<EdgeRelationData>) => {
    setEdges((prevEdges) =>
      prevEdges.map((e) => {
        if (e.id !== selectedEdge.id) return e;
        return { ...e, data: { ...(e.data || {}), ...fields } };
      })
    );
  };

  const handleSwapMarkers = () => {
    updateEdgeData({
      sourceMarker: edgeData.targetMarker || 'arrow',
      targetMarker: edgeData.sourceMarker || 'none',
    });
  };

  const currentLineStyle = edgeData.lineStyle || 'solid';
  const currentRouting = edgeData.routing || 'smoothstep';
  const currentStrokeColor = edgeData.strokeColor || '#818cf8';
  const currentStrokeColorEnd = edgeData.strokeColorEnd || '#f43f5e';
  const isGradient = edgeData.isGradient || false;
  const currentStrokeWidth = edgeData.strokeWidth !== undefined ? edgeData.strokeWidth : 2.5;

  const LINE_STYLES = [
    { value: 'solid' as LineStyle, label: 'Solid', svg: <svg className="w-8 h-3" viewBox="0 0 32 6" fill="none" stroke="currentColor" strokeWidth="3"><line x1="0" y1="3" x2="32" y2="3" /></svg> },
    { value: 'double' as LineStyle, label: 'Double', svg: <svg className="w-8 h-3" viewBox="0 0 32 6" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="0" y1="1" x2="32" y2="1" /><line x1="0" y1="5" x2="32" y2="5" /></svg> },
    { value: 'dashed' as LineStyle, label: 'Dashed', svg: <svg className="w-8 h-3" viewBox="0 0 32 6" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5,3"><line x1="0" y1="3" x2="32" y2="3" /></svg> },
    { value: 'dotted' as LineStyle, label: 'Dotted', svg: <svg className="w-8 h-3" viewBox="0 0 32 6" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray="1,4" strokeLinecap="round"><line x1="2" y1="3" x2="30" y2="3" /></svg> },
  ];

  const COLORS = ['#818cf8','#10b981','#f43f5e','#f59e0b','#06b6d4','#64748b','#a78bfa','#ffffff'];

  return (
    <div className="w-[296px] border-l border-zinc-800/70 bg-[#0a0a0d] flex flex-col h-full shrink-0 overflow-y-auto z-20 shadow-2xl">

      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-4 pt-4 pb-3.5 border-b border-zinc-800/70">
        <div className="w-6 h-6 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
          <Settings className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <h3 className="font-semibold text-[11px] text-zinc-200 font-mono uppercase tracking-widest">
          Relationship
        </h3>
      </div>

      <div className="flex flex-col gap-0 px-3 py-3 space-y-2">

        {/* ── Connection Mapping ─────────────────────────── */}
        {sourceTable && targetTable && (
          <div className="rounded-xl bg-zinc-900/50 border border-zinc-800/70 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 mb-2">
              <Info className="w-3 h-3 text-indigo-400/80" />
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-sans">Connection Mapping</span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-zinc-500">Source</span>
              <span className="text-zinc-200 font-semibold">
                {sourceTable.name}<span className="text-zinc-600">.</span><span className="text-indigo-400">{sourceCol?.name || 'id'}</span>
              </span>
            </div>
            <div className="h-px bg-zinc-800/60" />
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-zinc-500">Target (FK)</span>
              <span className="text-zinc-200 font-semibold">
                {targetTable.name}<span className="text-zinc-600">.</span><span className="text-cyan-400">{targetCol?.name || 'fk'}</span>
              </span>
            </div>
          </div>
        )}

        {/* ── Routing ────────────────────────────────────── */}
        <div className="rounded-xl bg-zinc-900/50 border border-zinc-800/70 overflow-hidden">
          <div className="flex items-center gap-2 px-3 pt-3 pb-2 border-b border-zinc-800/50">
            <Compass className="w-3 h-3 text-indigo-400/80" />
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-sans">Routing</span>
          </div>
          <div className="p-2 grid grid-cols-4 gap-1">
            {ROUTINGS.map((r) => {
              const isSelected = currentRouting === r.value;
              return (
                <button
                  key={r.value}
                  onClick={() => updateEdgeData({ routing: r.value })}
                  className={`py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-950/60 border-indigo-500/80 text-indigo-300'
                      : 'bg-zinc-900/40 border-zinc-800/60 hover:border-zinc-600 hover:bg-zinc-800/50 text-zinc-400'
                  }`}
                  title={r.label}
                >
                  {r.svg}
                  <span className="text-[7.5px] font-sans text-zinc-500 leading-none">{r.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Line Style & Thickness ─────────────────────── */}
        <div className="rounded-xl bg-zinc-900/50 border border-zinc-800/70 overflow-hidden">
          <div className="flex items-center gap-2 px-3 pt-3 pb-2 border-b border-zinc-800/50">
            <Minus className="w-3 h-3 text-indigo-400/80" />
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-sans">Line Style</span>
          </div>
          <div className="p-2 flex flex-col gap-2">
            {/* Line style grid */}
            <div className="grid grid-cols-4 gap-1">
              {LINE_STYLES.map((s) => {
                const isSelected = currentLineStyle === s.value;
                return (
                  <button
                    key={s.value}
                    onClick={() => updateEdgeData({ lineStyle: s.value })}
                    className={`py-2 px-1 rounded-lg border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-950/60 border-indigo-500/80 text-indigo-300'
                        : 'bg-zinc-900/40 border-zinc-800/60 hover:border-zinc-600 hover:bg-zinc-800/50 text-zinc-400'
                    }`}
                    title={s.label}
                  >
                    {s.svg}
                    <span className="text-[7.5px] font-sans text-zinc-500 leading-none">{s.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="h-px bg-zinc-800/50" />

            {/* Thickness slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-sans">Thickness</span>
                <span className="text-[9px] font-semibold text-indigo-400 font-mono tabular-nums">{currentStrokeWidth.toFixed(1)}px</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="8.0"
                step="0.5"
                value={currentStrokeWidth}
                onChange={(e) => updateEdgeData({ strokeWidth: parseFloat(e.target.value) })}
                className="w-full accent-indigo-500 cursor-pointer h-1 rounded-lg"
              />
              <div className="flex justify-between text-[8px] text-zinc-700 font-sans select-none">
                <span>1px</span><span>8px</span>
              </div>
            </div>

            <div className="h-px bg-zinc-800/50" />

            {/* Color row */}
            <div className="flex flex-col gap-2.5">
              {/* Solid vs Gradient tabs */}
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-sans">Color Style</span>
                <div className="flex bg-zinc-900/80 p-0.5 rounded-lg border border-zinc-800/80">
                  <button
                    onClick={() => updateEdgeData({ isGradient: false })}
                    className={`px-2 py-0.5 rounded text-[8px] font-sans font-medium transition-all cursor-pointer ${
                      !isGradient
                        ? 'bg-zinc-800 text-zinc-100 font-bold shadow-sm'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    Solid
                  </button>
                  <button
                    onClick={() => updateEdgeData({ isGradient: true, strokeColorEnd: currentStrokeColorEnd })}
                    className={`px-2 py-0.5 rounded text-[8px] font-sans font-medium transition-all cursor-pointer ${
                      isGradient
                        ? 'bg-zinc-800 text-zinc-100 font-bold shadow-sm'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    Gradient
                  </button>
                </div>
              </div>

              {!isGradient ? (
                /* SOLID COLOR PICKER */
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {COLORS.map((c) => {
                      const isSelected = currentStrokeColor.toLowerCase() === c.toLowerCase();
                      return (
                        <button
                          key={c}
                          onClick={() => updateEdgeData({ strokeColor: c })}
                          style={{ backgroundColor: c }}
                          className={`w-5 h-5 rounded-full border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-white scale-125 ring-2 ring-white/20'
                              : 'border-zinc-700 hover:scale-110 hover:border-zinc-500'
                          }`}
                          title={c}
                        />
                      );
                    })}
                    <div className="relative w-5 h-5 rounded-full border-2 border-zinc-600 overflow-hidden bg-[conic-gradient(from_0deg,#ff0000,#ffff00,#00ff00,#00ffff,#0000ff,#ff00ff,#ff0000)] hover:scale-110 hover:border-zinc-400 transition-all cursor-pointer">
                      <input
                        type="color"
                        value={currentStrokeColor}
                        onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                        className="absolute opacity-0 inset-0 w-full h-full cursor-pointer scale-150"
                        title="Custom color"
                      />
                    </div>
                  </div>

                  {/* HEX Input */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[8.5px] font-mono text-zinc-500">HEX:</span>
                    <input
                      type="text"
                      maxLength={7}
                      value={currentStrokeColor}
                      onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                      className="flex-1 bg-zinc-900 border border-zinc-800/80 rounded px-2 py-0.5 text-[9px] font-mono text-zinc-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                      placeholder="#818cf8"
                    />
                  </div>
                </div>
              ) : (
                /* GRADIENT COLOR PICKER */
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    {/* Start color */}
                    <div className="flex-1 flex flex-col gap-1">
                      <span className="text-[8px] font-sans text-zinc-500">Start</span>
                      <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5">
                        <div className="relative w-3.5 h-3.5 rounded border border-zinc-700 overflow-hidden shrink-0" style={{ backgroundColor: currentStrokeColor }}>
                          <input
                            type="color"
                            value={currentStrokeColor}
                            onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                            className="absolute opacity-0 inset-0 w-full h-full cursor-pointer scale-150"
                          />
                        </div>
                        <input
                          type="text"
                          maxLength={7}
                          value={currentStrokeColor}
                          onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                          className="w-full bg-transparent text-[8.5px] font-mono text-zinc-300 focus:outline-none border-none p-0"
                        />
                      </div>
                    </div>

                    {/* End color */}
                    <div className="flex-1 flex flex-col gap-1">
                      <span className="text-[8px] font-sans text-zinc-500">End</span>
                      <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5">
                        <div className="relative w-3.5 h-3.5 rounded border border-zinc-700 overflow-hidden shrink-0" style={{ backgroundColor: currentStrokeColorEnd }}>
                          <input
                            type="color"
                            value={currentStrokeColorEnd}
                            onChange={(e) => updateEdgeData({ strokeColorEnd: e.target.value })}
                            className="absolute opacity-0 inset-0 w-full h-full cursor-pointer scale-150"
                          />
                        </div>
                        <input
                          type="text"
                          maxLength={7}
                          value={currentStrokeColorEnd}
                          onChange={(e) => updateEdgeData({ strokeColorEnd: e.target.value })}
                          className="w-full bg-transparent text-[8.5px] font-mono text-zinc-300 focus:outline-none border-none p-0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Preset gradients buttons */}
                  <div className="flex gap-1.5">
                    {[
                      { start: '#818cf8', end: '#f43f5e', label: 'Indigo-Rose' },
                      { start: '#a78bfa', end: '#f59e0b', label: 'Violet-Amber' },
                      { start: '#10b981', end: '#06b6d4', label: 'Emerald-Teal' },
                    ].map((g, idx) => (
                      <button
                        key={idx}
                        onClick={() => updateEdgeData({ strokeColor: g.start, strokeColorEnd: g.end })}
                        className="flex-1 h-3.5 rounded border border-zinc-800 cursor-pointer overflow-hidden flex"
                        title={g.label}
                      >
                        <div className="flex-1 h-full" style={{ backgroundColor: g.start }} />
                        <div className="flex-1 h-full" style={{ backgroundColor: g.end }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Arrowheads ─────────────────────────────────── */}
        <div className="rounded-xl bg-zinc-900/50 border border-zinc-800/70 overflow-hidden">
          <div className="flex items-center justify-between px-3 pt-3 pb-2 border-b border-zinc-800/50">
            <div className="flex items-center gap-2">
              <ArrowRightLeft className="w-3 h-3 text-indigo-400/80" />
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-sans">Arrowheads</span>
            </div>
            <button
              onClick={handleSwapMarkers}
              className="flex items-center gap-1 text-[9px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-indigo-400 hover:text-indigo-300 font-semibold py-0.5 px-2 rounded-lg transition-all cursor-pointer"
              title="Swap source and target markers"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              <span>Swap</span>
            </button>
          </div>

          <div className="p-3 grid grid-cols-2 gap-2">
            {(['source', 'target'] as const).map((side) => {
              const currentMarker = side === 'source' ? (edgeData.sourceMarker || 'none') : (edgeData.targetMarker || 'arrow');
              const isOpen = activeMarkerSelect === side;
              const markerEntry = MARKERS.find((m) => m.value === currentMarker);
              return (
                <div key={side} className="flex flex-col gap-1.5 relative">
                  <span className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest font-sans">
                    {side === 'source' ? '← Source' : 'Target →'}
                  </span>
                  <button
                    onClick={() => setActiveMarkerSelect(isOpen ? null : side)}
                    className={`w-full py-2.5 px-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      isOpen
                        ? 'bg-indigo-950/40 border-indigo-500/70 text-indigo-300'
                        : 'bg-zinc-900/40 border-zinc-800/60 hover:border-zinc-600 hover:bg-zinc-800/40 text-indigo-400'
                    }`}
                  >
                    <div className="text-current">{markerEntry?.svg}</div>
                    <span className="text-[8px] text-zinc-400 font-mono font-semibold truncate max-w-full leading-none">
                      {markerEntry?.label}
                    </span>
                  </button>

                  {/* Popup Grid for this side */}
                  {isOpen && (
                    <>
                      <div className="fixed inset-0 z-40 cursor-default" onClick={() => setActiveMarkerSelect(null)} />
                      <div className="absolute top-[105%] left-0 w-[260px] bg-[#0d0d10] border border-zinc-800 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-100 backdrop-blur-xl">
                        <div className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest font-sans pb-2 mb-2 border-b border-zinc-800/70">
                          Select {side === 'source' ? 'Source' : 'Target'} Marker
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 max-h-[280px] overflow-y-auto pr-0.5">
                          {MARKERS.map((m) => {
                            const isSel = currentMarker === m.value;
                            return (
                              <button
                                key={`${side}-${m.value}`}
                                onClick={() => {
                                  updateEdgeData(side === 'source' ? { sourceMarker: m.value } : { targetMarker: m.value });
                                  setActiveMarkerSelect(null);
                                }}
                                className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border transition-all cursor-pointer ${
                                  isSel
                                    ? 'bg-indigo-950/50 border-indigo-500/70 text-indigo-300'
                                    : 'bg-zinc-900/40 border-zinc-800/60 hover:border-zinc-600 hover:bg-zinc-800/50 text-zinc-400'
                                }`}
                                title={m.label}
                              >
                                <div className="text-current shrink-0">{m.svg}</div>
                                <span className="text-[8px] font-sans text-zinc-400 leading-tight truncate">{m.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
