import React from 'react';

export default function ArrowDefs() {
  return (
    <svg style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
      <defs>
        {/* Standard Arrow */}
        <marker
          id="marker-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 Z" fill="#a1a1aa" />
        </marker>

        {/* Crow's Foot: Mandatory One (||) */}
        <marker
          id="marker-crow-foot-one"
          viewBox="0 0 20 20"
          refX="18"
          refY="10"
          markerWidth="12"
          markerHeight="12"
          orient="auto-start-reverse"
        >
          <line x1="6" y1="3" x2="6" y2="17" stroke="#6366f1" strokeWidth="2.5" />
          <line x1="12" y1="3" x2="12" y2="17" stroke="#6366f1" strokeWidth="2.5" />
          <line x1="0" y1="10" x2="12" y2="10" stroke="#6366f1" strokeWidth="1.5" />
        </marker>

        {/* Crow's Foot: Mandatory Many (|<) */}
        <marker
          id="marker-crow-foot-many"
          viewBox="0 0 20 20"
          refX="18"
          refY="10"
          markerWidth="12"
          markerHeight="12"
          orient="auto-start-reverse"
        >
          <line x1="6" y1="3" x2="6" y2="17" stroke="#6366f1" strokeWidth="2.5" />
          <path d="M 18 3 L 6 10 L 18 17" fill="none" stroke="#6366f1" strokeWidth="2.5" />
          <line x1="0" y1="10" x2="6" y2="10" stroke="#6366f1" strokeWidth="1.5" />
        </marker>

        {/* Crow's Foot: Optional One (O|) */}
        <marker
          id="marker-crow-foot-zero-one"
          viewBox="0 0 25 20"
          refX="23"
          refY="10"
          markerWidth="14"
          markerHeight="14"
          orient="auto-start-reverse"
        >
          <circle cx="6" cy="10" r="4" fill="#09090b" stroke="#6366f1" strokeWidth="2.5" />
          <line x1="15" y1="3" x2="15" y2="17" stroke="#6366f1" strokeWidth="2.5" />
          <line x1="0" y1="10" x2="2" y2="10" stroke="#6366f1" strokeWidth="1.5" />
          <line x1="10" y1="10" x2="15" y2="10" stroke="#6366f1" strokeWidth="1.5" />
        </marker>

        {/* Crow's Foot: Optional Many (O<) */}
        <marker
          id="marker-crow-foot-zero-many"
          viewBox="0 0 25 20"
          refX="23"
          refY="10"
          markerWidth="14"
          markerHeight="14"
          orient="auto-start-reverse"
        >
          <circle cx="6" cy="10" r="4" fill="#09090b" stroke="#6366f1" strokeWidth="2.5" />
          <path d="M 22 3 L 12 10 L 22 17" fill="none" stroke="#6366f1" strokeWidth="2.5" />
          <line x1="0" y1="10" x2="2" y2="10" stroke="#6366f1" strokeWidth="1.5" />
          <line x1="10" y1="10" x2="12" y2="10" stroke="#6366f1" strokeWidth="1.5" />
        </marker>

        {/* UML: Generalization (สามเหลี่ยมมุมแหลมแบบกลวง) */}
        <marker
          id="marker-uml-generalization"
          viewBox="0 0 16 16"
          refX="14"
          refY="8"
          markerWidth="10"
          markerHeight="10"
          orient="auto-start-reverse"
        >
          <path d="M 2 2 L 14 8 L 2 14 Z" fill="#09090b" stroke="#8b5cf6" strokeWidth="2" />
        </marker>

        {/* UML: Composition (เพชรทึบ) */}
        <marker
          id="marker-uml-composition"
          viewBox="0 0 20 12"
          refX="18"
          refY="6"
          markerWidth="12"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 6 L 9 0 L 18 6 L 9 12 Z" fill="#ec4899" stroke="#ec4899" strokeWidth="1.5" />
        </marker>

        {/* UML: Aggregation (เพชรกลวง) */}
        <marker
          id="marker-uml-aggregation"
          viewBox="0 0 20 12"
          refX="18"
          refY="6"
          markerWidth="12"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 6 L 9 0 L 18 6 L 9 12 Z" fill="#09090b" stroke="#ec4899" strokeWidth="2" />
        </marker>

        {/* UML: Association (ลูกศรชี้ธรรมดาแบบไม่มีขีดขวาง) */}
        <marker
          id="marker-uml-association"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5" fill="none" stroke="#8b5cf6" strokeWidth="2" />
        </marker>
      </defs>
    </svg>
  );
}
