import { TableData, ColumnData } from '../types/db';

export type SQLDialect = 'mysql' | 'sqlite' | 'mongodb' | 'prisma';

export interface SQLGenerationOptions {
  dialect?: SQLDialect;
  selectedTableIds?: string[];
  includeDatabase?: boolean;
  includeForeignKeys?: boolean;
}

// PascalCase converter for Mongoose/Prisma models
const toPascalCase = (str: string): string => {
  return str
    .replace(/[^a-zA-Z0-9_]/g, '')
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
};

// camelCase converter for Mongoose/Prisma fields
const toCamelCase = (str: string): string => {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
};

// Escapes identifiers for SQL dialects
export const escapeIdentifier = (name: string, dialect: SQLDialect): string => {
  const cleanName = name.trim().replace(/\s+/g, '_');
  if (dialect === 'mysql') return `\`${cleanName}\``;
  if (dialect === 'sqlite') return `"${cleanName}"`;
  return cleanName;
};

// Map types for MySQL DDL
const formatMySQLType = (col: ColumnData): string => {
  let typeStr = col.type;
  if (col.length) {
    typeStr += `(${col.length})`;
  }
  return typeStr;
};

// Map column definitions for MySQL
const generateMySQLColumn = (col: ColumnData): string => {
  let def = `  \`${col.name}\` ${formatMySQLType(col)}`;
  if (!col.isNullable || col.isPK) {
    def += ' NOT NULL';
  } else {
    def += ' NULL';
  }
  if (col.isAI && ['INT', 'BIGINT'].includes(col.type)) {
    def += ' AUTO_INCREMENT';
  }
  return def;
};

/**
 * Single table MySQL DDL Generator
 */
export const generateTableSQL = (table: TableData, edges: any[], dialect: SQLDialect = 'mysql'): string => {
  if (dialect === 'sqlite') {
    // Generate isolated SQLite block (without FK constraints if tablesMap is absent, fallback)
    const lines: string[] = [];
    const pkCols = table.columns.filter((c) => c.isPK);
    const hasSingleAI = pkCols.length === 1 && pkCols[0].isAI;

    table.columns.forEach((col) => {
      let typeStr = 'TEXT';
      if (['INT', 'BIGINT'].includes(col.type)) {
        typeStr = 'INTEGER';
      } else if (['DECIMAL', 'FLOAT', 'DOUBLE'].includes(col.type)) {
        typeStr = 'REAL';
      } else if (col.type === 'BOOLEAN') {
        typeStr = 'INTEGER';
      } else if (col.type === 'BLOB') {
        typeStr = 'BLOB';
      }

      let colDef = `  "${col.name}" ${typeStr}`;
      if (col.isPK && col.isAI && hasSingleAI) {
        colDef += ' PRIMARY KEY AUTOINCREMENT';
      } else {
        colDef += !col.isNullable || col.isPK ? ' NOT NULL' : ' NULL';
      }
      lines.push(colDef);
    });

    if (pkCols.length > 0 && !hasSingleAI) {
      lines.push(`  PRIMARY KEY (${pkCols.map((c) => `"${c.name}"`).join(', ')})`);
    }

    return `CREATE TABLE IF NOT EXISTS "${table.name}" (\n${lines.join(',\n')}\n);`;
  }

  // MySQL definition
  const lines: string[] = [];
  table.columns.forEach((col) => {
    lines.push(generateMySQLColumn(col));
  });
  const pkCols = table.columns.filter((c) => c.isPK);
  if (pkCols.length > 0) {
    lines.push(`  PRIMARY KEY (${pkCols.map((c) => `\`${c.name}\``).join(', ')})`);
  }
  return `CREATE TABLE IF NOT EXISTS \`${table.name}\` (\n${lines.join(',\n')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;
};

// Generates Mongoose MongoDB Schemas
const generateMongoDBProject = (projectName: string, tablesMap: Map<string, TableData>, edges: any[]): string => {
  let code = `/**\n * MongoDB / Mongoose Schemas\n * Database: ${projectName}\n * Generated: ${new Date().toLocaleString()}\n */\n\n`;
  code += `const mongoose = require('mongoose');\nconst { Schema } = mongoose;\n\n`;

  tablesMap.forEach((table) => {
    code += `// ==========================================\n`;
    code += `// ${table.name} Schema\n`;
    code += `// ==========================================\n`;
    code += `const ${table.name}Schema = new Schema({\n`;

    const fields: string[] = [];
    table.columns.forEach((col) => {
      // MongoDB native _id usually represents the primary key
      if (col.isPK && col.name === 'id') return;

      let typeName = 'String';
      if (['INT', 'BIGINT', 'DECIMAL', 'FLOAT', 'DOUBLE'].includes(col.type)) {
        typeName = 'Number';
      } else if (['DATE', 'DATETIME', 'TIMESTAMP'].includes(col.type)) {
        typeName = 'Date';
      } else if (col.type === 'BOOLEAN') {
        typeName = 'Boolean';
      } else if (col.type === 'BLOB') {
        typeName = 'Buffer';
      }

      // If this column references another table as a foreign key
      const edge = edges.find((e) => e.target === table.id && e.data?.targetColumnId === col.id);
      if (edge) {
        const parentTable = tablesMap.get(edge.source);
        if (parentTable) {
          const parentModel = toPascalCase(parentTable.name);
          fields.push(`  ${col.name}: {\n    type: Schema.Types.ObjectId,\n    ref: '${parentModel}',\n    required: ${!col.isNullable ? 'true' : 'false'}\n  }`);
          return;
        }
      }

      let fieldStr = `  ${col.name}: {\n    type: ${typeName}`;
      if (!col.isNullable) {
        fieldStr += `,\n    required: true`;
      }
      if (col.isPK) {
        fieldStr += `,\n    unique: true`;
      }
      fieldStr += `\n  }`;
      fields.push(fieldStr);
    });

    code += fields.join(',\n') + '\n';
    code += `}, {\n  timestamps: true\n});\n\n`;

    const modelName = toPascalCase(table.name);
    code += `const ${modelName} = mongoose.model('${modelName}', ${table.name}Schema);\n`;
    code += `module.exports.${modelName} = ${modelName};\n\n`;
  });

  return code;
};

// Generates schema.prisma
const generatePrismaProject = (projectName: string, tablesMap: Map<string, TableData>, edges: any[]): string => {
  let code = `// Prisma Schema\n`;
  code += `// Database: ${projectName}\n`;
  code += `// Generated: ${new Date().toLocaleString()}\n\n`;

  code += `datasource db {\n  provider = "mysql"\n  url      = env("DATABASE_URL")\n}\n\n`;
  code += `generator client {\n  provider = "prisma-client-js"\n}\n\n`;

  const parentRelationsMap = new Map<string, { childModel: string; fieldName: string }[]>();
  tablesMap.forEach((table) => {
    parentRelationsMap.set(table.id, []);
  });

  edges.forEach((edge) => {
    const parentTable = tablesMap.get(edge.source);
    const childTable = tablesMap.get(edge.target);
    if (parentTable && childTable) {
      parentRelationsMap.get(parentTable.id)?.push({
        childModel: toPascalCase(childTable.name),
        fieldName: toCamelCase(childTable.name) + 's',
      });
    }
  });

  tablesMap.forEach((table) => {
    const modelName = toPascalCase(table.name);
    code += `model ${modelName} {\n`;

    const fields: string[] = [];
    table.columns.forEach((col) => {
      let typeName = 'String';
      if (['INT', 'BIGINT'].includes(col.type)) {
        typeName = col.type === 'BIGINT' ? 'BigInt' : 'Int';
      } else if (col.type === 'DECIMAL') {
        typeName = 'Decimal';
      } else if (['FLOAT', 'DOUBLE'].includes(col.type)) {
        typeName = 'Float';
      } else if (['DATE', 'DATETIME', 'TIMESTAMP'].includes(col.type)) {
        typeName = 'DateTime';
      } else if (col.type === 'BOOLEAN') {
        typeName = 'Boolean';
      } else if (col.type === 'BLOB') {
        typeName = 'Bytes';
      }

      if (col.isNullable && !col.isPK) {
        typeName += '?';
      }

      let attributes = '';
      if (col.isPK) {
        attributes += ' @id';
        if (col.isAI) {
          attributes += ' @default(autoincrement())';
        }
      }

      fields.push(`  ${col.name} ${typeName}${attributes}`);
    });

    // Relations: child referencing parent
    edges.forEach((edge) => {
      if (edge.target !== table.id) return;
      const parentTable = tablesMap.get(edge.source);
      if (!parentTable) return;

      const parentCol = parentTable.columns.find((c) => c.id === edge.data?.sourceColumnId);
      const childCol = table.columns.find((c) => c.id === edge.data?.targetColumnId);
      if (!parentCol || !childCol) return;

      const parentModel = toPascalCase(parentTable.name);
      const relationName = toCamelCase(parentTable.name);

      fields.push(`  ${relationName} ${parentModel} @relation(fields: [${childCol.name}], references: [${parentCol.name}])`);
    });

    // Parent side (hasMany relations)
    const childRelations = parentRelationsMap.get(table.id) || [];
    childRelations.forEach((rel) => {
      fields.push(`  ${rel.fieldName} ${rel.childModel}[]`);
    });

    code += fields.join('\n') + '\n';
    code += `}\n\n`;
  });

  return code;
};

// Generates SQLite complete schema DDL with inline FKs
const generateSQLiteProject = (projectName: string, tablesMap: Map<string, TableData>, edges: any[], includeDatabase: boolean): string => {
  let sql = `-- SQLite Database Schema DDL\n`;
  sql += `-- Generated Project: ${projectName}\n`;
  sql += `-- Generated Time: ${new Date().toLocaleString()}\n\n`;

  if (includeDatabase) {
    sql += `-- SQLite database is file-based; no CREATE DATABASE statement needed.\n\n`;
  }

  tablesMap.forEach((table) => {
    sql += `-- Table structure for table "${table.name}"\n`;

    const lines: string[] = [];
    const pkCols = table.columns.filter((c) => c.isPK);
    const hasSingleAI = pkCols.length === 1 && pkCols[0].isAI;

    table.columns.forEach((col) => {
      let typeStr = 'TEXT';
      if (['INT', 'BIGINT'].includes(col.type)) {
        typeStr = 'INTEGER';
      } else if (['DECIMAL', 'FLOAT', 'DOUBLE'].includes(col.type)) {
        typeStr = 'REAL';
      } else if (col.type === 'BOOLEAN') {
        typeStr = 'INTEGER';
      } else if (col.type === 'BLOB') {
        typeStr = 'BLOB';
      }

      let colDef = `  "${col.name}" ${typeStr}`;
      if (col.isPK && col.isAI && hasSingleAI) {
        colDef += ' PRIMARY KEY AUTOINCREMENT';
      } else {
        colDef += !col.isNullable || col.isPK ? ' NOT NULL' : ' NULL';
      }
      lines.push(colDef);
    });

    if (pkCols.length > 0 && !hasSingleAI) {
      const pkNames = pkCols.map((c) => `"${c.name}"`).join(', ');
      lines.push(`  PRIMARY KEY (${pkNames})`);
    }

    // Inline Foreign Keys for SQLite
    edges.forEach((edge) => {
      if (edge.target !== table.id) return;
      const parentTable = tablesMap.get(edge.source);
      if (!parentTable) return;

      const parentCol = parentTable.columns.find((c) => c.id === edge.data?.sourceColumnId);
      const childCol = table.columns.find((c) => c.id === edge.data?.targetColumnId);
      if (!parentCol || !childCol) return;

      lines.push(`  FOREIGN KEY ("${childCol.name}") REFERENCES "${parentTable.name}" ("${parentCol.name}") ON DELETE CASCADE ON UPDATE CASCADE`);
    });

    sql += `CREATE TABLE IF NOT EXISTS "${table.name}" (\n${lines.join(',\n')}\n);\n\n`;
  });

  return sql;
};

/**
 * Creates Project-wide Schema definitions per Dialect and Filter options
 */
export const generateProjectSQL = (
  projectName: string,
  nodes: any[],
  edges: any[],
  options: SQLGenerationOptions = {}
): string => {
  const {
    dialect = 'mysql',
    selectedTableIds = [],
    includeDatabase = true,
    includeForeignKeys = true,
  } = options;

  // Build filtered Map of tables
  const tablesMap = new Map<string, TableData>();
  nodes.forEach((node) => {
    if (node.type === 'databaseTable') {
      const table: TableData = node.data;
      if (selectedTableIds.length === 0 || selectedTableIds.includes(table.id)) {
        tablesMap.set(node.id, table);
      }
    }
  });

  if (dialect === 'mongodb') {
    return generateMongoDBProject(projectName, tablesMap, edges);
  }
  if (dialect === 'prisma') {
    return generatePrismaProject(projectName, tablesMap, edges);
  }
  if (dialect === 'sqlite') {
    return generateSQLiteProject(projectName, tablesMap, edges, includeDatabase);
  }

  // MySQL Generator
  const dbName = projectName.trim().replace(/\s+/g, '_').toLowerCase() || 'my_database';
  let sql = `-- MySQL Database Schema DDL\n`;
  sql += `-- Generated Project: ${projectName}\n`;
  sql += `-- Generated Time: ${new Date().toLocaleString()}\n\n`;

  if (includeDatabase) {
    sql += `CREATE DATABASE IF NOT EXISTS \`${dbName}\`;\n`;
    sql += `USE \`${dbName}\`;\n\n`;
  }

  nodes.forEach((node) => {
    if (node.type !== 'databaseTable') return;
    const table: TableData = node.data;
    if (!tablesMap.has(table.id)) return;

    sql += `-- Table structure for table \`${table.name}\`\n`;
    sql += generateTableSQL(table, edges, 'mysql') + '\n\n';
  });

  if (includeForeignKeys) {
    let fkCount = 0;
    edges.forEach((edge) => {
      const sourceTable = tablesMap.get(edge.source);
      const targetTable = tablesMap.get(edge.target);

      if (!sourceTable || !targetTable) return;

      const sourceCol = sourceTable.columns.find((c) => c.id === edge.data?.sourceColumnId);
      const targetCol = targetTable.columns.find((c) => c.id === edge.data?.targetColumnId);

      if (!sourceCol || !targetCol) return;

      fkCount++;
      const constraintName = `fk_${targetTable.name}_${sourceTable.name}_${fkCount}`;

      sql += `-- Constraints for table \`${targetTable.name}\`\n`;
      sql += `ALTER TABLE \`${targetTable.name}\`\n`;
      sql += `  ADD CONSTRAINT \`${constraintName}\`\n`;
      sql += `  FOREIGN KEY (\`${targetCol.name}\`)\n`;
      sql += `  REFERENCES \`${sourceTable.name}\` (\`${sourceCol.name}\`)\n`;
      sql += `  ON DELETE CASCADE\n`;
      sql += `  ON UPDATE CASCADE;\n\n`;
    });
  }

  return sql;
};
