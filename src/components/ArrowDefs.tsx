import React from 'react';

export default function ArrowDefs() {
  return (
    <svg style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
      <defs>
        {/* 1. Standard Arrow */}
        <marker
          id="marker-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </marker>

        {/* 2. Filled Arrow */}
        <marker
          id="marker-filled-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 Z" fill="currentColor" />
        </marker>

        {/* 3. Hollow Arrow */}
        <marker
          id="marker-hollow-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.5" />
        </marker>

        {/* 4. Double Arrow */}
        <marker
          id="marker-double-arrow"
          viewBox="0 0 14 10"
          refX="11"
          refY="5"
          markerWidth="9"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 6 5 L 1 8.5 M 6 1.5 L 11 5 L 6 8.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </marker>

        {/* 5. Reverse Arrow */}
        <marker
          id="marker-reverse-arrow"
          viewBox="0 0 10 10"
          refX="4"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 8 1.5 L 1 5 L 8 8.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </marker>

        {/* 6. Filled Circle */}
        <marker
          id="marker-filled-circle"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <circle cx="5" cy="5" r="3.5" fill="currentColor" />
        </marker>

        {/* 7. Hollow Circle */}
        <marker
          id="marker-hollow-circle"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <circle cx="5" cy="5" r="3.5" fill="#09090b" stroke="currentColor" strokeWidth="1.8" />
        </marker>

        {/* 8. Filled Diamond */}
        <marker
          id="marker-filled-diamond"
          viewBox="0 0 12 12"
          refX="6"
          refY="6"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 1 6 L 6 1.5 L 11 6 L 6 10.5 Z" fill="currentColor" />
        </marker>

        {/* 9. Hollow Diamond */}
        <marker
          id="marker-hollow-diamond"
          viewBox="0 0 12 12"
          refX="6"
          refY="6"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 1 6 L 6 1.5 L 11 6 L 6 10.5 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.8" />
        </marker>

        {/* 10. Square Filled */}
        <marker
          id="marker-square-filled"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <rect x="1.5" y="1.5" width="7" height="7" fill="currentColor" />
        </marker>

        {/* 11. Square Hollow */}
        <marker
          id="marker-square-hollow"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <rect x="1.5" y="1.5" width="7" height="7" fill="#09090b" stroke="currentColor" strokeWidth="1.8" />
        </marker>

        {/* 12. Crow's Foot: Exactly One (||) */}
        <marker
          id="marker-crow-foot-one"
          viewBox="0 0 16 12"
          refX="14"
          refY="6"
          markerWidth="10"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <line x1="0" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.8" />
          <line x1="6" y1="1" x2="6" y2="11" stroke="currentColor" strokeWidth="2" />
          <line x1="11" y1="1" x2="11" y2="11" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* 13. Crow's Foot: One-or-Many (|<) */}
        <marker
          id="marker-crow-foot-many"
          viewBox="0 0 16 12"
          refX="14"
          refY="6"
          markerWidth="10"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <line x1="0" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.8" />
          <line x1="6" y1="1" x2="6" y2="11" stroke="currentColor" strokeWidth="2" />
          <path d="M 14 1 L 6 6 L 14 11" fill="none" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* 14. Crow's Foot: Many Plain (<) */}
        <marker
          id="marker-crow-foot-many-plain"
          viewBox="0 0 16 12"
          refX="14"
          refY="6"
          markerWidth="10"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <line x1="0" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.8" />
          <path d="M 14 1 L 6 6 L 14 11" fill="none" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* 15. Crow's Foot: Zero-or-One (O|) */}
        <marker
          id="marker-crow-foot-zero-one"
          viewBox="0 0 20 12"
          refX="18"
          refY="6"
          markerWidth="12"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <line x1="0" y1="6" x2="18" y2="6" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="5" cy="6" r="3.5" fill="#09090b" stroke="currentColor" strokeWidth="2" />
          <line x1="14" y1="1" x2="14" y2="11" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* 16. Crow's Foot: Zero-or-Many (O<) */}
        <marker
          id="marker-crow-foot-zero-many"
          viewBox="0 0 20 12"
          refX="18"
          refY="6"
          markerWidth="12"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <line x1="0" y1="6" x2="18" y2="6" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="5" cy="6" r="3.5" fill="#09090b" stroke="currentColor" strokeWidth="2" />
          <path d="M 17 1 L 9 6 L 17 11" fill="none" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* 17. One Only (|) */}
        <marker
          id="marker-crow-foot-one-only"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <line x1="5" y1="1" x2="5" y2="9" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* 18. UML: Generalization */}
        <marker
          id="marker-uml-generalization"
          viewBox="0 0 14 14"
          refX="12"
          refY="7"
          markerWidth="9"
          markerHeight="9"
          orient="auto-start-reverse"
        >
          <path d="M 2 2 L 12 7 L 2 12 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.8" />
        </marker>

        {/* 19. UML: Composition (เพชรทึบ) */}
        <marker
          id="marker-uml-composition"
          viewBox="0 0 16 12"
          refX="14"
          refY="6"
          markerWidth="10"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 1 6 L 7 1.5 L 13 6 L 7 10.5 Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" />
        </marker>

        {/* 20. UML: Aggregation (เพชรกลวง) */}
        <marker
          id="marker-uml-aggregation"
          viewBox="0 0 16 12"
          refX="14"
          refY="6"
          markerWidth="10"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 1 6 L 7 1.5 L 13 6 L 7 10.5 Z" fill="#09090b" stroke="currentColor" strokeWidth="1.8" />
        </marker>

        {/* 21. UML: Association */}
        <marker
          id="marker-uml-association"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 8 5 L 1 8.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </marker>

        {/* 22. Cross */}
        <marker
          id="marker-cross"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <line x1="2" y1="2" x2="8" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </marker>

        {/* 23. Cross in Circle */}
        <marker
          id="marker-cross-in-circle"
          viewBox="0 0 12 12"
          refX="6"
          refY="6"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <circle cx="6" cy="6" r="4.5" fill="#09090b" stroke="currentColor" strokeWidth="1.5" />
          <line x1="3" y1="6" x2="9" y2="6" stroke="currentColor" strokeWidth="1.2" />
          <line x1="6" y1="3" x2="6" y2="9" stroke="currentColor" strokeWidth="1.2" />
        </marker>

        {/* 24. Double Line Marker */}
        <marker
          id="marker-double-line-marker"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <line x1="3" y1="1" x2="3" y2="9" stroke="currentColor" strokeWidth="2" />
          <line x1="7" y1="1" x2="7" y2="9" stroke="currentColor" strokeWidth="2" />
        </marker>
      </defs>
    </svg>
  );
}
