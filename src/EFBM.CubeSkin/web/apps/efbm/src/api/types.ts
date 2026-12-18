/**
 * EFBM 运维页的接口结构。
 *
 * 后端返回的字段名刻意写成小写（页面直接 data.items 访问），这里按实际响应逐条登记，
 * 避免四个页面里散落的 ref<any> —— 后端改名时 TypeScript 能直接指出断点。
 */

/** 统一响应体，code === 0 为成功 */
export interface ApiResult<T = unknown> {
  code: number;
  message?: string;
  data?: T;
}

/** 四个运维页共用的权限探测结果 */
export interface Capability {
  canWrite: boolean;
  canDelete: boolean;
  operatorName?: string;
}

// ---------------------------------------------------------------- 数据维护

export interface ReplayRangeRequest {
  from: string;
  to: string;
  limit: number;
}

export interface MarkRequest {
  id: string;
  status: number;
  remark: string;
}

export interface ExportRequest {
  from: string;
  to: string;
}

export interface ExportInfo {
  ticketId: string;
  rowCount?: number;
  filePath?: string;
  sha256?: string;
  expiresAt?: string;
}

// ---------------------------------------------------------------- 故障处置

export interface FaultItem {
  id: number;
  deviceId: string;
  message: string;
  occurredAt: string;
  duration: string;
  eventKey: string;
}

export interface QueryOpenData {
  items: FaultItem[];
  total: number;
  page: number;
  totalPages: number;
}

// ---------------------------------------------------------------- 消费组监控

export interface QueueGroup {
  name: string;
  isPersistGroup?: boolean;
  isSlowest?: boolean;
  isZombie?: boolean;
  registered?: boolean;
  systemName?: string;
  owner?: string;
  registeredEnabled?: boolean;
  consumers?: number;
  activeConsumers?: number;
  pending?: number;
  lagText?: string;
  idleText?: string;
  lastDeliveredId?: string;
  advice?: string;
}

export interface TrimInfo {
  lastRun?: string;
  watermarkId?: number | string;
  trimmed?: number;
  message?: string;
}

export interface SafeTrimInfo {
  enabled?: boolean;
  intervalSeconds?: number;
  minRetentionDays?: number;
}

export interface QueueSnapshot {
  connected: boolean;
  error?: string;
  unregistered?: string[];
  groups?: QueueGroup[];
  redisVersion?: string;
  usedMemory?: string;
  length?: number | null;
  streamKey?: string;
  publishRate?: number | null;
  totalLag?: number | null;
  totalPending?: number | null;
  sampledAt?: string;
  trim?: TrimInfo;
  safeTrim?: SafeTrimInfo;
  firstId?: string;
  lastId?: string;
  lastGenerated?: string;
  persistGroup?: string;
  redisRole?: string;
  connectedClients?: number | null;
}

// ---------------------------------------------------------------- 字段演进

export interface UnknownField {
  event: string;
  eventText: string;
  fieldName: string;
  count: number;
  firstSeen?: string;
  lastSeen?: string;
  inferredType: string;
  sample?: string;
  sampleDeviceId?: string;
  sampleEventId?: number;
}

export interface KnownField {
  event: string;
  eventText: string;
  fieldName: string;
  displayName?: string;
  jsonType: string;
  solidified?: boolean;
  column?: string;
  source: string;
  /** 只有现场补登的来源才有字典 Id；代码字典没有 */
  dictId?: number;
  remark?: string;
}

export interface RegisteredField extends KnownField {
  dictId: number;
}

export interface HitField {
  event: string;
  eventText: string;
  fieldName: string;
  count: number;
}

export interface ScanData {
  from: string;
  to: string;
  days: number;
  maxRows: number;
  scannedRows: number;
  truncated: boolean;
  jsonTypes: string[];
  unknown: UnknownField[];
  known: KnownField[];
  registered: RegisteredField[];
  hit: HitField[];
}

export interface RegisterPayload {
  id: number;
  eventName: string;
  fieldName: string;
  displayName: string;
  jsonType: string;
  solidified: boolean;
  remark: string;
}

export interface BackfillPayload {
  eventName: string;
  fieldName: string;
  days: number;
  dryRun: boolean;
  afterId: number;
}

export interface BackfillResult {
  fields?: string[];
  scanned?: number;
  updated?: number;
  failed?: number;
  dryRun?: boolean;
  truncated?: boolean;
  lastId?: number;
}
