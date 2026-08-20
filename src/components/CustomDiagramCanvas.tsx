import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Node, Edge } from '@xyflow/react';
import { TableData, ColumnData, EdgeRelationData, Waypoint, DataType, RoutingType } from '../types/db';
import {
  Key,
  Link,
  Plus,
  Trash2,
  Copy,
  Check,
  Edit3,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  X,
  Keyboard,
  Move,
  Layers,
  Sparkles,
  Compass,
  Sliders,
} from 'lucide-react';
import { generateTableSQL } from '../utils/sqlGenerator';
import { useToast } from './Toast';

interface CustomDiagramCanvasProps {
  nodes: Node[];
  edges: Edge[];
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  setSelectedEdge: (edge: Edge<EdgeRelationData> | null) => void;
  selectedEdge: Edge<EdgeRelationData> | null;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
}

const DATA_TYPES: DataType[] = [
  'INT', 'BIGINT', 'VARCHAR', 'TEXT', 'LONGTEXT', 'DECIMAL', 'FLOAT', 'DOUBLE',
  'DATE', 'DATETIME', 'TIMESTAMP', 'BOOLEAN', 'BLOB', 'ENUM'
];

const ROUTINGS = [
  { value: 'straight', label: 'Straight (เส้นตรง)' },
  { value: 'step', label: 'Step (เส้นหักมุม 90°)' },
  { value: 'smoothstep', label: 'Smooth Step (เส้นหักมุมแบบโค้ง)' },
];

const POPUP_MARKERS = [
  { value: 'none', label: 'None', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="35" y2="10" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'arrow', label: 'Arrow', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'filled-arrow', label: 'Filled Arrow', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16 Z" fill="currentColor" stroke="currentColor" strokeWidth="1" /></svg> },
  { value: 'hollow-arrow', label: 'Hollow Arrow', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'double-arrow', label: 'Double Arrow', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 22 4 L 28 10 L 22 16 M 28 4 L 34 10 L 28 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'reverse-arrow', label: 'Reverse Arrow', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 33 4 L 26 10 L 33 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'filled-circle', label: 'Filled Circle', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="30" cy="10" r="4" fill="currentColor" /></svg> },
  { value: 'hollow-circle', label: 'Hollow Circle', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="30" cy="10" r="4" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'filled-diamond', label: 'Filled Diamond', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 10 L 31 5 L 36 10 L 31 15 Z" fill="currentColor" /></svg> },
  { value: 'hollow-diamond', label: 'Hollow Diamond', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 10 L 31 5 L 36 10 L 31 15 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'square-filled', label: 'Filled Square', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><rect x="27" y="6" width="8" height="8" fill="currentColor" /></svg> },
  { value: 'square-hollow', label: 'Hollow Square', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><rect x="27" y="6" width="8" height="8" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'crow-foot-one', label: 'Exactly One (||)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="35" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="2" /><line x1="28" y1="4" x2="28" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-many', label: 'One or Many (|<)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="28" y1="4" x2="28" y2="16" stroke="currentColor" strokeWidth="2" /><path d="M 35 4 L 28 10 L 35 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-many-plain', label: 'Many (N) (<)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 35 4 L 28 10 L 35 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-zero-one', label: 'Zero or One (O|)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="35" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="20" cy="10" r="3" fill="#09090b" stroke="currentColor" strokeWidth="2" /><line x1="29" y1="4" x2="29" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-zero-many', label: 'Zero or Many (O<)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="23" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="23" cy="10" r="3" fill="#09090b" stroke="currentColor" strokeWidth="2" /><path d="M 35 4 L 29 10 L 35 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'uml-generalization', label: 'Generalization', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 35 10 L 26 16 Z" fill="#09090b" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'uml-composition', label: 'Composition', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 22 10 L 28 5 L 34 10 L 28 15 Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" /></svg> },
  { value: 'uml-aggregation', label: 'Aggregation', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 22 10 L 28 5 L 34 10 L 28 15 Z" fill="#09090b" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'uml-association', label: 'Association', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="33" y2="10" stroke="currentColor" strokeWidth="2" /><path d="M 26 4 L 33 10 L 26 16" fill="none" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'cross', label: 'Cross (x)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="30" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="30" y1="5" x2="36" y2="15" stroke="currentColor" strokeWidth="2" /><line x1="36" y1="5" x2="30" y2="15" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'cross-in-circle', label: 'Cross-in-Circle', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="2" /><circle cx="30" cy="10" r="4" fill="#09090b" stroke="currentColor" strokeWidth="1.5" /><line x1="26" y1="10" x2="34" y2="10" stroke="currentColor" strokeWidth="1" /><line x1="30" y1="6" x2="30" y2="14" stroke="currentColor" strokeWidth="1" /></svg> },
  { value: 'double-line-marker', label: 'Double Line', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="26" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="28" y1="4" x2="28" y2="16" stroke="currentColor" strokeWidth="2" /><line x1="32" y1="4" x2="32" y2="16" stroke="currentColor" strokeWidth="2" /></svg> },
  { value: 'crow-foot-one-only', label: 'One Only (|)', svg: <svg className="w-12 h-6" viewBox="0 0 40 20"><line x1="5" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="2" /><line x1="30" y1="4" x2="30" y2="16" stroke="currentColor" strokeWidth="2" /></svg> }
];

const PRESET_RELATIONS = [
  { id: 1, label: '1 : 1', desc: 'Mandatory-one to Mandatory-one', src: 'crow-foot-one', tgt: 'crow-foot-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 2, label: '1 : 0..1', desc: 'Mandatory-one to Optional-one', src: 'crow-foot-one', tgt: 'crow-foot-zero-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 3, label: '1 : 1..N', desc: 'Mandatory-one to Mandatory-many', src: 'crow-foot-one', tgt: 'crow-foot-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="78" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 4, label: '1 : 0..N', desc: 'Mandatory-one to Optional-many', src: 'crow-foot-one', tgt: 'crow-foot-zero-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="72" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 5, label: '0..1 : 1', desc: 'Optional-one to Mandatory-one', src: 'crow-foot-zero-one', tgt: 'crow-foot-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 6, label: '0..1 : 0..1', desc: 'Optional-one to Optional-one', src: 'crow-foot-zero-one', tgt: 'crow-foot-zero-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 7, label: '0..1 : 1..N', desc: 'Optional-one to Mandatory-many', src: 'crow-foot-zero-one', tgt: 'crow-foot-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="78" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 8, label: '0..1 : 0..N', desc: 'Optional-one to Optional-many', src: 'crow-foot-zero-one', tgt: 'crow-foot-zero-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="10" y1="10" x2="72" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="22" y1="4" x2="22" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 9, label: '1..N : 1', desc: 'Mandatory-many to Mandatory-one', src: 'crow-foot-many', tgt: 'crow-foot-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="22" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 10, label: '1..N : 0..1', desc: 'Mandatory-many to Optional-one', src: 'crow-foot-many', tgt: 'crow-foot-zero-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="22" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 11, label: '1..N : 1..N', desc: 'Mandatory-many to Mandatory-many', src: 'crow-foot-many', tgt: 'crow-foot-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="22" y1="10" x2="78" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 12, label: '1..N : 0..N', desc: 'Mandatory-many to Optional-many', src: 'crow-foot-many', tgt: 'crow-foot-zero-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="22" y1="10" x2="72" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="26" y1="4" x2="26" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 13, label: '0..N : 1', desc: 'Optional-many to Mandatory-one', src: 'crow-foot-zero-many', tgt: 'crow-foot-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="28" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 14, label: '0..N : 0..1', desc: 'Optional-many to Optional-one', src: 'crow-foot-zero-many', tgt: 'crow-foot-zero-one', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="28" y1="10" x2="90" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <line x1="78" y1="4" x2="78" y2="16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 15, label: '0..N : 1..N', desc: 'Optional-many to Mandatory-many', src: 'crow-foot-zero-many', tgt: 'crow-foot-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="28" y1="10" x2="78" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="74" y1="4" x2="74" y2="16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
  { id: 16, label: '0..N : 0..N', desc: 'Optional-many to Optional-many', src: 'crow-foot-zero-many', tgt: 'crow-foot-zero-many', svg: (
    <svg className="w-20 h-5" viewBox="0 0 100 20">
      <line x1="28" y1="10" x2="72" y2="10" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="32" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 16 4 L 23 10 L 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="68" cy="10" r="2.5" fill="#0b0b0f" stroke="currentColor" strokeWidth="1.5" />
      <path d="M 84 4 L 77 10 L 84 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )},
];

const TABLE_WIDTH = 424;
const ROW_HEIGHT = 40;
const HEADER_HEIGHT = 47; // 1px card top border + 46px header height
const ROW_MID = 20;
const BUMP = 40;

// =========================================================
// Precise Path Routing Generators
// =========================================================

function calcHandleCoords(nodePos: { x: number; y: number }, colIndex: number, isLeft: boolean) {
  return {
    x: isLeft ? nodePos.x : nodePos.x + TABLE_WIDTH,
    y: nodePos.y + HEADER_HEIGHT + (colIndex >= 0 ? colIndex * ROW_HEIGHT + ROW_MID : 20),
  };
}

/** 1. Straight path */
function buildStraightPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  return `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((p) => `L ${p.x} ${p.y}`).join(' ');
}

/** 2. Bezier Curve path */
function buildBezierPath(
  sCoords: { x: number; y: number },
  tCoords: { x: number; y: number },
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  wps: Waypoint[] = []
): string {
  const pts = [sCoords, ...wps, tCoords];
  if (pts.length === 2) {
    const s = pts[0];
    const t = pts[1];
    const dx = Math.max(Math.abs(t.x - s.x) * 0.5, 45);
    const c1 = { x: isSourceLeft ? s.x - dx : s.x + dx, y: s.y };
    const c2 = { x: isTargetLeft ? t.x - dx : t.x + dx, y: t.y };
    return `M ${s.x} ${s.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${t.x} ${t.y}`;
  }

  // Multi-point smooth bezier spline through all waypoints
  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = i > 0 ? pts[i - 1] : pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = i < pts.length - 2 ? pts[i + 2] : p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

// Helper to render edge-specific, correctly colored SVG markers/arrowheads
const renderEdgeMarker = (markerName: string, edgeId: string, color: string) => {
  const id = `marker-${markerName}-${edgeId}`;
  switch (markerName) {
    case 'arrow':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="3" refY="5"
          markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 1.5 L 9 5 L 0 8.5 Z" fill={color} />
        </marker>
      );
    case 'filled-arrow':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="3" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 1.5 L 9 5 L 0 8.5 Z" fill={color} stroke={color} strokeWidth="1" />
        </marker>
      );
    case 'hollow-arrow':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="3" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 1.5 L 9 5 L 0 8.5 Z" fill="#09090b" stroke={color} strokeWidth="1.5" />
        </marker>
      );
    case 'double-arrow':
      return (
        <marker id={id} viewBox="0 0 14 10" refX="4" refY="5"
          markerWidth="6" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 1 1.5 L 7 5 L 1 8.5 M 7 1.5 L 13 5 L 7 8.5" fill="none" stroke={color} strokeWidth="1.8" />
        </marker>
      );
    case 'reverse-arrow':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="3" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 9 1.5 L 0 5 L 9 8.5" fill="none" stroke={color} strokeWidth="1.8" />
        </marker>
      );
    case 'filled-circle':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4" markerHeight="4" orient="auto-start-reverse" markerUnits="strokeWidth">
          <circle cx="5" cy="5" r="3.5" fill={color} />
        </marker>
      );
    case 'hollow-circle':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4" markerHeight="4" orient="auto-start-reverse" markerUnits="strokeWidth">
          <circle cx="5" cy="5" r="3.2" fill="#09090b" stroke={color} strokeWidth="1.6" />
        </marker>
      );
    case 'filled-diamond':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 5 L 5 1.5 L 10 5 L 5 8.5 Z" fill={color} />
        </marker>
      );
    case 'hollow-diamond':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 5 L 5 1.5 L 10 5 L 5 8.5 Z" fill="#09090b" stroke={color} strokeWidth="1.5" />
        </marker>
      );
    case 'square-filled':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <rect x="1.5" y="1.5" width="7" height="7" fill={color} />
        </marker>
      );
    case 'square-hollow':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <rect x="1.5" y="1.5" width="7" height="7" fill="#09090b" stroke={color} strokeWidth="1.5" />
        </marker>
      );
    case 'crow-foot-one':
      return (
        <marker id={id} viewBox="-1 -1 14 12" refX="12" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 5 L 12 5 M 4 0 L 4 10 M 9 0 L 9 10" stroke={color} strokeWidth="1.6" fill="none" />
        </marker>
      );
    case 'crow-foot-many':
      return (
        <marker id={id} viewBox="-1 -1 14 12" refX="12" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 5 L 12 5 M 7 0 L 7 10 M 12 0 L 7 5 L 12 10" stroke={color} strokeWidth="1.6" fill="none" />
        </marker>
      );
    case 'crow-foot-many-plain':
      return (
        <marker id={id} viewBox="-1 -1 14 12" refX="12" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 0 5 L 12 5 M 12 0 L 7 5 L 12 10" stroke={color} strokeWidth="1.6" fill="none" />
        </marker>
      );
    case 'crow-foot-zero-one':
      return (
        <marker id={id} viewBox="-1 -1 18 12" refX="16" refY="5"
          markerWidth="6" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 4 5 L 16 5 M 11 0 L 11 10" stroke={color} strokeWidth="1.6" fill="none" />
          <circle cx="2" cy="5" r="2" stroke={color} strokeWidth="1.6" fill="#09090b" />
        </marker>
      );
    case 'crow-foot-zero-many':
      return (
        <marker id={id} viewBox="-1 -1 18 12" refX="16" refY="5"
          markerWidth="6" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 4 5 L 16 5 M 12 0 L 7 5 L 12 10" stroke={color} strokeWidth="1.6" fill="none" />
          <circle cx="2" cy="5" r="2" stroke={color} strokeWidth="1.6" fill="#09090b" />
        </marker>
      );
    case 'uml-generalization':
      return (
        <marker id={id} viewBox="0 0 12 12" refX="11" refY="6"
          markerWidth="6" markerHeight="6" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 1 1 L 11 6 L 1 11 Z" fill="#09090b" stroke={color} strokeWidth="1.5" />
        </marker>
      );
    case 'uml-composition':
      return (
        <marker id={id} viewBox="0 0 16 12" refX="15" refY="6"
          markerWidth="6" markerHeight="6" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 2 6 L 8 2 L 14 6 L 8 10 Z" fill={color} stroke={color} strokeWidth="1.2" />
        </marker>
      );
    case 'uml-aggregation':
      return (
        <marker id={id} viewBox="0 0 16 12" refX="15" refY="6"
          markerWidth="6" markerHeight="6" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 2 6 L 8 2 L 14 6 L 8 10 Z" fill="#09090b" stroke={color} strokeWidth="1.5" />
        </marker>
      );
    case 'uml-association':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="9" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M 2 2 L 9 5 L 2 8" fill="none" stroke={color} strokeWidth="1.8" />
        </marker>
      );
    case 'cross':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <line x1="2" y1="2" x2="8" y2="8" stroke={color} strokeWidth="1.8" />
          <line x1="8" y1="2" x2="2" y2="8" stroke={color} strokeWidth="1.8" />
        </marker>
      );
    case 'cross-in-circle':
      return (
        <marker id={id} viewBox="0 0 12 12" refX="10" refY="6"
          markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <circle cx="6" cy="6" r="4.5" fill="#09090b" stroke={color} strokeWidth="1.2" />
          <line x1="2" y1="6" x2="10" y2="6" stroke={color} strokeWidth="1.0" />
          <line x1="6" y1="2" x2="6" y2="10" stroke={color} strokeWidth="1.0" />
        </marker>
      );
    case 'double-line-marker':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <line x1="3" y1="1" x2="3" y2="9" stroke={color} strokeWidth="1.8" />
          <line x1="7" y1="1" x2="7" y2="9" stroke={color} strokeWidth="1.8" />
        </marker>
      );
    case 'crow-foot-one-only':
      return (
        <marker id={id} viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse" markerUnits="strokeWidth">
          <line x1="5" y1="1" x2="5" y2="9" stroke={color} strokeWidth="1.8" />
        </marker>
      );
    default:
      return null;
  }
};

// Helper to round corners of any sequence of coordinates
function buildRoundedPath(pts: { x: number; y: number }[], borderRadius: number = 12): string {
  if (pts.length < 2) return '';
  if (pts.length === 2) {
    const s = pts[0];
    const t = pts[1];
    const midX = (s.x + t.x) / 2;
    return buildRoundedPath([s, { x: midX, y: s.y }, { x: midX, y: t.y }, t], borderRadius);
  }

  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);

    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);

    if (len1 === 0 || len2 === 0) {
      path += ` L ${curr.x} ${curr.y}`;
      continue;
    }

    const r = Math.min(borderRadius, len1 / 2, len2 / 2);

    const pStart = {
      x: curr.x - (dx1 / len1) * r,
      y: curr.y - (dy1 / len1) * r,
    };

    const pEnd = {
      x: curr.x + (dx2 / len2) * r,
      y: curr.y + (dy2 / len2) * r,
    };

    path += ` L ${pStart.x} ${pStart.y} Q ${curr.x} ${curr.y} ${pEnd.x} ${pEnd.y}`;
  }

  path += ` L ${pts[pts.length - 1].x} ${pts[pts.length - 1].y}`;
  return path;
}

/** 3. SmoothStep (Rounded 90° Orthogonal) */
function buildSmoothStepPath(
  sCoords: { x: number; y: number },
  tCoords: { x: number; y: number },
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  wps: Waypoint[] = [],
  borderRadius: number = 12
): string {
  const pts = [sCoords, ...wps, tCoords];
  if (pts.length === 2) {
    const sX = sCoords.x + (isSourceLeft ? -30 : 30);
    const tX = tCoords.x + (isTargetLeft ? -30 : 30);
    const midY = (sCoords.y + tCoords.y) / 2;
    return buildRoundedPath([
      sCoords,
      { x: sX, y: sCoords.y },
      { x: sX, y: midY },
      { x: tX, y: midY },
      { x: tX, y: tCoords.y },
      tCoords
    ], borderRadius);
  }

  // Expand waypoints to orthogonal segments respecting port directions
  const expandedPts: { x: number; y: number }[] = [sCoords];
  
  // First segment (from source to first waypoint)
  const firstX = sCoords.x + (isSourceLeft ? -30 : 30);
  const firstWp = pts[1];
  expandedPts.push({ x: firstX, y: sCoords.y });
  expandedPts.push({ x: firstX, y: firstWp.y });

  // Intermediate segments (between waypoints)
  for (let i = 1; i < pts.length - 2; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const midX = (p1.x + p2.x) / 2;
    expandedPts.push({ x: midX, y: p1.y });
    expandedPts.push({ x: midX, y: p2.y });
  }

  // Last segment (from last waypoint to target)
  const lastWp = pts[pts.length - 2];
  const lastX = tCoords.x + (isTargetLeft ? -30 : 30);
  expandedPts.push({ x: lastX, y: lastWp.y });
  expandedPts.push({ x: lastX, y: tCoords.y });
  expandedPts.push(tCoords);

  return buildRoundedPath(expandedPts, borderRadius);
}

/** 4. Step (Sharp 90° Orthogonal) */
function buildStepPath(
  sCoords: { x: number; y: number },
  tCoords: { x: number; y: number },
  wps: Waypoint[] = []
): string {
  const pts = [sCoords, ...wps, tCoords];
  if (pts.length === 2) {
    const midX = (sCoords.x + tCoords.x) / 2;
    return `M ${sCoords.x} ${sCoords.y} L ${midX} ${sCoords.y} L ${midX} ${tCoords.y} L ${tCoords.x} ${tCoords.y}`;
  }
  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const midX = (p1.x + p2.x) / 2;
    path += ` L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
  }
  return path;
}

/** Helper to draw a semi-circular loop bridge for step-loop routing */
function drawLoopSegment(x1: number, y1: number, x2: number, y2: number): string {
  if (Math.abs(y2 - y1) < 1) {
    const len = x2 - x1;
    if (Math.abs(len) > 24) {
      const midX = x1 + len / 2;
      const r = 6;
      const dirX = len > 0 ? 1 : -1;
      return ` L ${midX - r * dirX} ${y1} A ${r} ${r} 0 0 ${dirX > 0 ? 1 : 0} ${midX + r * dirX} ${y1} L ${x2} ${y2}`;
    }
  }
  if (Math.abs(x2 - x1) < 1) {
    const len = y2 - y1;
    if (Math.abs(len) > 24) {
      const midY = y1 + len / 2;
      const r = 6;
      const dirY = len > 0 ? 1 : -1;
      return ` L ${x1} ${midY - r * dirY} A ${r} ${r} 0 0 ${dirY > 0 ? 1 : 0} ${x1} ${midY + r * dirY} L ${x2} ${y2}`;
    }
  }
  return ` L ${x2} ${y2}`;
}

/** 5. Step with loop (Bridge) */
function buildStepLoopPath(
  sCoords: { x: number; y: number },
  tCoords: { x: number; y: number },
  wps: Waypoint[] = []
): string {
  const pts = [sCoords, ...wps, tCoords];
  if (pts.length === 2) {
    const midX = (sCoords.x + tCoords.x) / 2;
    let path = `M ${sCoords.x} ${sCoords.y}`;
    path += drawLoopSegment(sCoords.x, sCoords.y, midX, sCoords.y);
    path += drawLoopSegment(midX, sCoords.y, midX, tCoords.y);
    path += drawLoopSegment(midX, tCoords.y, tCoords.x, tCoords.y);
    return path;
  }
  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const midX = (p1.x + p2.x) / 2;
    path += drawLoopSegment(p1.x, p1.y, midX, p1.y);
    path += drawLoopSegment(midX, p1.y, midX, p2.y);
    path += drawLoopSegment(midX, p2.y, p2.x, p2.y);
  }
  return path;
}

/** 6. Zigzag / Lightning style */
function buildZigzagPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let j = 0; j < pts.length - 1; j++) {
    const p1 = pts[j];
    const p2 = pts[j + 1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 20) {
      path += ` L ${p2.x} ${p2.y}`;
      continue;
    }
    const stepSize = 12;
    const steps = Math.floor(len / stepSize);
    const ux = dx / len;
    const uy = dy / len;
    const ox = -uy;
    const oy = ux;
    const amp = 5;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const lx = p1.x + t * dx;
      const ly = p1.y + t * dy;
      const disp = i % 2 === 0 ? amp : -amp;
      path += ` L ${lx + disp * ox} ${ly + disp * oy}`;
    }
    path += ` L ${p2.x} ${p2.y}`;
  }
  return path;
}

/** 7. Vertical S-Curve */
function buildSCurvePath(
  sCoords: { x: number; y: number },
  tCoords: { x: number; y: number },
  wps: Waypoint[] = []
): string {
  const pts = [sCoords, ...wps, tCoords];
  if (pts.length === 2) {
    const s = pts[0];
    const t = pts[1];
    const dy = Math.max(Math.abs(t.y - s.y) * 0.5, 45);
    const c1 = { x: s.x, y: s.y + dy };
    const c2 = { x: t.x, y: t.y - dy };
    return `M ${s.x} ${s.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${t.x} ${t.y}`;
  }
  return buildBezierPath(sCoords, tCoords, false, false, wps);
}

function calculatePathString(
  routing: RoutingType = 'smoothstep',
  sCoords: { x: number; y: number },
  tCoords: { x: number; y: number },
  isSourceLeft: boolean,
  isTargetLeft: boolean,
  wps: Waypoint[] = [],
  borderRadius: number = 12
): string {
  switch (routing) {
    case 'bezier':
      return buildBezierPath(sCoords, tCoords, isSourceLeft, isTargetLeft, wps);
    case 'step':
      return buildStepPath(sCoords, tCoords, wps);
    case 'step-loop':
      return buildStepLoopPath(sCoords, tCoords, wps);
    case 'zigzag':
      return buildZigzagPath([sCoords, ...wps, tCoords]);
    case 'scurve':
      return buildSCurvePath(sCoords, tCoords, wps);
    case 'straight':
      return buildStraightPath([sCoords, ...wps, tCoords]);
    case 'smoothstep':
    default:
      return buildSmoothStepPath(sCoords, tCoords, isSourceLeft, isTargetLeft, wps, borderRadius);
  }
}

// =========================================================
// Connecting Mode Interface
// =========================================================

interface ConnectingState {
  sourceNodeId: string;
  sourceColumnId: string;
  isLeft: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  targetNodeId?: string;
  targetColumnId?: string;
  targetIsLeft?: boolean;
}

export default function CustomDiagramCanvas({
  nodes,
  edges,
  setNodes,
  setEdges,
  setSelectedEdge,
  selectedEdge,
  showConfirm,
}: CustomDiagramCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const [zoom, setZoom] = useState(1.0);
  const zoomRef = useRef(1.0);
  const [pan, setPan] = useState({ x: 120, y: 80 });
  const panRef = useRef({ x: 120, y: 80 });

  const [copiedNodeId, setCopiedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [activeTypeDropdown, setActiveTypeDropdown] = useState<{ tableId: string; colId: string } | null>(null);
  const [activeEdgeToolbarTab, setActiveEdgeToolbarTab] = useState<'line' | 'markers' | null>(null);
  const [activeEdgeMarkerSelect, setActiveEdgeMarkerSelect] = useState<'presets' | 'source' | 'target' | null>(null);
  const [tableNameInput, setTableNameInput] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);

  // Connecting state
  const [connecting, setConnecting] = useState<ConnectingState | null>(null);
  const connectingRef = useRef<ConnectingState | null>(null);
  const connectingPreviewRef = useRef<SVGPathElement | null>(null);

  // Waypoints selection
  const [selectedWaypoint, setSelectedWaypoint] = useState<{ edgeId: string; waypointId: string } | null>(null);
  const selectedWaypointRef = useRef<{ edgeId: string; waypointId: string } | null>(null);
  useEffect(() => { selectedWaypointRef.current = selectedWaypoint; }, [selectedWaypoint]);

  // Keep refs in sync
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const selectedEdgeRef = useRef(selectedEdge);
  const nodeElemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { panRef.current = pan; }, [pan]);
  useEffect(() => { nodesRef.current = nodes; }, [nodes]);
  useEffect(() => { edgesRef.current = edges; }, [edges]);
  useEffect(() => { selectedEdgeRef.current = selectedEdge; }, [selectedEdge]);
  useEffect(() => { connectingRef.current = connecting; }, [connecting]);

  // Update connection data helper
  const updateEdgeData = (fields: Partial<EdgeRelationData>) => {
    const activeEdge = selectedEdgeRef.current;
    if (!activeEdge) return;
    const newEdges = edgesRef.current.map((e) => {
      if (e.id !== activeEdge.id) return e;
      return { ...e, data: { ...(e.data || {}), ...fields } };
    });
    setEdges(newEdges as any);
    setSelectedEdge({ ...activeEdge, data: { ...(activeEdge.data || {}), ...fields } } as any);
  };

  // Reset popover when edge is deselected
  useEffect(() => {
    if (!selectedEdge) {
      setActiveEdgeToolbarTab(null);
      setActiveEdgeMarkerSelect(null);
    }
  }, [selectedEdge]);

  // History for Undo/Redo
  const historyPastRef = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const historyFutureRef = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);

  const pushToHistory = useCallback((currentNodes: Node[] = nodesRef.current, currentEdges: Edge[] = edgesRef.current) => {
    historyPastRef.current.push({
      nodes: JSON.parse(JSON.stringify(currentNodes)),
      edges: JSON.parse(JSON.stringify(currentEdges)),
    });
    if (historyPastRef.current.length > 35) historyPastRef.current.shift();
    historyFutureRef.current = [];
  }, []);

  const handleUndo = useCallback(() => {
    const past = historyPastRef.current;
    if (past.length === 0) return;
    const previous = past.pop()!;
    historyFutureRef.current.push({
      nodes: JSON.parse(JSON.stringify(nodesRef.current)),
      edges: JSON.parse(JSON.stringify(edgesRef.current)),
    });
    setNodes(previous.nodes);
    setEdges(previous.edges);
    setSelectedEdge(null);
    setSelectedWaypoint(null);
  }, [setNodes, setEdges, setSelectedEdge]);

  const getEdgeMidpoint = (edge: Edge) => {
    const edgeData = (edge.data || {}) as EdgeRelationData;
    const sourceNode = nodesRef.current.find((n) => n.id === edge.source);
    const targetNode = nodesRef.current.find((n) => n.id === edge.target);
    if (!sourceNode || !targetNode) return { x: 0, y: 0 };

    const isSourceLeft = edge.sourceHandle?.includes('-left') ?? false;
    const isTargetLeft = edge.targetHandle?.includes('-left') ?? false;
    const start = getHandleCoords(edge.source, edgeData.sourceColumnId, isSourceLeft);
    const end = getHandleCoords(edge.target, edgeData.targetColumnId, isTargetLeft);

    const wps = edgeData.waypoints || [];
    if (wps.length > 0) {
      const midIdx = Math.floor(wps.length / 2);
      return { x: wps[midIdx].x, y: wps[midIdx].y };
    }

    return {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
    };
  };

  const handleRedo = useCallback(() => {
    const future = historyFutureRef.current;
    if (future.length === 0) return;
    const next = future.pop()!;
    historyPastRef.current.push({
      nodes: JSON.parse(JSON.stringify(nodesRef.current)),
      edges: JSON.parse(JSON.stringify(edgesRef.current)),
    });
    setNodes(next.nodes);
    setEdges(next.edges);
    setSelectedEdge(null);
    setSelectedWaypoint(null);
  }, [setNodes, setEdges, setSelectedEdge]);

  // Copy & Paste Table
  const clipboardRef = useRef<TableData | null>(null);
  const handleCopyNode = useCallback(() => {
    const selNode = nodesRef.current.find((n) => n.selected);
    if (selNode) clipboardRef.current = selNode.data as TableData;
  }, []);

  const handlePasteNode = useCallback(() => {
    const clipboard = clipboardRef.current;
    if (!clipboard) return;
    pushToHistory();

    const timestamp = Date.now();
    const newTableId = `tbl_${timestamp}_${Math.random().toString(36).substring(2, 6)}`;
    const newColumns = clipboard.columns.map((col, idx) => ({
      ...col,
      id: `col_${timestamp}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
    }));

    const baseNode = nodesRef.current.find((n) => (n.data as TableData).id === clipboard.id);
    const newPos = baseNode
      ? { x: baseNode.position.x + 35, y: baseNode.position.y + 35 }
      : { x: 120, y: 120 };

    const newTableData: TableData = {
      id: newTableId,
      name: `${clipboard.name}_copy`,
      columns: newColumns,
    };

    const newNode: Node = {
      id: newTableId,
      type: 'databaseTable',
      position: newPos,
      selected: true,
      data: newTableData,
    };

    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
  }, [setNodes, pushToHistory]);

  const handleSelectAll = useCallback(() => {
    setNodes((nds) => nds.map((n) => ({ ...n, selected: true })));
  }, [setNodes]);

  // Handle coordinates lookup
  const getHandleCoords = useCallback((
    nodeId: string,
    colId: string,
    isLeft: boolean,
    overridePos?: { x: number; y: number }
  ) => {
    const node = nodesRef.current.find((n) => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    const pos = overridePos ?? node.position;
    const cols = (node.data as TableData).columns || [];
    const colIdx = cols.findIndex((c) => c.id === colId);
    return calcHandleCoords(pos, colIdx, isLeft);
  }, []);

  // Convert mouse screen coordinates to canvas diagram coordinates
  const canvasCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: Math.round(((localX - panRef.current.x) / zoomRef.current) / 5) * 5,
      y: Math.round(((localY - panRef.current.y) / zoomRef.current) / 5) * 5,
    };
  }, []);

  // =========================================================
  // Smooth Cursor-Centric Zoom & Panning
  // =========================================================
  const zoomAtPoint = useCallback((newZoom: number, clientX?: number, clientY?: number) => {
    const clampedZoom = Math.min(2.5, Math.max(0.3, Math.round(newZoom * 100) / 100));
    const canvas = canvasRef.current;
    if (!canvas) {
      setZoom(clampedZoom);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const curZoom = zoomRef.current;
    const cx = clientX !== undefined ? clientX - rect.left : rect.width / 2;
    const cy = clientY !== undefined ? clientY - rect.top : rect.height / 2;

    const pointOnCanvasX = (cx - panRef.current.x) / curZoom;
    const pointOnCanvasY = (cy - panRef.current.y) / curZoom;

    const nextPanX = cx - pointOnCanvasX * clampedZoom;
    const nextPanY = cy - pointOnCanvasY * clampedZoom;

    setZoom(clampedZoom);
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  }, []);

  // Fit View
  const handleFitView = useCallback(() => {
    if (nodesRef.current.length === 0 || !canvasRef.current) {
      setZoom(1.0);
      setPan({ x: 120, y: 80 });
      return;
    }
    const rect = canvasRef.current.getBoundingClientRect();
    let minX = Infinity; let minY = Infinity;
    let maxX = -Infinity; let maxY = -Infinity;

    nodesRef.current.forEach((n) => {
      const x = n.position.x;
      const y = n.position.y;
      const colCount = (n.data as TableData).columns?.length || 1;
      const h = HEADER_HEIGHT + colCount * ROW_HEIGHT + 45;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + TABLE_WIDTH);
      maxY = Math.max(maxY, y + h);
    });

    const padding = 80;
    const diagramW = maxX - minX + padding * 2;
    const diagramH = maxY - minY + padding * 2;

    const scaleX = rect.width / diagramW;
    const scaleY = rect.height / diagramH;
    const fitScale = Math.min(1.4, Math.max(0.4, Math.min(scaleX, scaleY)));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const nextPanX = rect.width / 2 - centerX * fitScale;
    const nextPanY = rect.height / 2 - centerY * fitScale;

    setZoom(Math.round(fitScale * 100) / 100);
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  }, []);

  // Wheel listener for smooth zoom + trackpad pan
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      // 1. Zoom with Ctrl/Cmd or Pinch
      if (e.ctrlKey || e.metaKey) {
        const zoomDelta = -e.deltaY * 0.003;
        const targetZoom = zoomRef.current * (1 + zoomDelta);
        zoomAtPoint(targetZoom, e.clientX, e.clientY);
      } else {
        // 2. Pan with wheel (Shift for horizontal pan, standard wheel for vertical)
        const dx = e.shiftKey ? -e.deltaY : -e.deltaX;
        const dy = e.shiftKey ? 0 : -e.deltaY;
        setPan((p) => ({
          x: Math.round(p.x + dx),
          y: Math.round(p.y + dy),
        }));
      }
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [zoomAtPoint]);

  // Spacebar toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const tag = (document.activeElement as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          setSpacePressed(true);
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Canvas MouseDown (Panning)
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    const isMiddle = e.button === 1;
    const isRight = e.button === 2;
    const isLeftWithSpace = e.button === 0 && spacePressed;
    const target = e.target as HTMLElement;
    const isCanvasBg = target === canvasRef.current || target.id === 'canvas-scale-layer' || target.tagName === 'svg';

    if (isMiddle || isRight || isLeftWithSpace || (e.button === 0 && isCanvasBg && !connectingRef.current)) {
      if (isMiddle || isRight || isLeftWithSpace) e.preventDefault();

      setIsPanning(true);
      const startPan = { ...panRef.current };
      const startX = e.clientX;
      const startY = e.clientY;
      let latestPanX = startPan.x;
      let latestPanY = startPan.y;

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        latestPanX = startPan.x + dx;
        latestPanY = startPan.y + dy;

        const scaleLayer = document.getElementById('canvas-scale-layer');
        if (scaleLayer) {
          scaleLayer.style.transform = `translate(${latestPanX}px, ${latestPanY}px) scale(${zoomRef.current})`;
        }
      };

      const onUp = () => {
        setIsPanning(false);
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        setPan({ x: latestPanX, y: latestPanY });
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => e.preventDefault();

  // Canvas Click (Deselect / Cancel)
  const handleCanvasClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const isNode = target.closest('.glass-panel');
    const isControl = target.closest('button') || target.closest('input') || target.closest('select') || target.closest('.nodrag') || target.closest('[data-handle-id]');

    if (!isNode && !isControl) {
      setSelectedEdge(null);
      setActiveEdgeToolbarTab(null);
      setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
      setConnecting(null);
      setSelectedWaypoint(null);
    }
  };

  // =========================================================
  // Connection Wiring System (Drag & Click to Connect)
  // =========================================================
  const updatePreviewPath = useCallback((sx: number, sy: number, ex: number, ey: number, isSrcLeft: boolean, isTgtLeft: boolean) => {
    const preview = connectingPreviewRef.current;
    if (!preview) return;
    const d = calculatePathString('bezier', { x: sx, y: sy }, { x: ex, y: ey }, isSrcLeft, isTgtLeft, []);
    preview.setAttribute('d', d);
  }, []);

  const handleHandleMouseDown = (
    e: React.MouseEvent,
    nodeId: string,
    columnId: string,
    isLeft: boolean
  ) => {
    e.stopPropagation();
    e.preventDefault();

    const startCoords = getHandleCoords(nodeId, columnId, isLeft);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let didMove = false;

    // Check if we are already in click-to-connect mode
    if (connectingRef.current) {
      const mode = connectingRef.current;
      if (mode.sourceNodeId !== nodeId) {
        completeConnection(mode.sourceNodeId, mode.sourceColumnId, mode.isLeft, nodeId, columnId, isLeft);
      }
      setConnecting(null);
      return;
    }

    setConnecting({
      sourceNodeId: nodeId,
      sourceColumnId: columnId,
      isLeft,
      startX: startCoords.x,
      startY: startCoords.y,
      currentX: startCoords.x,
      currentY: startCoords.y,
    });

    let currentTargetDot: HTMLElement | null = null;

    const onPointerMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY);
      if (dist > 4) didMove = true;

      const coords = canvasCoords(ev.clientX, ev.clientY);

      // Magnetic Snapping: check if hovering over another handle dot
      const elUnder = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const handleEl = elUnder?.closest('[data-handle-id]') as HTMLElement | null;
      const dotEl = handleEl?.querySelector('.handle-dot') as HTMLElement | null;

      if (handleEl && handleEl.dataset.nodeId !== nodeId && dotEl) {
        if (currentTargetDot && currentTargetDot !== dotEl) {
          currentTargetDot.classList.remove('handle-magnetic-target');
        }
        dotEl.classList.add('handle-magnetic-target');
        currentTargetDot = dotEl;

        const targetNodeId = handleEl.dataset.nodeId!;
        const targetColId = handleEl.dataset.columnId!;
        const targetIsLeft = handleEl.dataset.side === 'left';
        const targetCoords = getHandleCoords(targetNodeId, targetColId, targetIsLeft);

        updatePreviewPath(startCoords.x, startCoords.y, targetCoords.x, targetCoords.y, isLeft, targetIsLeft);
      } else {
        if (currentTargetDot) {
          currentTargetDot.classList.remove('handle-magnetic-target');
          currentTargetDot = null;
        }
        updatePreviewPath(startCoords.x, startCoords.y, coords.x, coords.y, isLeft, !isLeft);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);

      if (currentTargetDot) {
        currentTargetDot.classList.remove('handle-magnetic-target');
      }

      if (didMove) {
        // Drag-to-connect finished
        const elUnder = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        const handleEl = elUnder?.closest('[data-handle-id]') as HTMLElement | null;

        if (handleEl && handleEl.dataset.nodeId !== nodeId) {
          const targetNodeId = handleEl.dataset.nodeId!;
          const targetColId = handleEl.dataset.columnId!;
          const targetIsLeft = handleEl.dataset.side === 'left';
          completeConnection(nodeId, columnId, isLeft, targetNodeId, targetColId, targetIsLeft);
        }
        setConnecting(null);
      } else {
        // Did not drag -> switch to click-to-connect mode!
      }
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
  };

  // Click-to-connect mouse tracking
  useEffect(() => {
    if (!connecting) return;
    let currentHoverDot: HTMLElement | null = null;

    const onMove = (ev: PointerEvent) => {
      const mode = connectingRef.current;
      if (!mode) return;
      const coords = canvasCoords(ev.clientX, ev.clientY);

      const elUnder = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const handleEl = elUnder?.closest('[data-handle-id]') as HTMLElement | null;
      const dotEl = handleEl?.querySelector('.handle-dot') as HTMLElement | null;

      if (handleEl && handleEl.dataset.nodeId !== mode.sourceNodeId && dotEl) {
        if (currentHoverDot && currentHoverDot !== dotEl) {
          currentHoverDot.classList.remove('handle-magnetic-target');
        }
        dotEl.classList.add('handle-magnetic-target');
        currentHoverDot = dotEl;

        const targetNodeId = handleEl.dataset.nodeId!;
        const targetColId = handleEl.dataset.columnId!;
        const targetIsLeft = handleEl.dataset.side === 'left';
        const targetCoords = getHandleCoords(targetNodeId, targetColId, targetIsLeft);
        updatePreviewPath(mode.startX, mode.startY, targetCoords.x, targetCoords.y, mode.isLeft, targetIsLeft);
      } else {
        if (currentHoverDot) {
          currentHoverDot.classList.remove('handle-magnetic-target');
          currentHoverDot = null;
        }
        updatePreviewPath(mode.startX, mode.startY, coords.x, coords.y, mode.isLeft, !mode.isLeft);
      }
    };

    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (currentHoverDot) {
        currentHoverDot.classList.remove('handle-magnetic-target');
      }
    };
  }, [connecting, canvasCoords, getHandleCoords, updatePreviewPath]);

  const completeConnection = (
    sourceNodeId: string,
    sourceColId: string,
    isSourceLeft: boolean,
    targetNodeId: string,
    targetColId: string,
    isTargetLeft: boolean
  ) => {
    const srcHandle = isSourceLeft ? `${sourceColId}-left` : `${sourceColId}-right`;
    const tgtHandle = isTargetLeft ? `${targetColId}-left` : `${targetColId}-right`;

    const mode = connectingRef.current;
    if (mode && mode.reconnectingEdgeId) {
      pushToHistory();
      setEdges((eds) =>
        eds.map((ed) => {
          if (ed.id !== mode.reconnectingEdgeId) return ed;
          if (mode.reconnectingSide === 'source') {
            return {
              ...ed,
              source: targetNodeId,
              sourceHandle: tgtHandle,
              data: {
                ...(ed.data || {}),
                sourceColumnId: targetColId
              }
            };
          } else {
            return {
              ...ed,
              target: targetNodeId,
              targetHandle: tgtHandle,
              data: {
                ...(ed.data || {}),
                targetColumnId: targetColId
              }
            };
          }
        })
      );
      
      // Update PK/FK on target column
      setNodes((prevNodes) =>
        prevNodes.map((n) => {
          if (n.id !== targetNodeId) return n;
          const d = n.data as TableData;
          const newCols = d.columns.map((col) => {
            if (col.id !== targetColId) return col;
            return { ...col, isFK: true, isPK: false, isAI: false };
          });
          return { ...n, data: { ...d, columns: newCols } };
        })
      );
      return;
    }

    const newEdge: Edge = {
      id: `edge_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      source: sourceNodeId,
      target: targetNodeId,
      sourceHandle: srcHandle,
      targetHandle: tgtHandle,
      type: 'relationEdge',
      selected: true,
      data: {
        waypoints: [],
        sourceMarker: 'none',
        targetMarker: 'arrow',
        lineStyle: 'solid',
        routing: 'smoothstep',
        strokeWidth: 2.5,
        sourceColumnId: sourceColId,
        targetColumnId: targetColId,
      } as EdgeRelationData,
    };

    pushToHistory();
    setEdges((eds) => [...eds, newEdge]);
    setSelectedEdge(newEdge as Edge<EdgeRelationData>);

    // Toggle PK off and set FK on target column
    setNodes((prevNodes) =>
      prevNodes.map((n) => {
        if (n.id !== targetNodeId) return n;
        const d = n.data as TableData;
        const newCols = d.columns.map((col) => {
          if (col.id !== targetColId) return col;
          return { ...col, isFK: true, isPK: false, isAI: false };
        });
        return { ...n, data: { ...d, columns: newCols } };
      })
    );

    const srcNode = nodesRef.current.find((n) => n.id === sourceNodeId);
    const tgtNode = nodesRef.current.find((n) => n.id === targetNodeId);
    const srcCol = (srcNode?.data as TableData)?.columns?.find((c) => c.id === sourceColId);
    const tgtCol = (tgtNode?.data as TableData)?.columns?.find((c) => c.id === targetColId);
    const srcLabel = srcNode ? `${(srcNode.data as TableData).name}.${srcCol?.name || ''}` : 'Source';
    const tgtLabel = tgtNode ? `${(tgtNode.data as TableData).name}.${tgtCol?.name || ''}` : 'Target';

    toast.success(`สร้างความสัมพันธ์: ${srcLabel} ↔ ${tgtLabel}`, 'เชื่อมต่อสำเร็จ');
  };

  // Reconnection Pointer Drag Handler
  const handleReconnectMouseDown = (
    e: React.MouseEvent,
    edge: Edge,
    side: 'source' | 'target'
  ) => {
    e.stopPropagation();
    e.preventDefault();

    const edgeData = (edge.data || {}) as EdgeRelationData;
    const isSourceLeft = edge.sourceHandle?.includes('-left') ?? false;
    const isTargetLeft = edge.targetHandle?.includes('-left') ?? false;

    // The fixed side is the opposite of the side we are reconnecting
    const fixedNodeId = side === 'source' ? edge.target : edge.source;
    const fixedColId = side === 'source' ? edgeData.targetColumnId : edgeData.sourceColumnId;
    const fixedIsLeft = side === 'source' ? isTargetLeft : isSourceLeft;

    const fixedCoords = getHandleCoords(fixedNodeId, fixedColId, fixedIsLeft);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let didMove = false;

    setConnecting({
      sourceNodeId: fixedNodeId,
      sourceColumnId: fixedColId,
      isLeft: fixedIsLeft,
      startX: fixedCoords.x,
      startY: fixedCoords.y,
      currentX: fixedCoords.x,
      currentY: fixedCoords.y,
      reconnectingEdgeId: edge.id,
      reconnectingSide: side
    });

    let currentTargetDot: HTMLElement | null = null;

    const onPointerMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY);
      if (dist > 4) didMove = true;

      const coords = canvasCoords(ev.clientX, ev.clientY);

      // Magnetic Snapping
      const elUnder = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const handleEl = elUnder?.closest('[data-handle-id]') as HTMLElement | null;
      const dotEl = handleEl?.querySelector('.handle-dot') as HTMLElement | null;

      if (handleEl && handleEl.dataset.nodeId !== fixedNodeId && dotEl) {
        if (currentTargetDot && currentTargetDot !== dotEl) {
          currentTargetDot.classList.remove('handle-magnetic-target');
        }
        dotEl.classList.add('handle-magnetic-target');
        currentTargetDot = dotEl;

        const targetNodeId = handleEl.dataset.nodeId!;
        const targetColId = handleEl.dataset.columnId!;
        const targetIsLeft = handleEl.dataset.side === 'left';
        const targetCoords = getHandleCoords(targetNodeId, targetColId, targetIsLeft);

        updatePreviewPath(fixedCoords.x, fixedCoords.y, targetCoords.x, targetCoords.y, fixedIsLeft, targetIsLeft);
      } else {
        if (currentTargetDot) {
          currentTargetDot.classList.remove('handle-magnetic-target');
          currentTargetDot = null;
        }
        updatePreviewPath(fixedCoords.x, fixedCoords.y, coords.x, coords.y, fixedIsLeft, !fixedIsLeft);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);

      if (currentTargetDot) {
        currentTargetDot.classList.remove('handle-magnetic-target');
      }

      if (didMove) {
        const elUnder = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        const handleEl = elUnder?.closest('[data-handle-id]') as HTMLElement | null;

        if (handleEl && handleEl.dataset.nodeId !== fixedNodeId) {
          const targetNodeId = handleEl.dataset.nodeId!;
          const targetColId = handleEl.dataset.columnId!;
          const targetIsLeft = handleEl.dataset.side === 'left';
          completeConnection(fixedNodeId, fixedColId, fixedIsLeft, targetNodeId, targetColId, targetIsLeft);
        }
      }
      setConnecting(null);
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
  };

  // Direct Edge Path Update on Node Drag (60fps performance)
  const updateEdgePathsDirect = useCallback((movedNodeId: string, newPos: { x: number; y: number }) => {
    edgesRef.current.forEach((edge) => {
      if (edge.source !== movedNodeId && edge.target !== movedNodeId) return;
      const edgeData = (edge.data || {}) as EdgeRelationData;
      const isSourceLeft = edge.sourceHandle?.includes('-left') ?? false;
      const isTargetLeft = edge.targetHandle?.includes('-left') ?? false;
      const sCoords = getHandleCoords(edge.source, edgeData.sourceColumnId, isSourceLeft,
        edge.source === movedNodeId ? newPos : undefined);
      const tCoords = getHandleCoords(edge.target, edgeData.targetColumnId, isTargetLeft,
        edge.target === movedNodeId ? newPos : undefined);
      const wps = edgeData.waypoints || [];
      const d = calculatePathString(edgeData.routing || 'smoothstep', sCoords, tCoords, isSourceLeft, isTargetLeft, wps);
      const pathEl = document.getElementById(`edge-path-${edge.id}`) as SVGPathElement | null;
      if (pathEl) {
        pathEl.setAttribute('d', d);
        pathEl.setAttribute('stroke-dasharray', '5,5');
      }
      const pathDoubleEl = document.getElementById(`edge-path-double-bg-${edge.id}`) as SVGPathElement | null;
      if (pathDoubleEl) {
        pathDoubleEl.setAttribute('d', d);
        pathDoubleEl.setAttribute('stroke-dasharray', '5,5');
      }
    });
  }, [getHandleCoords]);

  // Node Drag
  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    if (e.button === 1) return;
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'SELECT' ||
      target.tagName === 'BUTTON' ||
      target.closest('.nodrag') ||
      target.closest('[data-handle-id]')
    ) {
      return;
    }
    e.preventDefault();

    const node = nodesRef.current.find((n) => n.id === nodeId);
    if (!node) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const startNodeX = node.position.x;
    const startNodeY = node.position.y;

    setSelectedEdge(null);
    setSelectedWaypoint(null);
    pushToHistory();
    setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === nodeId })));

    const domEl = nodeElemRefs.current.get(nodeId);
    if (domEl) {
      domEl.style.left = '0px';
      domEl.style.top = '0px';
      domEl.style.transform = `translate(${startNodeX}px, ${startNodeY}px)`;
    }

    let latestX = startNodeX;
    let latestY = startNodeY;
    let rafActive = false;

    const onMove = (ev: PointerEvent) => {
      latestX = Math.round((startNodeX + (ev.clientX - startX) / zoomRef.current) / 5) * 5;
      latestY = Math.round((startNodeY + (ev.clientY - startY) / zoomRef.current) / 5) * 5;

      // Smart snapping alignment guides
      const otherNodes = nodesRef.current.filter((n) => n.id !== nodeId);
      let snappedX = false;
      let snappedY = false;

      for (const other of otherNodes) {
        if (Math.abs(latestX - other.position.x) < 3) {
          latestX = other.position.x;
          snappedX = true;
          const lineEl = document.getElementById('guide-line-v');
          if (lineEl) {
            lineEl.setAttribute('x1', String(latestX));
            lineEl.setAttribute('x2', String(latestX));
            lineEl.style.display = 'block';
          }
          break;
        }
      }
      if (!snappedX) {
        const lineEl = document.getElementById('guide-line-v');
        if (lineEl) lineEl.style.display = 'none';
      }

      for (const other of otherNodes) {
        if (Math.abs(latestY - other.position.y) < 3) {
          latestY = other.position.y;
          snappedY = true;
          const lineEl = document.getElementById('guide-line-h');
          if (lineEl) {
            lineEl.setAttribute('y1', String(latestY));
            lineEl.setAttribute('y2', String(latestY));
            lineEl.style.display = 'block';
          }
          break;
        }
      }
      if (!snappedY) {
        const lineEl = document.getElementById('guide-line-h');
        if (lineEl) lineEl.style.display = 'none';
      }

      if (!rafActive) {
        rafActive = true;
        requestAnimationFrame(() => {
          rafActive = false;
          const el = nodeElemRefs.current.get(nodeId);
          if (el) el.style.transform = `translate(${latestX}px, ${latestY}px)`;
          updateEdgePathsDirect(nodeId, { x: latestX, y: latestY });
        });
      }
    };

    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);

      const lineV = document.getElementById('guide-line-v');
      const lineH = document.getElementById('guide-line-h');
      if (lineV) lineV.style.display = 'none';
      if (lineH) lineH.style.display = 'none';

      // Remove dashed preview style from all connected edges on release
      edgesRef.current.forEach((edge) => {
        if (edge.source !== nodeId && edge.target !== nodeId) return;
        const pathEl = document.getElementById(`edge-path-${edge.id}`) as SVGPathElement | null;
        if (pathEl) pathEl.removeAttribute('stroke-dasharray');
        const pathDoubleEl = document.getElementById(`edge-path-double-bg-${edge.id}`) as SVGPathElement | null;
        if (pathDoubleEl) pathDoubleEl.removeAttribute('stroke-dasharray');
      });

      setNodes((nds) =>
        nds.map((n) => (n.id !== nodeId ? n : { ...n, position: { x: latestX, y: latestY } }))
      );
      const el = nodeElemRefs.current.get(nodeId);
      if (el) {
        el.style.transform = '';
        el.style.left = `${latestX}px`;
        el.style.top = `${latestY}px`;
      }
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  };

  // Waypoint Dragging
  const handleWaypointMouseDown = (e: React.MouseEvent, edgeId: string, waypointId: string, index: number) => {
    e.stopPropagation();
    e.preventDefault();
    const edge = edgesRef.current.find((ed) => ed.id === edgeId);
    const wps: Waypoint[] = (edge?.data as any)?.waypoints ?? [];
    const wp = wps[index];
    if (!wp) return;

    pushToHistory();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startWpX = wp.x;
    const startWpY = wp.y;
    let latestX = startWpX;
    let latestY = startWpY;
    let rafActive = false;

    const onMove = (ev: PointerEvent) => {
      latestX = Math.round((startWpX + (ev.clientX - startClientX) / zoomRef.current) / 5) * 5;
      latestY = Math.round((startWpY + (ev.clientY - startClientY) / zoomRef.current) / 5) * 5;

      const curEdge = edgesRef.current.find((ed) => ed.id === edgeId);
      if (!curEdge) return;
      const eData = (curEdge.data || {}) as EdgeRelationData;
      const isSourceLeft = curEdge.sourceHandle?.includes('-left') ?? false;
      const isTargetLeft = curEdge.targetHandle?.includes('-left') ?? false;
      const sCoords = getHandleCoords(curEdge.source, eData.sourceColumnId, isSourceLeft);
      const tCoords = getHandleCoords(curEdge.target, eData.targetColumnId, isTargetLeft);

      if (!rafActive) {
        rafActive = true;
        requestAnimationFrame(() => {
          rafActive = false;
          const newWps = [...(eData.waypoints || [])];
          if (newWps[index]) newWps[index] = { ...newWps[index], x: latestX, y: latestY };
          const d = calculatePathString(eData.routing || 'smoothstep', sCoords, tCoords, isSourceLeft, isTargetLeft, newWps);
          const pathEl = document.getElementById(`edge-path-${edgeId}`) as SVGPathElement | null;
          if (pathEl) pathEl.setAttribute('d', d);
          const wpEl = document.getElementById(`wp-handle-${waypointId}`) as HTMLElement | null;
          if (wpEl) {
            wpEl.style.left = `${latestX}px`;
            wpEl.style.top = `${latestY}px`;
          }
        });
      }
    };

    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);

      setEdges((eds) =>
        eds.map((ed) => {
          if (ed.id !== edgeId) return ed;
          const newWps = [...((ed.data as any)?.waypoints || [])];
          if (newWps[index]) newWps[index] = { ...newWps[index], x: latestX, y: latestY };
          return { ...ed, data: { ...(ed.data || {}), waypoints: newWps } };
        })
      );
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  };

  // Add Waypoint on Edge Double Click
  const handleEdgeDoubleClick = (e: React.MouseEvent, edge: Edge) => {
    e.stopPropagation();
    const coords = canvasCoords(e.clientX, e.clientY);
    pushToHistory();
    const newWp: Waypoint = { id: `wp_${Date.now()}`, x: coords.x, y: coords.y };
    setEdges((eds) =>
      eds.map((ed) => {
        if (ed.id !== edge.id) return ed;
        const oldWps = (ed.data as any)?.waypoints || [];
        return { ...ed, data: { ...(ed.data || {}), waypoints: [...oldWps, newWp] } };
      })
    );
  };

  // Delete Waypoint on Double Click
  const handleWaypointDoubleClick = (e: React.MouseEvent, edgeId: string, waypointId: string) => {
    e.stopPropagation();
    pushToHistory();
    setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id !== edgeId) return edge;
        const newWps = ((edge.data as any)?.waypoints || []).filter((wp: Waypoint) => wp.id !== waypointId);
        return { ...edge, data: { ...(edge.data || {}), waypoints: newWps } };
      })
    );
  };

  // Midpoint Handle Drag — creates a new waypoint and immediately begins dragging it (draw.io style)
  const handleMidpointMouseDown = (e: React.MouseEvent | React.PointerEvent, edge: Edge, segmentIndex: number, midX: number, midY: number) => {
    e.stopPropagation();
    e.preventDefault();
    pushToHistory();

    const newWpId = `wp_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const oldWps: Waypoint[] = (edge.data as any)?.waypoints || [];
    const newWps = [...oldWps];
    newWps.splice(segmentIndex, 0, { id: newWpId, x: midX, y: midY });

    // Eagerly update ref so drag handlers see the new waypoint immediately
    edgesRef.current = edgesRef.current.map((ed) =>
      ed.id !== edge.id ? ed : { ...ed, data: { ...(ed.data || {}), waypoints: newWps } }
    );
    setEdges(edgesRef.current as any);
    setSelectedWaypoint({ edgeId: edge.id, waypointId: newWpId });

    // Immediately start dragging the new waypoint — no second click needed
    const startClientX = (e as any).clientX;
    const startClientY = (e as any).clientY;
    let latestX = midX;
    let latestY = midY;
    let rafActive = false;

    const onMove = (ev: PointerEvent) => {
      latestX = Math.round((midX + (ev.clientX - startClientX) / zoomRef.current) / 5) * 5;
      latestY = Math.round((midY + (ev.clientY - startClientY) / zoomRef.current) / 5) * 5;

      const curEdge = edgesRef.current.find((ed) => ed.id === edge.id);
      if (!curEdge) return;
      const eData = (curEdge.data || {}) as EdgeRelationData;
      const isSourceLeft = curEdge.sourceHandle?.includes('-left') ?? false;
      const isTargetLeft = curEdge.targetHandle?.includes('-left') ?? false;
      const sCoords = getHandleCoords(curEdge.source, eData.sourceColumnId, isSourceLeft);
      const tCoords = getHandleCoords(curEdge.target, eData.targetColumnId, isTargetLeft);

      if (!rafActive) {
        rafActive = true;
        requestAnimationFrame(() => {
          rafActive = false;
          const liveWps = [...(eData.waypoints || [])];
          const idx = liveWps.findIndex((wp) => wp.id === newWpId);
          if (idx >= 0) liveWps[idx] = { ...liveWps[idx], x: latestX, y: latestY };
          const d = calculatePathString(eData.routing || 'smoothstep', sCoords, tCoords, isSourceLeft, isTargetLeft, liveWps);
          const pathEl = document.getElementById(`edge-path-${edge.id}`) as SVGPathElement | null;
          if (pathEl) pathEl.setAttribute('d', d);
          const wpEl = document.getElementById(`wp-handle-${newWpId}`) as HTMLElement | null;
          if (wpEl) { wpEl.style.left = `${latestX}px`; wpEl.style.top = `${latestY}px`; }
        });
      }
    };

    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      setEdges((eds) =>
        eds.map((ed) => {
          if (ed.id !== edge.id) return ed;
          const wps = [...((ed.data as any)?.waypoints || [])];
          const idx = wps.findIndex((wp: Waypoint) => wp.id === newWpId);
          if (idx >= 0) wps[idx] = { ...wps[idx], x: latestX, y: latestY };
          return { ...ed, data: { ...(ed.data || {}), waypoints: wps } };
        })
      );
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  };

  // Handles segment dragging (left click) or corner creation (middle click)
  const handleSegmentMouseDownOrMiddleClick = (
    e: React.MouseEvent,
    edge: Edge,
    segmentIndex: number,
    dragType: 'horizontal' | 'vertical'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (e.button === 1) {
      // Get exact canvas coordinates of the click, so they can add a bend anywhere!
      const coords = canvasCoords(e.clientX, e.clientY);
      handleMidpointMouseDown(e as any, edge, segmentIndex, coords.x, coords.y);
    } else if (e.button === 0) {
      // Left click -> Drag the segment
      handleEdgeSegmentMouseDown(e, edge, segmentIndex, dragType);
    }
  };

  // Segment Drag Handler
  const handleEdgeSegmentMouseDown = (
    e: React.MouseEvent,
    edge: Edge,
    segmentIndex: number, // index j of the orthogonal segment in expandedPts
    dragType: 'horizontal' | 'vertical'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    pushToHistory();

    const edgeId = edge.id;
    const startClientX = e.clientX;
    const startClientY = e.clientY;

    const initialEdge = edgesRef.current.find((ed) => ed.id === edgeId);
    if (!initialEdge) return;

    const initialWps = [...((initialEdge.data as any)?.waypoints || [])];
    const isSourceLeft = initialEdge.sourceHandle?.includes('-left') ?? false;
    const isTargetLeft = initialEdge.targetHandle?.includes('-left') ?? false;

    const eDataInit = (initialEdge.data || {}) as EdgeRelationData;
    const rawStart = getHandleCoords(initialEdge.source, eDataInit.sourceColumnId, isSourceLeft);
    const rawEnd = getHandleCoords(initialEdge.target, eDataInit.targetColumnId, isTargetLeft);
    const startPt = { x: rawStart.x + (isSourceLeft ? -6 : 6), y: rawStart.y };
    const endPt   = { x: rawEnd.x   + (isTargetLeft ? -6 : 6), y: rawEnd.y };

    let rafActive = false;
    let latestWps = [...initialWps];

    const onMove = (ev: PointerEvent) => {
      const dx = Math.round((ev.clientX - startClientX) / zoomRef.current / 5) * 5;
      const dy = Math.round((ev.clientY - startClientY) / zoomRef.current / 5) * 5;

      const curEdge = edgesRef.current.find((ed) => ed.id === edgeId);
      if (!curEdge) return;
      const eData = (curEdge.data || {}) as EdgeRelationData;

      if (!rafActive) {
        rafActive = true;
        requestAnimationFrame(() => {
          rafActive = false;

          let newWps = [...initialWps];

          // If waypoints are empty, initialize waypoints based on which segment is dragged
          if (newWps.length === 0) {
            const midX = (startPt.x + endPt.x) / 2;
            if (segmentIndex === 0) {
              // Dragging first segment (horizontal) vertically
              const offset = startPt.x + (isSourceLeft ? -40 : 40);
              newWps = [
                { id: `wp_auto_1_${Date.now()}`, x: offset, y: startPt.y },
                { id: `wp_auto_2_${Date.now()}`, x: offset, y: endPt.y }
              ];
            } else if (segmentIndex === 2) {
              // Dragging last segment (horizontal) vertically
              const offset = endPt.x + (isTargetLeft ? -40 : 40);
              newWps = [
                { id: `wp_auto_1_${Date.now()}`, x: offset, y: startPt.y },
                { id: `wp_auto_2_${Date.now()}`, x: offset, y: endPt.y }
              ];
            } else {
              // Dragging middle vertical segment (segmentIndex === 1) horizontally
              newWps = [
                { id: `wp_auto_1_${Date.now()}`, x: midX, y: startPt.y },
                { id: `wp_auto_2_${Date.now()}`, x: midX, y: endPt.y }
              ];
            }
          }

          const pts = [startPt, ...newWps, endPt];

          const updateWp = (wpIndexInPts: number, coords: { x?: number; y?: number }) => {
            const wpIdx = wpIndexInPts - 1;
            if (wpIdx >= 0 && wpIdx < newWps.length) {
              newWps[wpIdx] = {
                ...newWps[wpIdx],
                ...(coords.x !== undefined ? { x: Math.round(coords.x / 5) * 5 } : {}),
                ...(coords.y !== undefined ? { y: Math.round(coords.y / 5) * 5 } : {})
              };
            }
          };

          // If straight routing
          if (eData.routing === 'straight') {
            const k = segmentIndex;
            const p1IsWp = k > 0;
            const p2IsWp = k + 1 < pts.length - 1;
            if (p1IsWp) updateWp(k, { x: pts[k].x + dx, y: pts[k].y + dy });
            if (p2IsWp) updateWp(k + 1, { x: pts[k + 1].x + dx, y: pts[k + 1].y + dy });
          } else {
            // Step or SmoothStep routing
            if (dragType === 'horizontal') {
              // Dragging a horizontal segment (even index segmentIndex) vertically
              const k = segmentIndex / 2;
              const targetIdx = segmentIndex === 0 ? 1 : k;
              updateWp(targetIdx, { y: pts[targetIdx].y + dy });
              if (segmentIndex === pts.length - 2) {
                updateWp(pts.length - 2, { y: pts[pts.length - 2].y + dy });
              }
            } else {
              // Dragging a vertical segment (odd index segmentIndex) horizontally
              const k = (segmentIndex - 1) / 2;
              const p1IsWp = k > 0;
              const p2IsWp = k + 1 < pts.length - 1;

              if (p1IsWp && p2IsWp) {
                updateWp(k, { x: pts[k].x + dx });
                updateWp(k + 1, { x: pts[k + 1].x + dx });
              } else if (p1IsWp) {
                updateWp(k, { x: pts[k].x + 2 * dx });
              } else if (p2IsWp) {
                updateWp(k + 1, { x: pts[k + 1].x + 2 * dx });
              }
            }
          }

          latestWps = newWps;

          // Update the separate edge-drag-preview path instead of the original path!
          const d = calculatePathString(eData.routing || 'smoothstep', startPt, endPt, isSourceLeft, isTargetLeft, newWps);
          const previewEl = document.getElementById('edge-drag-preview') as SVGPathElement | null;
          if (previewEl) {
            previewEl.setAttribute('d', d);
            previewEl.style.display = 'block';
            previewEl.setAttribute('stroke', eData.strokeColor || '#818cf8');
          }

          // Update segment middle handles in DOM live during drag
          const nextPts = [startPt, ...newWps, endPt];
          const liveExpandedPts: { x: number; y: number }[] = [startPt];
          for (let i = 0; i < nextPts.length - 1; i++) {
            const p1 = nextPts[i];
            const p2 = nextPts[i + 1];
            const midX = (p1.x + p2.x) / 2;
            liveExpandedPts.push({ x: midX, y: p1.y });
            liveExpandedPts.push({ x: midX, y: p2.y });
          }
          liveExpandedPts.push(endPt);

          for (let j = 0; j < liveExpandedPts.length - 1; j++) {
            const p1 = liveExpandedPts[j];
            const p2 = liveExpandedPts[j + 1];
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            const el = document.getElementById(`seg-mid-${edgeId}-${j}`);
            if (el) {
              el.style.left = `${midX}px`;
              el.style.top = `${midY}px`;
            }
          }

          // Update selected edge popover position live during drag
          let popoverX = (startPt.x + endPt.x) / 2;
          let popoverY = (startPt.y + endPt.y) / 2;
          if (newWps.length > 0) {
            const midIdx = Math.floor(newWps.length / 2);
            popoverX = newWps[midIdx].x;
            popoverY = newWps[midIdx].y;
          }
          const popoverEl = document.getElementById(`selected-edge-popover-${edgeId}`);
          if (popoverEl) {
            popoverEl.style.left = `${popoverX}px`;
            popoverEl.style.top = `${popoverY}px`;
          }
        });
      }
    };

    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);

      // Hide the separate edge drag preview
      const previewEl = document.getElementById('edge-drag-preview') as SVGPathElement | null;
      if (previewEl) {
        previewEl.style.display = 'none';
      }

      setEdges((eds) =>
        eds.map((ed) => {
          if (ed.id !== edgeId) return ed;
          return {
            ...ed,
            data: {
              ...(ed.data || {}),
              waypoints: latestWps,
              routing: 'smoothstep' // Auto smoothstep routing style on release!
            }
          };
        })
      );
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  };

  // =========================================================
  // Table & Column Data Handlers
  // =========================================================
  const handleCopyTableSQL = (table: TableData) => {
    const sql = generateTableSQL(table, edges);
    navigator.clipboard.writeText(sql).then(() => {
      setCopiedNodeId(table.id);
      toast.success(`คัดลอก SQL ตาราง "${table.name}" แล้ว`, 'คัดลอก SQL สำเร็จ');
      setTimeout(() => setCopiedNodeId(null), 2000);
    });
  };

  const handleTrashTable = (tableId: string, tableName: string) => {
    showConfirm(
      'ลบตารางข้อมูล',
      `คุณต้องการลบตาราง "${tableName}" และเส้นเชื่อมสัมพันธ์ทั้งหมดของตารางนี้ใช่หรือไม่?`,
      () => {
        pushToHistory();
        setNodes((nds) => nds.filter((n) => n.id !== tableId));
        setEdges((eds) => eds.filter((e) => e.source !== tableId && e.target !== tableId));
        setSelectedEdge(null);
        toast.info(`ลบตาราง "${tableName}" เรียบร้อยแล้ว`, 'ลบตาราง');
      }
    );
  };

  const updateColumn = (tableId: string, colId: string, fields: Partial<ColumnData>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== tableId) return n;
        const d = n.data as TableData;
        const newCols = d.columns.map((col) => {
          if (col.id !== colId) return col;
          const updated = { ...col, ...fields };
          if (fields.isPK === true) {
            const isLinked = edgesRef.current.some((e) => e.target === tableId && e.data?.targetColumnId === colId);
            if (isLinked) {
              toast.error('ไม่สามารถตั้งค่าคอลัมน์ที่เป็น Foreign Key ให้เป็น Primary Key ได้', 'ไม่สามารถตั้งค่าได้');
              return col;
            }
            updated.isFK = false;
            updated.isNullable = false;
            updated.isAI = col.isAI; // preserve AI if it was there
          }
          if (fields.isFK === true) {
            updated.isPK = false;
            updated.isAI = false;
          }
          if (fields.type && !['INT', 'BIGINT', 'DECIMAL', 'FLOAT', 'DOUBLE'].includes(fields.type)) {
            updated.isAI = false;
          }
          return updated;
        });
        return { ...n, data: { ...d, columns: newCols } };
      })
    );
  };

  const handleAddColumn = (tableId: string) => {
    pushToHistory();
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== tableId) return n;
        const d = n.data as TableData;
        const newCol: ColumnData = {
          id: `col_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: `col_${d.columns.length + 1}`,
          type: 'VARCHAR',
          length: '255',
          isPK: false,
          isFK: false,
          isAI: false,
          isNullable: true,
        };
        return { ...n, data: { ...d, columns: [...d.columns, newCol] } };
      })
    );
  };

  const handleDeleteColumn = (tableId: string, colId: string) => {
    pushToHistory();
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== tableId) return n;
        const d = n.data as TableData;
        return { ...n, data: { ...d, columns: d.columns.filter((c) => c.id !== colId) } };
      })
    );
    setEdges((eds) =>
      eds.filter(
        (edge) =>
          !(
            (edge.source === tableId && edge.data?.sourceColumnId === colId) ||
            (edge.target === tableId && edge.data?.targetColumnId === colId)
          )
      )
    );
  };

  const handleStartEditingName = (nodeId: string, currentName: string) => {
    setEditingNodeId(nodeId);
    setTableNameInput(currentName);
  };

  const handleSaveTableName = (nodeId: string) => {
    setEditingNodeId(null);
    const cleaned = tableNameInput.trim().replace(/\s+/g, '_').toLowerCase();
    if (!cleaned) return;
    setNodes((nds) =>
      nds.map((n) => (n.id !== nodeId ? n : { ...n, data: { ...(n.data as TableData), name: cleaned } }))
    );
  };

  const checkIsFK = (nodeId: string, colId: string) =>
    edges.some((edge) => edge.target === nodeId && edge.data?.targetColumnId === colId);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      const tag = (document.activeElement as HTMLElement)?.tagName;
      const isEditingText = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';

      const code = e.code;
      const key = e.key.toLowerCase();

      // Shortcuts when not actively typing in an input
      if (isCtrl && !isEditingText) {
        if (code === 'KeyZ' || key === 'z' || key === 'ผ') {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
          return;
        }
        if (code === 'KeyY' || key === 'y' || key === 'ํ') {
          e.preventDefault();
          handleRedo();
          return;
        }
        if (code === 'KeyC' || key === 'c' || key === 'แ') {
          e.preventDefault();
          handleCopyNode();
          return;
        }
        if (code === 'KeyV' || key === 'v' || key === 'อ') {
          e.preventDefault();
          handlePasteNode();
          return;
        }
        if (code === 'KeyA' || key === 'a' || key === 'ฟ') {
          e.preventDefault();
          handleSelectAll();
          return;
        }
      }

      if (code === 'Escape' || e.key === 'Escape') {
        setConnecting(null);
        setSelectedWaypoint(null);
        return;
      }

      if (code === 'Delete' || e.key === 'Delete' || code === 'Backspace' || e.key === 'Backspace') {
        if (isEditingText) return;

        const selWp = selectedWaypointRef.current;
        if (selWp) {
          e.preventDefault();
          pushToHistory();
          setEdges((eds) =>
            eds.map((edge) => {
              if (edge.id !== selWp.edgeId) return edge;
              const oldWps = (edge.data as any)?.waypoints || [];
              const newWps = oldWps.filter((wp: Waypoint) => wp.id !== selWp.waypointId);
              return { ...edge, data: { ...(edge.data || {}), waypoints: newWps } };
            })
          );
          setSelectedWaypoint(null);
          return;
        }

        const selectedNode = nodesRef.current.find((n) => n.selected);
        if (selectedNode) {
          e.preventDefault();
          handleTrashTable(selectedNode.id, (selectedNode.data as TableData).name);
          return;
        }

        const sel = selectedEdgeRef.current;
        if (sel) {
          showConfirm(
            'ยืนยันการลบเส้นความสัมพันธ์',
            'คุณต้องการลบเส้นเชื่อมความสัมพันธ์ที่เลือกนี้ใช่หรือไม่?',
            () => {
              pushToHistory();
              setEdges((eds) => eds.filter((edge) => edge.id !== sel.id));
              setSelectedEdge(null);

              // Clear FK tag if no other edges point to this column
              const targetNodeId = sel.target;
              const targetColId = sel.data?.targetColumnId;
              if (targetNodeId && targetColId) {
                const otherEdges = edgesRef.current.filter(
                  (edge) => edge.id !== sel.id && edge.target === targetNodeId && edge.data?.targetColumnId === targetColId
                );
                if (otherEdges.length === 0) {
                  setNodes((prevNodes) =>
                    prevNodes.map((n) => {
                      if (n.id !== targetNodeId) return n;
                      const d = n.data as TableData;
                      const newCols = d.columns.map((col) => {
                        if (col.id !== targetColId) return col;
                        return { ...col, isFK: false };
                      });
                      return { ...n, data: { ...d, columns: newCols } };
                    })
                  );
                }
              }
            }
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    setEdges,
    setNodes,
    setSelectedEdge,
    showConfirm,
    handleUndo,
    handleRedo,
    handleCopyNode,
    handlePasteNode,
    handleSelectAll,
    handleTrashTable,
    pushToHistory,
  ]);

  const midPoint = selectedEdge ? getEdgeMidpoint(selectedEdge) : null;

  return (
    <div
      ref={canvasRef}
      onMouseDown={handleCanvasMouseDown}
      onContextMenu={handleContextMenu}
      onClick={handleCanvasClick}
      className="flex-1 h-full relative bg-zinc-950 select-none overflow-hidden"
      style={{
        backgroundImage: 'radial-gradient(rgba(63, 63, 70, 0.4) 1px, transparent 1px)',
        backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
        cursor: isPanning ? 'grabbing' : spacePressed ? 'grab' : connecting ? 'crosshair' : 'default',
      }}
    >
      {/* Floating HUD: Zoom Controls & Fit View */}
      <div className="absolute top-4 left-4 z-40 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl px-3 py-1.5 shadow-2xl backdrop-blur-md flex items-center gap-2 text-zinc-300 font-mono text-xs select-none">
        <button
          onClick={() => zoomAtPoint(zoom - 0.15)}
          className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-white cursor-pointer active:scale-90 transition-all"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="w-14 text-center font-bold text-zinc-100">{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => zoomAtPoint(zoom + 0.15)}
          className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-white cursor-pointer active:scale-90 transition-all"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-zinc-800" />
        <button
          onClick={() => zoomAtPoint(1.0)}
          className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-white cursor-pointer active:scale-90 transition-all"
          title="Reset Zoom (100%)"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={handleFitView}
          className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-indigo-400 cursor-pointer active:scale-90 transition-all"
          title="Fit Diagram to View"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Connecting Mode Banner */}
      {connecting && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-indigo-950/90 border border-indigo-500/60 rounded-2xl px-5 py-2.5 text-indigo-200 text-xs font-medium shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 select-none">
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-ping" />
          <span>กำลังลากเส้นเชื่อมสัมพันธ์ — ชี้ไปที่จุดคอลัมน์เป้าหมายเพื่อเชื่อมต่อ หรือคลิกที่ว่าง / กด Esc เพื่อยกเลิก</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setConnecting(null);
            }}
            className="ml-2 p-1 rounded-lg bg-indigo-900/60 hover:bg-indigo-800 text-indigo-300 hover:text-white transition-all cursor-pointer"
            title="ยกเลิก (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scale Layer (Transforms without bitmap rasterization blur) */}
      <div
        id="canvas-scale-layer"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          position: 'absolute',
          left: 0,
          top: 0,
          width: '6000px',
          height: '6000px',
          pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        {/* SVG Edges Layer */}
        <svg
          className="absolute inset-0 select-none"
          style={{ width: '6000px', height: '6000px', zIndex: 15, pointerEvents: 'none', overflow: 'visible' }}
        >
          <defs>
            {/* Dynamic Edge Markers tailored with exact edge colors */}
            {edges.map((edge) => {
              const edgeData = (edge.data || {}) as EdgeRelationData;
              const strokeColor = edgeData.strokeColor || '#64748b';
              const strokeColorEnd = edgeData.strokeColorEnd || strokeColor;
              const colorStart = strokeColor;
              const colorEnd = edgeData.isGradient ? strokeColorEnd : strokeColor;

              return (
                <React.Fragment key={`markers-${edge.id}`}>
                  {edgeData.sourceMarker && edgeData.sourceMarker !== 'none' && renderEdgeMarker(edgeData.sourceMarker, edge.id, colorStart)}
                  {edgeData.targetMarker && edgeData.targetMarker !== 'none' && renderEdgeMarker(edgeData.targetMarker, edge.id, colorEnd)}
                </React.Fragment>
              );
            })}

            {/* Dynamic Gradients for Edges */}
            {edges.map((edge) => {
              const edgeData = (edge.data || {}) as EdgeRelationData;
              if (!edgeData.isGradient) return null;

              const sourceNode = nodes.find((n) => n.id === edge.source);
              const targetNode = nodes.find((n) => n.id === edge.target);
              if (!sourceNode || !targetNode) return null;

              const isSourceLeft = edge.sourceHandle?.includes('-left') ?? false;
              const isTargetLeft = edge.targetHandle?.includes('-left') ?? false;
              const rawStart = getHandleCoords(edge.source, edgeData.sourceColumnId, isSourceLeft);
              const rawEnd = getHandleCoords(edge.target, edgeData.targetColumnId, isTargetLeft);
              const startCoords = {
                x: rawStart.x + (isSourceLeft ? -6 : 6),
                y: rawStart.y,
              };
              const endCoords = {
                x: rawEnd.x + (isTargetLeft ? -6 : 6),
                y: rawEnd.y,
              };

              return (
                <linearGradient
                  key={`grad-${edge.id}`}
                  id={`gradient-${edge.id}`}
                  x1={startCoords.x}
                  y1={startCoords.y}
                  x2={endCoords.x}
                  y2={endCoords.y}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={edgeData.strokeColor || '#818cf8'} />
                  <stop offset="100%" stopColor={edgeData.strokeColorEnd || '#f43f5e'} />
                </linearGradient>
              );
            })}
          </defs>

          {/* Edge drag preview path */}
          <path
            id="edge-drag-preview"
            fill="none"
            stroke="#818cf8"
            strokeWidth="2.5"
            strokeDasharray="5,5"
            style={{ display: 'none', pointerEvents: 'none', zIndex: 18 }}
          />

          {/* Render All Edges */}
          {edges.map((edge) => {
            const edgeData = (edge.data || {}) as EdgeRelationData;
            const sourceNode = nodes.find((n) => n.id === edge.source);
            const targetNode = nodes.find((n) => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const isSourceLeft = edge.sourceHandle?.includes('-left') ?? false;
            const isTargetLeft = edge.targetHandle?.includes('-left') ?? false;
            const rawStart = getHandleCoords(edge.source, edgeData.sourceColumnId, isSourceLeft);
            const rawEnd = getHandleCoords(edge.target, edgeData.targetColumnId, isTargetLeft);
            const startCoords = {
              x: rawStart.x + (isSourceLeft ? -6 : 6),
              y: rawStart.y,
            };
            const endCoords = {
              x: rawEnd.x + (isTargetLeft ? -6 : 6),
              y: rawEnd.y,
            };
            const wps = edgeData.waypoints || [];
            const isSelected = selectedEdge?.id === edge.id;
            
            // Set dynamic strokeColor, strokeWidth, and borderRadius
            const strokeColor = edgeData.strokeColor || (isSelected ? '#818cf8' : '#64748b');
            const strokeWidthVal = edgeData.strokeWidth !== undefined ? edgeData.strokeWidth : 2.5;
            const borderRadiusVal = edgeData.borderRadius !== undefined ? edgeData.borderRadius : 12;
            const lineStyle = edgeData.lineStyle || 'solid';
            const routing = edgeData.routing || 'bezier';

            const pathString = calculatePathString(routing, startCoords, endCoords, isSourceLeft, isTargetLeft, wps, borderRadiusVal);
            const pts = [startCoords, ...wps, endCoords];

            const markerStart = edgeData.sourceMarker && edgeData.sourceMarker !== 'none'
              ? `url(#marker-${edgeData.sourceMarker}-${edge.id})`
              : undefined;
            const markerEnd = edgeData.targetMarker && edgeData.targetMarker !== 'none'
              ? `url(#marker-${edgeData.targetMarker}-${edge.id})`
              : undefined;

            return (
              <g key={edge.id} style={{ pointerEvents: 'stroke', color: strokeColor }}>
                {/* Double Line Render Style */}
                {lineStyle === 'double' ? (
                  <>
                    <path
                      id={`edge-path-double-bg-${edge.id}`}
                      d={pathString}
                      fill="none"
                      stroke={edgeData.isGradient ? `url(#gradient-${edge.id})` : "currentColor"}
                      strokeWidth={strokeWidthVal + 2.5}
                      markerStart={markerStart}
                      markerEnd={markerEnd}
                      style={{ cursor: 'pointer', pointerEvents: 'stroke', transition: 'stroke 0.15s, stroke-width 0.15s' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEdge(edge as any);
                      }}
                      onDoubleClick={(e) => handleEdgeDoubleClick(e, edge)}
                    />
                    <path
                      id={`edge-path-${edge.id}`}
                      d={pathString}
                      fill="none"
                      stroke="#09090b"
                      strokeWidth={Math.max(1, strokeWidthVal - 0.5)}
                      style={{ cursor: 'pointer', pointerEvents: 'stroke', transition: 'stroke 0.15s, stroke-width 0.15s' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEdge(edge as any);
                      }}
                      onDoubleClick={(e) => handleEdgeDoubleClick(e, edge)}
                    />
                  </>
                ) : (
                  /* Main Visible Path (Solid, Dashed, Dotted) */
                  <path
                    id={`edge-path-${edge.id}`}
                    d={pathString}
                    fill="none"
                    stroke={edgeData.isGradient ? `url(#gradient-${edge.id})` : "currentColor"}
                    strokeWidth={strokeWidthVal}
                    strokeDasharray={
                      lineStyle === 'dashed' ? '6,4' : lineStyle === 'dotted' ? '2,5' : undefined
                    }
                    strokeLinecap={lineStyle === 'dotted' ? 'round' : undefined}
                    markerStart={markerStart}
                    markerEnd={markerEnd}
                    style={{ cursor: 'pointer', pointerEvents: 'stroke', transition: 'stroke 0.15s, stroke-width 0.15s' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEdge(edge as any);
                    }}
                    onDoubleClick={(e) => handleEdgeDoubleClick(e, edge)}
                  />
                )}
                
                {/* Thick Invisible Hit Area for Easy Clicking & Double-Click */}
                <path
                  d={pathString}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={16}
                  style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedEdge(edge as any);
                  }}
                  onDoubleClick={(e) => handleEdgeDoubleClick(e, edge)}
                />

                {/* Thick Invisible Segment Paths for Hover & Dragging (only for selected edge) */}
                {(() => {
                  if (!isSelected || routing === 'straight') return null;

                  const expandedPts: { x: number; y: number }[] = [startPt];
                  if (pts.length > 2) {
                    const firstX = startPt.x + (isSourceLeft ? -30 : 30);
                    const firstWp = pts[1];
                    expandedPts.push({ x: firstX, y: startPt.y });
                    expandedPts.push({ x: firstX, y: firstWp.y });

                    for (let i = 1; i < pts.length - 2; i++) {
                      const p1 = pts[i];
                      const p2 = pts[i + 1];
                      const midX = (p1.x + p2.x) / 2;
                      expandedPts.push({ x: midX, y: p1.y });
                      expandedPts.push({ x: midX, y: p2.y });
                    }

                    const lastWp = pts[pts.length - 2];
                    const lastX = endPt.x + (isTargetLeft ? -30 : 30);
                    expandedPts.push({ x: lastX, y: lastWp.y });
                    expandedPts.push({ x: lastX, y: endPt.y });
                  } else {
                    const sX = startPt.x + (isSourceLeft ? -30 : 30);
                    const tX = endPt.x + (isTargetLeft ? -30 : 30);
                    const midY = (startPt.y + endPt.y) / 2;
                    expandedPts.push({ x: sX, y: startPt.y });
                    expandedPts.push({ x: sX, y: midY });
                    expandedPts.push({ x: tX, y: midY });
                    expandedPts.push({ x: tX, y: endPt.y });
                  }
                  expandedPts.push(endPt);

                  return expandedPts.slice(0, -1).map((p1, j) => {
                    const p2 = expandedPts[j + 1];
                    const isHorizontal = j % 2 === 0;

                    // Skip fixed segments
                    if (j === 0 || j === expandedPts.length - 2) return null;

                    const pathSeg = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
                    return (
                      <path
                        key={`drag-seg-${edge.id}-${j}`}
                        d={pathSeg}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14}
                        style={{ cursor: isHorizontal ? 'ns-resize' : 'ew-resize', pointerEvents: 'stroke' }}
                        onMouseDown={(e) => handleSegmentMouseDownOrMiddleClick(e, edge, j, isHorizontal ? 'horizontal' : 'vertical')}
                      />
                    );
                  });
                })()}

                {/* Draggable segment for straight lines */}
                {isSelected && routing === 'straight' && pts.map((p, k) => {
                  if (k === pts.length - 1) return null;
                  const p1 = pts[k];
                  const p2 = pts[k + 1];
                  const pathStraight = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
                  return (
                    <path
                      key={`drag-straight-${edge.id}-${k}`}
                      d={pathStraight}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={14}
                      style={{ cursor: 'move', pointerEvents: 'stroke' }}
                      onMouseDown={(e) => handleSegmentMouseDownOrMiddleClick(e, edge, k, 'vertical')}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Real-time Preview Line in Connecting Mode */}
          {connecting && (
            <path
              ref={connectingPreviewRef}
              d={`M ${connecting.startX} ${connecting.startY} L ${connecting.currentX} ${connecting.currentY}`}
              fill="none"
              stroke="#818cf8"
              strokeWidth="2.5"
              strokeDasharray="6,4"
              className="edge-flow-active"
            />
          )}

          {/* Smart Alignment Guides */}
          <line
            id="guide-line-v"
            x1={0}
            y1={0}
            x2={0}
            y2={6000}
            stroke="#f43f5e"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            style={{ display: 'none', pointerEvents: 'none', zIndex: 99 }}
          />
          <line
            id="guide-line-h"
            x1={0}
            y1={0}
            x2={6000}
            y2={0}
            stroke="#f43f5e"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            style={{ display: 'none', pointerEvents: 'none', zIndex: 99 }}
          />
        </svg>

        {/* Waypoint & Segment Midpoint Handles Layer */}
        <div className="absolute inset-0 pointer-events-none" style={{ width: '6000px', height: '6000px', zIndex: 20 }}>
          {edges.map((edge) => {
            if (selectedEdge?.id !== edge.id) return null;
            const edgeData = (edge.data || {}) as EdgeRelationData;
            const routing = edgeData.routing || 'bezier';
            const wps: Waypoint[] = edgeData.waypoints || [];
            const isSourceLeft = edge.sourceHandle?.includes('-left') ?? false;
            const isTargetLeft = edge.targetHandle?.includes('-left') ?? false;
            const rawStart = getHandleCoords(edge.source, edgeData.sourceColumnId, isSourceLeft);
            const rawEnd = getHandleCoords(edge.target, edgeData.targetColumnId, isTargetLeft);
            const startPt = { x: rawStart.x + (isSourceLeft ? -6 : 6), y: rawStart.y };
            const endPt   = { x: rawEnd.x   + (isTargetLeft ? -6 : 6), y: rawEnd.y };
            const allPts  = [startPt, ...wps, endPt];

            // Rebuild expandedPts for step/smoothstep routing matching buildSmoothStepPath
            const expandedPts: { x: number; y: number }[] = [startPt];
            if (routing !== 'straight' && allPts.length > 2) {
              const firstX = startPt.x + (isSourceLeft ? -30 : 30);
              const firstWp = allPts[1];
              expandedPts.push({ x: firstX, y: startPt.y });
              expandedPts.push({ x: firstX, y: firstWp.y });

              for (let i = 1; i < allPts.length - 2; i++) {
                const p1 = allPts[i];
                const p2 = allPts[i + 1];
                const midX = (p1.x + p2.x) / 2;
                expandedPts.push({ x: midX, y: p1.y });
                expandedPts.push({ x: midX, y: p2.y });
              }

              const lastWp = allPts[allPts.length - 2];
              const lastX = endPt.x + (isTargetLeft ? -30 : 30);
              expandedPts.push({ x: lastX, y: lastWp.y });
              expandedPts.push({ x: lastX, y: endPt.y });
            } else if (routing !== 'straight') {
              const sX = startPt.x + (isSourceLeft ? -30 : 30);
              const tX = endPt.x + (isTargetLeft ? -30 : 30);
              const midY = (startPt.y + endPt.y) / 2;
              expandedPts.push({ x: sX, y: startPt.y });
              expandedPts.push({ x: sX, y: midY });
              expandedPts.push({ x: tX, y: midY });
              expandedPts.push({ x: tX, y: endPt.y });
            }
            expandedPts.push(endPt);

            return (
              <React.Fragment key={edge.id}>
                {/* ── Segment Middle Handles ── */}
                {routing === 'straight' ? (
                  allPts.slice(0, -1).map((p1, i) => {
                    const p2 = allPts[i + 1];
                    const midX = (p1.x + p2.x) / 2;
                    const midY = (p1.y + p2.y) / 2;
                    return (
                      <div
                        key={`seg-mid-straight-${edge.id}-${i}`}
                        id={`seg-mid-straight-${edge.id}-${i}`}
                        style={{
                          position: 'absolute',
                          left: `${midX}px`,
                          top: `${midY}px`,
                          transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                          transformOrigin: 'center center',
                          pointerEvents: 'all',
                          cursor: 'move',
                          width: '11px',
                          height: '11px',
                          zIndex: 21,
                        }}
                        onMouseDown={(e) => handleSegmentMouseDownOrMiddleClick(e, edge, i, 'vertical')}
                        className="bg-zinc-950 border-2 border-indigo-400 rounded-full hover:bg-indigo-500 hover:border-white shadow-xl transition-all duration-100"
                        title="ลากขยับเส้น • คลิกกลางเพิ่มมุม"
                      />
                    );
                  })
                ) : (
                  expandedPts.slice(0, -1).map((p1, j) => {
                    const p2 = expandedPts[j + 1];
                    const midX = (p1.x + p2.x) / 2;
                    const midY = (p1.y + p2.y) / 2;

                    const isHorizontal = j % 2 === 0;

                    // Skip fixed segments
                    if (j === 0 || j === expandedPts.length - 2) return null;

                    return (
                      <div
                        key={`seg-mid-${edge.id}-${j}`}
                        id={`seg-mid-${edge.id}-${j}`}
                        style={{
                          position: 'absolute',
                          left: `${midX}px`,
                          top: `${midY}px`,
                          transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                          transformOrigin: 'center center',
                          pointerEvents: 'all',
                          cursor: isHorizontal ? 'ns-resize' : 'ew-resize',
                          width: '11px',
                          height: '11px',
                          zIndex: 21,
                        }}
                        onMouseDown={(e) => handleSegmentMouseDownOrMiddleClick(e, edge, j, isHorizontal ? 'horizontal' : 'vertical')}
                        className="bg-zinc-950 border-2 border-indigo-400 rounded-full hover:bg-indigo-500 hover:border-white shadow-xl transition-all duration-100"
                        title={isHorizontal ? "ลากขยับเส้นแนวตั้ง • คลิกกลางเพิ่มมุม" : "ลากขยับเส้นแนวนอน • คลิกกลางเพิ่มมุม"}
                      />
                    );
                  })
                )}

                {/* ── Start Point Circle Handle (Reconnect source) ── */}
                <div
                  id={`seg-start-${edge.id}`}
                  style={{
                    position: 'absolute',
                    left: `${startPt.x}px`,
                    top: `${startPt.y}px`,
                    transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                    transformOrigin: 'center center',
                    pointerEvents: 'all',
                    cursor: 'pointer',
                    width: '11px',
                    height: '11px',
                    zIndex: 22,
                  }}
                  onMouseDown={(e) => handleReconnectMouseDown(e, edge, 'source')}
                  className="bg-zinc-950 border-2 border-indigo-400 rounded-full hover:bg-indigo-500 hover:border-white shadow-xl transition-all duration-100"
                  title="จุดเริ่มต้นเชื่อมต่อ - ลากเพื่อเปลี่ยนคอลัมน์"
                />

                {/* ── End Point Circle Handle (Reconnect target) ── */}
                <div
                  id={`seg-end-${edge.id}`}
                  style={{
                    position: 'absolute',
                    left: `${endPt.x}px`,
                    top: `${endPt.y}px`,
                    transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                    transformOrigin: 'center center',
                    pointerEvents: 'all',
                    cursor: 'pointer',
                    width: '11px',
                    height: '11px',
                    zIndex: 22,
                  }}
                  onMouseDown={(e) => handleReconnectMouseDown(e, edge, 'target')}
                  className="bg-zinc-950 border-2 border-indigo-400 rounded-full hover:bg-indigo-500 hover:border-white shadow-xl transition-all duration-100"
                  title="จุดสิ้นสุดเชื่อมต่อ - ลากเพื่อเปลี่ยนคอลัมน์"
                />
              </React.Fragment>
            );
          })}
        </div>

        {/* Table Cards Layer */}
        <div className="absolute inset-0 pointer-events-none" style={{ width: '6000px', height: '6000px', zIndex: 10 }}>
          {nodes.map((node) => {
            const tableData = node.data as TableData;
            const isSelected = node.selected;
            const isEditing = editingNodeId === node.id;

            return (
              <div
                key={node.id}
                ref={(el) => {
                  if (el) nodeElemRefs.current.set(node.id, el);
                  else nodeElemRefs.current.delete(node.id);
                }}
                style={{
                  left: `${node.position.x}px`,
                  top: `${node.position.y}px`,
                  zIndex: isSelected ? 12 : 8,
                  pointerEvents: 'all',
                  width: `${TABLE_WIDTH}px`,
                }}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                className={`absolute glass-panel rounded-2xl border shadow-2xl transition-shadow duration-150 ${
                  isSelected ? 'border-indigo-500 ring-2 ring-indigo-500/25 glow-indigo' : 'border-zinc-800/90'
                }`}
              >
                {/* Table Header (Exact 46px height) */}
                <div className="bg-gradient-to-r from-indigo-950/80 via-zinc-900 to-violet-950/80 px-4 h-[46px] rounded-t-2xl border-b border-zinc-800/80 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing select-none">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="p-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shrink-0">
                      <Edit3
                        className="w-3.5 h-3.5 cursor-pointer nodrag"
                        onClick={() => handleStartEditingName(node.id, tableData.name)}
                      />
                    </div>
                    {isEditing ? (
                      <input
                        ref={nameInputRef}
                        type="text"
                        value={tableNameInput}
                        onChange={(e) => setTableNameInput(e.target.value)}
                        onBlur={() => handleSaveTableName(node.id)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveTableName(node.id)}
                        autoFocus
                        className="bg-zinc-950 border border-indigo-500 rounded-lg px-2 py-1 text-xs w-full text-white font-mono font-bold focus:outline-none nodrag"
                      />
                    ) : (
                      <span
                        onDoubleClick={() => handleStartEditingName(node.id, tableData.name)}
                        className="font-bold text-sm text-zinc-100 truncate font-mono tracking-wide cursor-pointer hover:text-indigo-300 transition-colors"
                        title="ดับเบิลคลิกเพื่อเปลี่ยนชื่อตาราง"
                      >
                        {tableData.name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 nodrag">
                    <button
                      onClick={() => handleCopyTableSQL(tableData)}
                      className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                        copiedNodeId === node.id
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                          : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                      }`}
                      title="Copy CREATE TABLE SQL"
                    >
                      {copiedNodeId === node.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => handleTrashTable(node.id, tableData.name)}
                      className="p-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-400 hover:text-rose-400 hover:bg-rose-950/20 hover:border-rose-900/50 transition-all cursor-pointer"
                      title="Delete table"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Columns List */}
                <div className="divide-y divide-zinc-900/80 bg-zinc-950/50">
                  {tableData.columns.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-zinc-500 font-mono italic">
                      ไม่มีคอลัมน์ กดปุ่ม "Add Column" ด้านล่างเพื่อเพิ่ม
                    </div>
                  ) : (
                    tableData.columns.map((col) => {
                      const isLinkedFK = checkIsFK(node.id, col.id);
                      const isConnectingSource =
                        connecting?.sourceNodeId === node.id && connecting?.sourceColumnId === col.id;

                      return (
                        <div
                          key={col.id}
                          className={`group/row relative px-3 h-[40px] flex items-center justify-between gap-1 transition-colors w-full ${
                            isConnectingSource ? 'bg-indigo-950/50' : 'hover:bg-zinc-900/40'
                          }`}
                        >
                          {/* Left Handle (Exactly Centered vertically) */}
                          <div
                            onMouseDown={(e) => handleHandleMouseDown(e, node.id, col.id, true)}
                            data-handle-id={`${col.id}-left`}
                            data-node-id={node.id}
                            data-column-id={col.id}
                            data-side="left"
                            className={`absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-crosshair z-20 transition-all ${
                              connecting ? 'opacity-100' : 'opacity-0 group-hover/row:opacity-100'
                            }`}
                            title="ลากเชื่อมความสัมพันธ์ (Source/Target)"
                          >
                            <div
                              data-handle-id={`${col.id}-left`}
                              data-node-id={node.id}
                              data-column-id={col.id}
                              data-side="left"
                              className={`handle-dot w-2.5 h-2.5 rounded-full border-2 transition-all ${
                                isConnectingSource && connecting?.isLeft
                                  ? 'border-indigo-300 bg-indigo-400 scale-125 ring-4 ring-indigo-500/30'
                                  : 'border-indigo-400 bg-zinc-950 hover:bg-indigo-500 hover:scale-125'
                              }`}
                            />
                          </div>

                          {/* Column Status Icon (PK / FK) */}
                          <div className="w-4 flex justify-center shrink-0">
                            {col.isPK && (
                              <Key className="w-3.5 h-3.5 text-amber-400 drop-shadow-[0_0_4px_rgba(251,191,36,0.4)]" />
                            )}
                            {!col.isPK && (col.isFK || isLinkedFK) && (
                              <Link className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                          </div>

                          {/* Column Form Controls (Sized to fit perfectly with ample margin) */}
                          <div
                            className="flex-1 flex items-center gap-1 nodrag justify-between"
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            {/* Column Name Input */}
                            <input
                              type="text"
                              value={col.name}
                              onChange={(e) => updateColumn(node.id, col.id, { name: e.target.value })}
                              onBlur={(e) => {
                                const clean = e.target.value.trim().replace(/\s+/g, '_').toLowerCase();
                                updateColumn(node.id, col.id, { name: clean || 'col' });
                              }}
                              className="bg-zinc-900/80 border border-zinc-800 rounded-lg px-1.5 h-[24px] text-xs text-zinc-100 font-mono focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-[92px] shrink-0"
                              placeholder="column_name"
                            />

                            {/* Custom Data Type Dropdown */}
                            <div className="relative w-[78px] shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTypeDropdown(
                                    activeTypeDropdown?.tableId === node.id && activeTypeDropdown?.colId === col.id
                                      ? null
                                      : { tableId: node.id, colId: col.id }
                                  );
                                }}
                                className="w-full bg-zinc-900/90 hover:bg-zinc-900 border border-zinc-800 hover:border-indigo-500/80 rounded-lg px-1.5 h-[24px] text-[10px] text-zinc-200 font-mono flex items-center justify-between transition-all cursor-pointer select-none"
                              >
                                <span className="truncate">{col.type}</span>
                                <span className="text-zinc-500 text-[8px]">▼</span>
                              </button>

                              {activeTypeDropdown?.tableId === node.id && activeTypeDropdown?.colId === col.id && (
                                <>
                                  <div 
                                    className="fixed inset-0 z-40 cursor-default" 
                                    onClick={() => setActiveTypeDropdown(null)} 
                                  />
                                  <div 
                                    ref={(el) => {
                                      if (el) {
                                        el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
                                        el.addEventListener('mousedown', (e) => e.stopPropagation());
                                        el.addEventListener('pointerdown', (e) => e.stopPropagation());
                                      }
                                    }}
                                    className="absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-zinc-950/95 border border-zinc-800/95 rounded-lg shadow-xl z-50 py-1 font-mono text-[10px] text-zinc-300 backdrop-blur-xl animate-in fade-in duration-100"
                                  >
                                    {DATA_TYPES.map((t) => (
                                      <button
                                        key={t}
                                        type="button"
                                        onClick={() => {
                                          updateColumn(node.id, col.id, { type: t });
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
                                  onChange={(e) => updateColumn(node.id, col.id, { length: e.target.value })}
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
                              onClick={() => updateColumn(node.id, col.id, { isPK: !col.isPK })}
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
                              onClick={() => updateColumn(node.id, col.id, { isFK: !col.isFK })}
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
                                  onClick={() => updateColumn(node.id, col.id, { isAI: !col.isAI })}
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
                              onClick={() => updateColumn(node.id, col.id, { isNullable: !col.isNullable })}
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
                              onClick={() => handleDeleteColumn(node.id, col.id)}
                              className="w-[22px] h-[22px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all shrink-0 cursor-pointer"
                              title="Delete column"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Right Handle (Exactly Centered vertically) */}
                          <div
                            onMouseDown={(e) => handleHandleMouseDown(e, node.id, col.id, false)}
                            data-handle-id={`${col.id}-right`}
                            data-node-id={node.id}
                            data-column-id={col.id}
                            data-side="right"
                            className={`absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-crosshair z-20 transition-all ${
                              connecting ? 'opacity-100' : 'opacity-0 group-hover/row:opacity-100'
                            }`}
                            title="ลากเชื่อมความสัมพันธ์ (Source/Target)"
                          >
                            <div
                              data-handle-id={`${col.id}-right`}
                              data-node-id={node.id}
                              data-column-id={col.id}
                              data-side="right"
                              className={`handle-dot w-2.5 h-2.5 rounded-full border-2 transition-all ${
                                isConnectingSource && !connecting?.isLeft
                                  ? 'border-indigo-300 bg-indigo-400 scale-125 ring-4 ring-indigo-500/30'
                                  : 'border-indigo-400 bg-zinc-950 hover:bg-indigo-500 hover:scale-125'
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Table Footer: Add Column Button */}
                <div
                  className="bg-zinc-900/60 px-4 py-2 border-t border-zinc-900 flex justify-center nodrag rounded-b-2xl"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => handleAddColumn(node.id)}
                    className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-all py-1 px-4 rounded-xl hover:bg-indigo-950/40 border border-transparent hover:border-indigo-500/30 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Column</span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* Selected Edge Floating Toolbar on Canvas */}
          {selectedEdge && midPoint && (
            <div
              id={`selected-edge-popover-${selectedEdge.id}`}
              style={{
                position: 'absolute',
                left: `${midPoint.x}px`,
                top: `${midPoint.y}px`,
                transform: `translate(-50%, -50%) translate(0px, ${75 / zoom}px) scale(${1 / zoom})`,
                transformOrigin: 'top center',
                pointerEvents: 'all',
                zIndex: 100,
              }}
              className="flex flex-col items-center gap-2 nodrag animate-in fade-in zoom-in-95 duration-100"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* Waypoint Hint Bar */}
              <div className="bg-zinc-950 border border-zinc-700 rounded-full px-3 py-1 text-[9px] text-zinc-500 font-sans flex items-center gap-2 shadow-xl select-none animate-in fade-in duration-200">
                <span className="text-zinc-400">●</span>
                <span>ลากจุดกลม — ขยับเส้น</span>
                <span className="text-zinc-700">•</span>
                <span className="text-zinc-400">◇</span>
                <span>คลิกกลาง — เพิ่มมุม</span>
              </div>

              {/* Main Pill Toolbar */}
              <div className="bg-zinc-950 border border-zinc-700 rounded-full px-3 py-1.5 shadow-2xl flex items-center gap-1.5">
                {/* Line Style Button */}
                <button
                  onClick={() => setActiveEdgeToolbarTab(activeEdgeToolbarTab === 'line' ? null : 'line')}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeEdgeToolbarTab === 'line' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                  }`}
                  title="ปรับแต่งสไตล์เส้น"
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="4" y1="12" x2="20" y2="12" /></svg>
                  <span>เส้น</span>
                </button>

                <div className="w-px h-3.5 bg-zinc-700" />

                {/* Arrowhead Button */}
                <button
                  onClick={() => {
                    setActiveEdgeToolbarTab(activeEdgeToolbarTab === 'markers' ? null : 'markers');
                    setActiveEdgeMarkerSelect(null);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeEdgeToolbarTab === 'markers' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                  }`}
                  title="เลือกหัวลูกศร"
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 12 L 18 12 M 12 6 L 18 12 L 12 18" /></svg>
                  <span>หัวลูกศร</span>
                </button>

                <div className="w-px h-3.5 bg-zinc-700" />

                {/* Reset Path Button — clears all waypoints */}
                <button
                  onClick={() => {
                    if (((selectedEdge?.data as EdgeRelationData)?.waypoints?.length ?? 0) === 0) return;
                    pushToHistory();
                    updateEdgeData({ waypoints: [] });
                  }}
                  className={`px-2 py-1 rounded-full text-[10px] font-mono font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    ((selectedEdge?.data as EdgeRelationData)?.waypoints?.length ?? 0) > 0
                      ? 'text-amber-400 hover:text-amber-200 hover:bg-amber-950/40'
                      : 'text-zinc-700 cursor-not-allowed'
                  }`}
                  title="Reset เส้น (ล้างจุดที่ดัดทั้งหมด)"
                  disabled={((selectedEdge?.data as EdgeRelationData)?.waypoints?.length ?? 0) === 0}
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                  <span>Reset</span>
                </button>

                <div className="w-px h-3.5 bg-zinc-700" />

                {/* Delete Relation Button */}
                <button
                  onClick={() => {
                    const sel = selectedEdge;
                    showConfirm(
                      'ลบเส้นความสัมพันธ์',
                      'คุณต้องการลบเส้นเชื่อมความสัมพันธ์ที่เลือกนี้ใช่หรือไม่?',
                      () => {
                        pushToHistory();
                        setEdges((eds) => eds.filter((edge) => edge.id !== sel.id));
                        setSelectedEdge(null);
                        
                        // Clear FK tag if no other edges point to this column
                        const targetNodeId = sel.target;
                        const targetColId = sel.data?.targetColumnId;
                        if (targetNodeId && targetColId) {
                          const otherEdges = edgesRef.current.filter(
                            (edge) => edge.id !== sel.id && edge.target === targetNodeId && edge.data?.targetColumnId === targetColId
                          );
                          if (otherEdges.length === 0) {
                            setNodes((prevNodes) =>
                              prevNodes.map((n) => {
                                if (n.id !== targetNodeId) return n;
                                const d = n.data as TableData;
                                const newCols = d.columns.map((col) => {
                                  if (col.id !== targetColId) return col;
                                  return { ...col, isFK: false };
                                });
                                return { ...n, data: { ...d, columns: newCols } };
                              })
                            );
                          }
                        }
                      }
                    );
                  }}
                  className="p-1 rounded-full text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition-all cursor-pointer"
                  title="Delete Relation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* === LINE STYLE POPOVER === */}
              {activeEdgeToolbarTab === 'line' && (
                <div 
                  ref={(el) => {
                    if (el) {
                      el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
                      el.addEventListener('mousedown', (e) => e.stopPropagation());
                      el.addEventListener('pointerdown', (e) => e.stopPropagation());
                    }
                  }}
                  className="bg-zinc-950 border border-zinc-700 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-3 w-[252px] animate-in fade-in slide-in-from-top-1 duration-100 text-zinc-300"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800/80">
                    <div className="flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="4" y1="12" x2="20" y2="12" /></svg>
                      <span className="text-[10px] font-bold text-zinc-300 font-sans tracking-wider uppercase">Line Settings</span>
                    </div>
                    <button onClick={() => setActiveEdgeToolbarTab(null)} className="text-zinc-600 hover:text-zinc-300 transition-colors cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Routing Grid */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">Routing</span>
                    <div className="grid grid-cols-4 gap-1">
                      {ROUTINGS.map((r) => {
                        const edgeData = (selectedEdge.data || {}) as EdgeRelationData;
                        const isSelected = (edgeData.routing || 'bezier') === r.value;
                        return (
                          <button
                            key={r.value}
                            onClick={() => updateEdgeData({ routing: r.value as any })}
                            className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300 ring-1 ring-indigo-500/30'
                                : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/60 text-zinc-400'
                            }`}
                            title={r.label}
                          >
                            {r.value === 'straight' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="4" y1="20" x2="20" y2="4" /></svg>}
                            {r.value === 'step' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 20 L 12 20 L 12 4 L 20 4" /></svg>}
                            {r.value === 'step-loop' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 20 L 12 20 L 12 15 A 3 3 0 0 1 12 9 L 12 4 L 20 4" fill="none" /></svg>}
                            {r.value === 'smoothstep' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 20 L 9 20 Q 12 20 12 17 L 12 7 Q 12 4 15 4 L 20 4" /></svg>}
                            {r.value === 'bezier' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 20 C 14 20, 10 4, 20 4" /></svg>}
                            {r.value === 'scurve' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 20 C 4 10, 20 14, 20 4" /></svg>}
                            {r.value === 'zigzag' && <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 20 L 8 15 L 12 20 L 16 10 L 20 15" /></svg>}
                            <span className="text-[7px] text-zinc-500 font-sans truncate max-w-full">{r.value}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="h-px bg-zinc-800/60" />

                  {/* Line Style */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">Style</span>
                    <div className="grid grid-cols-4 gap-1">
                      {([
                        { value: 'solid', label: 'Solid', svg: <svg className="w-6 h-3" viewBox="0 0 30 10" fill="none" stroke="currentColor" strokeWidth="3.5"><line x1="0" y1="5" x2="30" y2="5" /></svg> },
                        { value: 'double', label: 'Double', svg: <svg className="w-6 h-3" viewBox="0 0 30 10" fill="none" stroke="currentColor" strokeWidth="2"><line x1="0" y1="2" x2="30" y2="2" /><line x1="0" y1="8" x2="30" y2="8" /></svg> },
                        { value: 'dashed', label: 'Dashed', svg: <svg className="w-6 h-3" viewBox="0 0 30 10" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5,3"><line x1="0" y1="5" x2="30" y2="5" /></svg> },
                        { value: 'dotted', label: 'Dotted', svg: <svg className="w-6 h-3" viewBox="0 0 30 10" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray="1,4.5" strokeLinecap="round"><line x1="2" y1="5" x2="28" y2="5" /></svg> },
                      ] as const).map((s) => {
                        const edgeData = (selectedEdge.data || {}) as EdgeRelationData;
                        const isSelected = (edgeData.lineStyle || 'solid') === s.value;
                        return (
                          <button
                            key={s.value}
                            onClick={() => updateEdgeData({ lineStyle: s.value })}
                            className={`py-1.5 px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-950/60 border-indigo-500 text-indigo-300 ring-1 ring-indigo-500/30'
                                : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/60 text-zinc-400'
                            }`}
                            title={s.label}
                          >
                            {s.svg}
                            <span className="text-[7px] text-zinc-500 font-sans">{s.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="h-px bg-zinc-800/60" />

                  {/* Color Section */}
                  {(() => {
                    const edgeData = (selectedEdge.data || {}) as EdgeRelationData;
                    return (
                      <div className="flex flex-col gap-2">
                        {/* Tabs */}
                        <div className="flex justify-between items-center pb-1">
                          <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">Color Style</span>
                          <div className="flex bg-zinc-900/80 p-0.5 rounded-lg border border-zinc-800/80">
                            <button
                              onClick={() => updateEdgeData({ isGradient: false })}
                              className={`px-2 py-0.5 rounded text-[8.5px] font-sans font-medium transition-all cursor-pointer ${
                                !edgeData.isGradient
                                  ? 'bg-zinc-800 text-zinc-100 font-bold shadow-sm'
                                  : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                            >
                              Solid
                            </button>
                            <button
                              onClick={() => updateEdgeData({ isGradient: true, strokeColorEnd: edgeData.strokeColorEnd || '#f43f5e' })}
                              className={`px-2 py-0.5 rounded text-[8.5px] font-sans font-medium transition-all cursor-pointer ${
                                edgeData.isGradient
                                  ? 'bg-zinc-800 text-zinc-100 font-bold shadow-sm'
                                  : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                            >
                              Gradient
                            </button>
                          </div>
                        </div>

                        {!edgeData.isGradient ? (
                          /* SOLID COLOR PANEL */
                          <div className="space-y-2">
                            {/* Preset Colors */}
                            <div className="flex flex-wrap gap-1.5 items-center">
                              {['#818cf8','#10b981','#f43f5e','#f59e0b','#06b6d4','#64748b','#ffffff'].map((c) => {
                                const isSelected = (edgeData.strokeColor || '#818cf8').toLowerCase() === c.toLowerCase();
                                return (
                                  <button
                                    key={c}
                                    onClick={() => updateEdgeData({ strokeColor: c })}
                                    style={{ backgroundColor: c }}
                                    className={`w-4.5 h-4.5 rounded-full border transition-all cursor-pointer ${
                                      isSelected ? 'border-white scale-125 ring-2 ring-white/20' : 'border-zinc-700 hover:scale-110'
                                    }`}
                                    title={c}
                                  />
                                );
                              })}
                              <div className="relative w-4.5 h-4.5 rounded-full border border-zinc-600 overflow-hidden bg-[conic-gradient(from_0deg,#ff0000,#ffff00,#00ff00,#00ffff,#0000ff,#ff00ff,#ff0000)] hover:scale-110 transition-all cursor-pointer">
                                <input
                                  type="color"
                                  value={edgeData.strokeColor || '#818cf8'}
                                  onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                                  className="absolute opacity-0 inset-0 w-full h-full cursor-pointer scale-150"
                                />
                              </div>
                            </div>

                            {/* HEX Input */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[8.5px] font-mono text-zinc-500">HEX:</span>
                              <input
                                type="text"
                                maxLength={7}
                                value={edgeData.strokeColor || '#818cf8'}
                                onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                                className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-0.5 text-[9px] font-mono text-zinc-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                                placeholder="#818cf8"
                              />
                            </div>
                          </div>
                        ) : (
                          /* GRADIENT COLOR PANEL */
                          <div className="space-y-2">
                            {/* Two Color Pickers Side by Side */}
                            <div className="flex gap-2">
                              {/* Start Color */}
                              <div className="flex-1 flex flex-col gap-1">
                                <span className="text-[8px] font-sans text-zinc-500">Start (เริ่มต้น)</span>
                                <div className="flex items-center gap-1.5 bg-zinc-900/50 border border-zinc-800/80 rounded px-1.5 py-0.5">
                                  <div className="relative w-3.5 h-3.5 rounded border border-zinc-700 overflow-hidden shrink-0" style={{ backgroundColor: edgeData.strokeColor || '#818cf8' }}>
                                    <input
                                      type="color"
                                      value={edgeData.strokeColor || '#818cf8'}
                                      onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                                      className="absolute opacity-0 inset-0 w-full h-full cursor-pointer scale-150"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    maxLength={7}
                                    value={edgeData.strokeColor || '#818cf8'}
                                    onChange={(e) => updateEdgeData({ strokeColor: e.target.value })}
                                    className="w-full bg-transparent text-[8.5px] font-mono text-zinc-300 focus:outline-none border-none p-0"
                                    placeholder="#818cf8"
                                  />
                                </div>
                              </div>

                              {/* End Color */}
                              <div className="flex-1 flex flex-col gap-1">
                                <span className="text-[8px] font-sans text-zinc-500">End (สิ้นสุด)</span>
                                <div className="flex items-center gap-1.5 bg-zinc-900/50 border border-zinc-800/80 rounded px-1.5 py-0.5">
                                  <div className="relative w-3.5 h-3.5 rounded border border-zinc-700 overflow-hidden shrink-0" style={{ backgroundColor: edgeData.strokeColorEnd || '#f43f5e' }}>
                                    <input
                                      type="color"
                                      value={edgeData.strokeColorEnd || '#f43f5e'}
                                      onChange={(e) => updateEdgeData({ strokeColorEnd: e.target.value })}
                                      className="absolute opacity-0 inset-0 w-full h-full cursor-pointer scale-150"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    maxLength={7}
                                    value={edgeData.strokeColorEnd || '#f43f5e'}
                                    onChange={(e) => updateEdgeData({ strokeColorEnd: e.target.value })}
                                    className="w-full bg-transparent text-[8.5px] font-mono text-zinc-300 focus:outline-none border-none p-0"
                                    placeholder="#f43f5e"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Preset Gradients */}
                            <div className="flex gap-1.5 pt-0.5">
                              {[
                                { start: '#818cf8', end: '#f43f5e', label: 'Indigo-Rose' },
                                { start: '#a78bfa', end: '#f59e0b', label: 'Violet-Amber' },
                                { start: '#10b981', end: '#06b6d4', label: 'Emerald-Teal' },
                              ].map((g, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => updateEdgeData({ strokeColor: g.start, strokeColorEnd: g.end })}
                                  className="flex-1 h-3.5 rounded border border-zinc-800/80 cursor-pointer overflow-hidden flex"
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
                    );
                  })()}

                  <div className="h-px bg-zinc-800/60" />

                  {/* Thickness */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-sans">Thickness</span>
                      <span className="text-[9px] font-bold text-indigo-400 font-mono">
                        {(selectedEdge.data?.strokeWidth !== undefined ? selectedEdge.data.strokeWidth : 2.5).toFixed(1)}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="8.0"
                      step="0.5"
                      value={selectedEdge.data?.strokeWidth !== undefined ? selectedEdge.data.strokeWidth : 2.5}
                      onChange={(e) => updateEdgeData({ strokeWidth: parseFloat(e.target.value) })}
                      className="w-full accent-indigo-500 cursor-pointer h-1 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* === MARKERS / ARROWHEADS POPOVER === */}
              {activeEdgeToolbarTab === 'markers' && (
                <div 
                  ref={(el) => {
                    if (el) {
                      el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
                      el.addEventListener('mousedown', (e) => e.stopPropagation());
                      el.addEventListener('pointerdown', (e) => e.stopPropagation());
                    }
                  }}
                  className="bg-zinc-950 border border-zinc-700 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-3 w-[252px] animate-in fade-in slide-in-from-top-1 duration-100 text-zinc-300"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800/80">
                    <div className="flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M 4 12 L 18 12 M 12 6 L 18 12 L 12 18" /></svg>
                      <span className="text-[10px] font-bold text-zinc-300 font-sans tracking-wider uppercase">Arrowheads</span>
                    </div>
                    <button onClick={() => setActiveEdgeToolbarTab(null)} className="text-zinc-600 hover:text-zinc-300 transition-colors cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Source + Target side-by-side selectors */}
                  <div className="grid grid-cols-2 gap-2">
                    {(['source', 'target'] as const).map((side) => {
                      const edgeData = (selectedEdge.data || {}) as EdgeRelationData;
                      const currentMarker = side === 'source' ? (edgeData.sourceMarker || 'none') : (edgeData.targetMarker || 'arrow');
                      const isOpen = activeEdgeMarkerSelect === side;
                      return (
                        <div key={side} className="flex flex-col gap-1 relative">
                          <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-sans">
                            {side === 'source' ? '← Source' : 'Target →'}
                          </span>
                          <button
                            onClick={() => setActiveEdgeMarkerSelect(isOpen ? null : side)}
                            className={`w-full py-2 px-2 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                              isOpen
                                ? 'bg-violet-950/30 border-violet-500 text-violet-300'
                                : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-600 text-indigo-400'
                            }`}
                          >
                            <div className="scale-75 -my-1">
                              {POPUP_MARKERS.find((m) => m.value === currentMarker)?.svg}
                            </div>
                            <span className="text-[8px] text-zinc-500">▾</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Floating Marker Grid Popup */}
                  {(activeEdgeMarkerSelect === 'source' || activeEdgeMarkerSelect === 'target') && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setActiveEdgeMarkerSelect(null)} />
                      <div className="absolute top-[110px] left-[255px] w-[210px] bg-[#0d0d10] border border-zinc-800 rounded-2xl shadow-2xl p-2.5 z-50 flex flex-col gap-2 animate-in fade-in zoom-in-95 duration-100 backdrop-blur-xl">
                        <div className="flex items-center gap-1.5 pb-1 border-b border-zinc-800/60">
                          <span className="text-[9px] font-bold text-zinc-400 font-sans uppercase tracking-wider">
                            {activeEdgeMarkerSelect === 'source' ? 'Source Marker' : 'Target Marker'}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1 max-h-[220px] overflow-y-auto pr-0.5">
                          {POPUP_MARKERS.map((m) => {
                            const edgeData = (selectedEdge.data || {}) as EdgeRelationData;
                            const currentVal = activeEdgeMarkerSelect === 'source'
                              ? (edgeData.sourceMarker || 'none')
                              : (edgeData.targetMarker || 'arrow');
                            const isSelected = currentVal === m.value;
                            return (
                              <button
                                key={m.value}
                                onClick={() => {
                                  const fields = activeEdgeMarkerSelect === 'source'
                                    ? { sourceMarker: m.value }
                                    : { targetMarker: m.value };
                                  updateEdgeData(fields as any);
                                  setActiveEdgeMarkerSelect(null);
                                }}
                                className={`p-1.5 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-violet-950/60 border-violet-500 text-violet-300 ring-1 ring-violet-500/40'
                                    : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/60 text-zinc-500 hover:text-zinc-300'
                                }`}
                                title={m.label}
                              >
                                <div className="scale-90">{m.svg}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

            </div>
          )}
        </div>
      </div>

      {/* Floating Shortcuts Reference Helper */}
      <div className="absolute bottom-4 right-4 z-40 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl p-3.5 shadow-2xl backdrop-blur-md w-[280px] text-zinc-400 select-none">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 mb-2 text-zinc-200 text-xs font-bold font-sans">
          <Keyboard className="w-4 h-4 text-indigo-400" />
          <span>คีย์ลัดด่วน (Shortcuts)</span>
        </div>
        <div className="grid grid-cols-2 gap-y-2 gap-x-2 text-[11px] font-mono leading-none">
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">Ctrl</kbd>+<kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">Z</kbd>
          </div>
          <div className="flex items-center text-zinc-400 font-sans text-xs">เลิกทำ (Undo)</div>

          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">Ctrl</kbd>+<kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">Y</kbd>
          </div>
          <div className="flex items-center text-zinc-400 font-sans text-xs">ทำซ้ำ (Redo)</div>

          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">Ctrl</kbd>+<kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">C</kbd>/<kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">V</kbd>
          </div>
          <div className="flex items-center text-zinc-400 font-sans text-xs">ก๊อปปี้/วางตาราง</div>

          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-[10px]">Delete</kbd>
          </div>
          <div className="flex items-center text-zinc-400 font-sans text-xs">ลบสิ่งที่เลือก</div>

          <div className="flex items-center gap-1 text-[10px]">
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold">Space</kbd>+<span className="font-sans">ลาก</span>
          </div>
          <div className="flex items-center text-zinc-400 font-sans text-xs">เลื่อนกระดาน</div>
        </div>
      </div>
    </div>
  );
}
