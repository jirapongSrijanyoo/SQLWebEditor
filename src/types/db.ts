export type DataType = 
  | 'INT' 
  | 'BIGINT'
  | 'VARCHAR' 
  | 'TEXT' 
  | 'LONGTEXT'
  | 'DECIMAL' 
  | 'FLOAT'
  | 'DOUBLE'
  | 'DATE' 
  | 'DATETIME' 
  | 'TIMESTAMP'
  | 'BOOLEAN' 
  | 'BLOB'
  | 'ENUM';

export interface ColumnData {
  id: string;
  name: string;
  type: DataType;
  length: string; // เช่น '255' หรือ '10,2' หรือ ''
  isPK: boolean;  // Primary Key
  isFK: boolean;  // Foreign Key
  isAI: boolean;  // Auto Increment
  isNullable: boolean;
}

export interface TableData extends Record<string, any> {
  id: string;
  name: string;
  columns: ColumnData[];
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
}

export type RelationMarker =
  | 'none'
  | 'arrow' // Standard arrow
  | 'crow-foot-one' // ||
  | 'crow-foot-many' // |<
  | 'crow-foot-many-plain' // <
  | 'crow-foot-zero-one' // O|
  | 'crow-foot-zero-many' // O<
  | 'uml-generalization' // สามเหลี่ยมกลวง
  | 'uml-composition' // เพชรทึบ
  | 'uml-aggregation' // เพชรกลวง
  | 'uml-association' // ลูกศรชี้
  | 'filled-arrow'
  | 'hollow-arrow'
  | 'double-arrow'
  | 'reverse-arrow'
  | 'filled-circle'
  | 'hollow-circle'
  | 'filled-diamond'
  | 'hollow-diamond'
  | 'square-filled'
  | 'square-hollow'
  | 'cross'
  | 'cross-in-circle'
  | 'double-line-marker'
  | 'crow-foot-one-only';

export type LineStyle = 'solid' | 'dashed' | 'double' | 'dotted';

export type RoutingType = 'bezier' | 'straight' | 'step' | 'smoothstep' | 'step-loop' | 'zigzag' | 'scurve';

export interface EdgeRelationData extends Record<string, any> {
  waypoints: Waypoint[];
  sourceMarker: RelationMarker;
  targetMarker: RelationMarker;
  lineStyle: LineStyle;
  routing: RoutingType;
  relationName?: string;
  sourceColumnId: string; // คอลัมน์ต้นทาง
  targetColumnId: string; // คอลัมน์ปลายทาง (FK)
  strokeColor?: string; // สีของเส้น
  strokeWidth?: number; // ความหนาของเส้น
  borderRadius?: number; // รัศมีโค้งมนมุมหักฉาก
}

export interface Project {
  id: string;
  name: string; // ชื่อโปรเจกต์ ซึ่งนำไปใช้เป็นชื่อ Database และชื่อไฟล์
  description?: string;
  updatedAt: string;
}
