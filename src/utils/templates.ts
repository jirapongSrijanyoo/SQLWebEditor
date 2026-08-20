import { TableData } from '../types/db';

export interface TemplateData {
  name: string;
  projectName: string;
  description: string;
  nodes: {
    id: string;
    type: string;
    position: { x: number; y: number };
    data: TableData;
  }[];
  edges: {
    id: string;
    source: string;
    target: string;
    sourceHandle: string;
    targetHandle: string;
    type: string;
    selected?: boolean;
    data: {
      waypoints: { id: string; x: number; y: number }[];
      sourceMarker: string;
      targetMarker: string;
      lineStyle: string;
      routing: string;
      sourceColumnId: string;
      targetColumnId: string;
    };
  }[];
}

export const TEMPLATES: Record<string, TemplateData> = {
  ecommerce: {
    name: 'E-Commerce System',
    projectName: 'e_commerce_db',
    description: 'ระบบร้านค้าออนไลน์ ประกอบด้วย ตารางลูกค้า, คำสั่งซื้อ, สินค้า, หมวดหมู่ และรายการสินค้าในคำสั่งซื้อ',
    nodes: [
      {
        id: 'tbl_users',
        type: 'databaseTable',
        position: { x: 50, y: 50 },
        data: {
          id: 'tbl_users',
          name: 'users',
          columns: [
            { id: 'u_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'u_user', name: 'username', type: 'VARCHAR', length: '50', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'u_email', name: 'email', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'u_pass', name: 'password', type: 'VARCHAR', length: '255', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'u_created', name: 'created_at', type: 'TIMESTAMP', length: '', isPK: false, isFK: false, isAI: false, isNullable: true },
          ],
        },
      },
      {
        id: 'tbl_orders',
        type: 'databaseTable',
        position: { x: 520, y: 50 },
        data: {
          id: 'tbl_orders',
          name: 'orders',
          columns: [
            { id: 'o_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'o_uid', name: 'user_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'o_date', name: 'order_date', type: 'DATETIME', length: '', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'o_status', name: 'status', type: 'VARCHAR', length: '20', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'o_total', name: 'total_amount', type: 'DECIMAL', length: '10,2', isPK: false, isFK: false, isAI: false, isNullable: false },
          ],
        },
      },
      {
        id: 'tbl_order_items',
        type: 'databaseTable',
        position: { x: 520, y: 380 },
        data: {
          id: 'tbl_order_items',
          name: 'order_items',
          columns: [
            { id: 'oi_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'oi_oid', name: 'order_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'oi_pid', name: 'product_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'oi_qty', name: 'quantity', type: 'INT', length: '', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'oi_price', name: 'price', type: 'DECIMAL', length: '10,2', isPK: false, isFK: false, isAI: false, isNullable: false },
          ],
        },
      },
      {
        id: 'tbl_products',
        type: 'databaseTable',
        position: { x: 50, y: 380 },
        data: {
          id: 'tbl_products',
          name: 'products',
          columns: [
            { id: 'p_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'p_name', name: 'name', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'p_price', name: 'price', type: 'DECIMAL', length: '10,2', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'p_stock', name: 'stock_quantity', type: 'INT', length: '', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'p_catid', name: 'category_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: true },
          ],
        },
      },
      {
        id: 'tbl_categories',
        type: 'databaseTable',
        position: { x: 50, y: 680 },
        data: {
          id: 'tbl_categories',
          name: 'categories',
          columns: [
            { id: 'c_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'c_name', name: 'name', type: 'VARCHAR', length: '50', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'c_parent', name: 'parent_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: true },
          ],
        },
      },
    ],
    edges: [
      {
        id: 'edge_users_orders',
        source: 'tbl_users',
        target: 'tbl_orders',
        sourceHandle: 'u_id-right',
        targetHandle: 'o_uid-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'u_id',
          targetColumnId: 'o_uid',
        },
      },
      {
        id: 'edge_orders_items',
        source: 'tbl_orders',
        target: 'tbl_order_items',
        sourceHandle: 'o_id-right',
        targetHandle: 'oi_oid-right',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'o_id',
          targetColumnId: 'oi_oid',
        },
      },
      {
        id: 'edge_products_items',
        source: 'tbl_products',
        target: 'tbl_order_items',
        sourceHandle: 'p_id-right',
        targetHandle: 'oi_pid-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'p_id',
          targetColumnId: 'oi_pid',
        },
      },
      {
        id: 'edge_categories_products',
        source: 'tbl_categories',
        target: 'tbl_products',
        sourceHandle: 'c_id-right',
        targetHandle: 'p_catid-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-zero-one',
          targetMarker: 'crow-foot-zero-many',
          lineStyle: 'dashed',
          routing: 'bezier',
          sourceColumnId: 'c_id',
          targetColumnId: 'p_catid',
        },
      },
    ],
  },
  blog: {
    name: 'Blog & Content System',
    projectName: 'blog_database',
    description: 'ระบบบทความและบล็อก ประกอบด้วย ข้อมูลผู้เขียน, บทความ, คอมเมนต์ และหมวดหมู่',
    nodes: [
      {
        id: 'tbl_authors',
        type: 'databaseTable',
        position: { x: 50, y: 80 },
        data: {
          id: 'tbl_authors',
          name: 'authors',
          columns: [
            { id: 'a_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'a_name', name: 'name', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'a_bio', name: 'bio', type: 'TEXT', length: '', isPK: false, isFK: false, isAI: false, isNullable: true },
          ],
        },
      },
      {
        id: 'tbl_posts',
        type: 'databaseTable',
        position: { x: 520, y: 80 },
        data: {
          id: 'tbl_posts',
          name: 'posts',
          columns: [
            { id: 'p_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'p_title', name: 'title', type: 'VARCHAR', length: '150', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'p_body', name: 'content', type: 'LONGTEXT', length: '', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'p_aid', name: 'author_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'p_cid', name: 'category_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: true },
          ],
        },
      },
      {
        id: 'tbl_comments',
        type: 'databaseTable',
        position: { x: 990, y: 80 },
        data: {
          id: 'tbl_comments',
          name: 'comments',
          columns: [
            { id: 'com_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'com_post', name: 'post_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'com_author', name: 'author_name', type: 'VARCHAR', length: '50', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'com_body', name: 'content', type: 'TEXT', length: '', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'com_date', name: 'created_at', type: 'TIMESTAMP', length: '', isPK: false, isFK: false, isAI: false, isNullable: true },
          ],
        },
      },
      {
        id: 'tbl_blog_cats',
        type: 'databaseTable',
        position: { x: 520, y: 440 },
        data: {
          id: 'tbl_blog_cats',
          name: 'categories',
          columns: [
            { id: 'bc_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'bc_name', name: 'name', type: 'VARCHAR', length: '50', isPK: false, isFK: false, isAI: false, isNullable: false },
          ],
        },
      },
    ],
    edges: [
      {
        id: 'edge_author_posts',
        source: 'tbl_authors',
        target: 'tbl_posts',
        sourceHandle: 'a_id-right',
        targetHandle: 'p_aid-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'a_id',
          targetColumnId: 'p_aid',
        },
      },
      {
        id: 'edge_posts_comments',
        source: 'tbl_posts',
        target: 'tbl_comments',
        sourceHandle: 'p_id-right',
        targetHandle: 'com_post-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-zero-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'p_id',
          targetColumnId: 'com_post',
        },
      },
      {
        id: 'edge_cats_posts',
        source: 'tbl_blog_cats',
        target: 'tbl_posts',
        sourceHandle: 'bc_id-right',
        targetHandle: 'p_cid-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-zero-one',
          targetMarker: 'crow-foot-zero-many',
          lineStyle: 'dashed',
          routing: 'bezier',
          sourceColumnId: 'bc_id',
          targetColumnId: 'p_cid',
        },
      },
    ],
  },
  saas: {
    name: 'SaaS Subscription System',
    projectName: 'saas_platform_db',
    description: 'ระบบสมาชิก SaaS ประกอบด้วย องค์กร, ผู้ใช้, แพ็กเกจ และประวัติใบแจ้งหนี้',
    nodes: [
      {
        id: 'tbl_orgs',
        type: 'databaseTable',
        position: { x: 50, y: 60 },
        data: {
          id: 'tbl_orgs',
          name: 'organizations',
          columns: [
            { id: 'org_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'org_name', name: 'name', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'org_slug', name: 'slug', type: 'VARCHAR', length: '50', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'org_plan', name: 'plan_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
          ],
        },
      },
      {
        id: 'tbl_saas_users',
        type: 'databaseTable',
        position: { x: 520, y: 60 },
        data: {
          id: 'tbl_saas_users',
          name: 'users',
          columns: [
            { id: 'su_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'su_org', name: 'org_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'su_email', name: 'email', type: 'VARCHAR', length: '100', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'su_role', name: 'role', type: 'ENUM', length: "'admin','member'", isPK: false, isFK: false, isAI: false, isNullable: false },
          ],
        },
      },
      {
        id: 'tbl_plans',
        type: 'databaseTable',
        position: { x: 50, y: 380 },
        data: {
          id: 'tbl_plans',
          name: 'plans',
          columns: [
            { id: 'plan_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'plan_name', name: 'name', type: 'VARCHAR', length: '50', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'plan_price', name: 'price_monthly', type: 'DECIMAL', length: '10,2', isPK: false, isFK: false, isAI: false, isNullable: false },
          ],
        },
      },
      {
        id: 'tbl_invoices',
        type: 'databaseTable',
        position: { x: 520, y: 380 },
        data: {
          id: 'tbl_invoices',
          name: 'invoices',
          columns: [
            { id: 'inv_id', name: 'id', type: 'INT', length: '', isPK: true, isFK: false, isAI: true, isNullable: false },
            { id: 'inv_org', name: 'org_id', type: 'INT', length: '', isPK: false, isFK: true, isAI: false, isNullable: false },
            { id: 'inv_amount', name: 'amount', type: 'DECIMAL', length: '10,2', isPK: false, isFK: false, isAI: false, isNullable: false },
            { id: 'inv_status', name: 'status', type: 'VARCHAR', length: '20', isPK: false, isFK: false, isAI: false, isNullable: false },
          ],
        },
      },
    ],
    edges: [
      {
        id: 'edge_org_users',
        source: 'tbl_orgs',
        target: 'tbl_saas_users',
        sourceHandle: 'org_id-right',
        targetHandle: 'su_org-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'org_id',
          targetColumnId: 'su_org',
        },
      },
      {
        id: 'edge_plan_orgs',
        source: 'tbl_plans',
        target: 'tbl_orgs',
        sourceHandle: 'plan_id-right',
        targetHandle: 'org_plan-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'plan_id',
          targetColumnId: 'org_plan',
        },
      },
      {
        id: 'edge_org_invoices',
        source: 'tbl_orgs',
        target: 'tbl_invoices',
        sourceHandle: 'org_id-right',
        targetHandle: 'inv_org-left',
        type: 'relationEdge',
        data: {
          waypoints: [],
          sourceMarker: 'crow-foot-one',
          targetMarker: 'crow-foot-many',
          lineStyle: 'solid',
          routing: 'bezier',
          sourceColumnId: 'org_id',
          targetColumnId: 'inv_org',
        },
      },
    ],
  },
};
