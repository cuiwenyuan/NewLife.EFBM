<template>
  <div class="efbm-page">
    <div class="toolbar">
      <div class="left">
        <el-button size="small" :loading="loading" @click="refresh">立即刷新</el-button>
        <el-checkbox v-model="autoRefresh">自动刷新（10 秒）</el-checkbox>
        <span class="updated">sampledAt：{{ sampledAt || '—' }}</span>
      </div>
      <span class="who">{{ who }}</span>
    </div>

    <el-alert
      v-if="!connected && error"
      type="error"
      :closable="false"
      show-icon
      class="alert"
      title="取不到队列指标"
    >
      <div>{{ error }}</div>
      <div class="hint">
        纯日志模式（<code>EFBM:RedisEnabled=false</code>）下没有共享流，本页没有可监控的对象；这是配置结果，不是故障。
      </div>
    </el-alert>

    <el-alert
      v-if="unregistered.length"
      type="warning"
      :closable="false"
      show-icon
      class="alert"
      title="发现未登记的消费组"
    >
      <div>
        共 <b>{{ unregistered.length }}</b> 个：
        <code>{{ unregistered.join('、') }}</code>。
        未登记的组没有责任人，出问题时不知道找谁；请到「消费组登记」页补登记（组名必须为
        <code>efbm-系统名</code>）。
      </div>
    </el-alert>

    <el-row :gutter="16" class="stats">
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" :class="['stat', connected ? 'ok' : 'bad']">
          <div class="stat-label">连接</div>
          <div class="stat-value">{{ connected ? '已连接' : '不可用' }}</div>
          <div class="stat-sub">Redis {{ redisVersion || '版本未知' }} · 内存 {{ usedMemory || '—' }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <div class="stat-label">Stream 长度</div>
          <div class="stat-value">{{ length ?? '—' }}</div>
          <div class="stat-sub">{{ streamKey || '—' }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <div class="stat-label">积压（Lag）</div>
          <div class="stat-value">{{ totalLag ?? '—' }}</div>
          <div class="stat-sub">待投递 {{ totalPending ?? '—' }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <div class="stat-label">发布速率</div>
          <div class="stat-value">{{ rateText }}</div>
          <div class="stat-sub">条 / 秒</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="card">
      <template #header>
        <div class="card-head"><span>消费组</span></div>
      </template>
      <el-table :data="groups" border stripe size="default" empty-text="没有消费组：还没有任何报文写入，或 Redis 不可用">
        <el-table-column label="消费组" min-width="220">
          <template #default="{ row }">
            <b>{{ row.name }}</b>
            <el-tag v-if="row.isPersistGroup" size="small" type="success" class="tag">本系统落库组</el-tag>
            <el-tag v-if="row.isSlowest" size="small" type="warning" class="tag">最慢组</el-tag>
            <el-tag v-if="row.isZombie" size="small" type="danger" class="tag">僵尸组</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="责任人" min-width="160">
          <template #default="{ row }">
            <template v-if="row.registered">
              <div>{{ row.systemName }}</div>
              <div v-if="row.owner" class="sub">{{ row.owner }}</div>
              <el-tag v-if="!row.registeredEnabled" size="small" type="warning">已停用</el-tag>
            </template>
            <span v-else-if="row.isPersistGroup" class="sub">本系统内部</span>
            <el-tag v-else size="small" type="info">未登记</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="consumers" label="消费者" width="90" />
        <el-table-column prop="activeConsumers" label="活跃" width="80" />
        <el-table-column prop="pending" label="待投递" width="90" />
        <el-table-column prop="lagText" label="积压" width="100" />
        <el-table-column prop="idleText" label="空闲" width="100" />
        <el-table-column label="最后投递 ID" width="180">
          <template #default="{ row }"><span class="mono">{{ row.lastDeliveredId ?? '—' }}</span></template>
        </el-table-column>
        <el-table-column label="建议" min-width="200">
          <template #default="{ row }"><span class="sub">{{ row.advice || '' }}</span></template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-row :gutter="16">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>安全裁剪</span></div>
          </template>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="状态">
              {{ safeTrim.enabled ? '已启用' : '未启用' }}（EFBM:SafeTrimEnabled）
            </el-descriptions-item>
            <el-descriptions-item label="检查间隔">{{ dash(safeTrim.intervalSeconds) }} 秒</el-descriptions-item>
            <el-descriptions-item label="保留期">{{ dash(safeTrim.minRetentionDays) }} 天内的数据绝不删除</el-descriptions-item>
            <el-descriptions-item label="上次执行">{{ trim.lastRun || '尚未执行' }}</el-descriptions-item>
            <el-descriptions-item label="水位 ID">{{ dash(trim.watermarkId) }}</el-descriptions-item>
            <el-descriptions-item label="已裁剪">{{ dash(trim.trimmed) }} 条</el-descriptions-item>
            <el-descriptions-item label="说明">{{ dash(trim.message) }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>Stream 概况</span></div>
          </template>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="Stream 键">{{ dash(streamKey) }}</el-descriptions-item>
            <el-descriptions-item label="首条 ID">{{ dash(firstId) }}</el-descriptions-item>
            <el-descriptions-item label="末条 ID">{{ dash(lastId) }}</el-descriptions-item>
            <el-descriptions-item label="最后生成">{{ dash(lastGenerated) }}</el-descriptions-item>
            <el-descriptions-item label="落库组">{{ dash(persistGroup) }}</el-descriptions-item>
            <el-descriptions-item label="Redis 角色">{{ dash(redisRole) }}</el-descriptions-item>
            <el-descriptions-item label="连接客户端">{{ dash(connectedClients) }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { apiGet, describeError } from '../../../api/admin';

  defineOptions({ name: 'EfbmQueueMonitorPage' });

  const PREFIX = '/api/Efbm/QueueMonitor';
  const REFRESH_KEY = 'efbm.queueMonitor.autoRefresh';

  interface Capability {
    canWrite: boolean;
    canDelete: boolean;
    operatorName?: string;
  }

  const loading = ref(false);
  const who = ref('读取登录态…');
  const autoRefresh = ref(localStorage.getItem(REFRESH_KEY) !== '0');

  const connected = ref(false);
  const error = ref('');
  const unregistered = ref<string[]>([]);
  const groups = ref<any[]>([]);
  const redisVersion = ref('');
  const usedMemory = ref('');
  const length = ref<number | null>(null);
  const streamKey = ref('');
  const publishRate = ref<number | null>(null);
  const totalLag = ref<number | null>(null);
  const totalPending = ref<number | null>(null);
  const sampledAt = ref('');
  const trim = ref<any>({});
  const safeTrim = ref<any>({});
  const firstId = ref('');
  const lastId = ref('');
  const lastGenerated = ref('');
  const persistGroup = ref('');
  const redisRole = ref('');
  const connectedClients = ref<number | null>(null);

  const rateText = computed(() =>
    publishRate.value === null || publishRate.value === undefined ? '—' : Number(publishRate.value).toFixed(2),
  );

  const dash = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : (v as string));

  function render(d: any) {
    connected.value = !!d.connected;
    error.value = d.error || '';
    unregistered.value = d.unregistered || [];
    groups.value = d.groups || [];

    redisVersion.value = d.redisVersion || '';
    usedMemory.value = d.usedMemory || '';
    length.value = d.length ?? null;
    streamKey.value = d.streamKey || '';
    publishRate.value = d.publishRate ?? null;
    totalLag.value = d.totalLag ?? null;
    totalPending.value = d.totalPending ?? null;
    sampledAt.value = (d.sampledAt || '').slice(11);
    trim.value = d.trim || {};
    safeTrim.value = d.safeTrim || {};
    firstId.value = d.firstId || '';
    lastId.value = d.lastId || '';
    lastGenerated.value = d.lastGenerated || '';
    persistGroup.value = d.persistGroup || '';
    redisRole.value = d.redisRole || '';
    connectedClients.value = d.connectedClients ?? null;
  }

  /** 操作人名取后端 Capability（既有端点，和另外三页同源），不再写死「已登录」 */
  async function loadCapability() {
    try {
      const json = await apiGet<Capability>(`${PREFIX}/Capability`);
      const name = json.code === 0 ? String(json.data?.operatorName || '').trim() : '';
      if (name) who.value = name;
    } catch (e) {
      // 401 由官方 client 跳转，refresh 里会标记未登录；这里不该盖掉网络错误提示
      console.warn('读取操作人失败', e);
    }
  }

  async function refresh() {
    loading.value = true;
    try {
      const json = await apiGet<any>(`${PREFIX}/Snapshot`);
      if (!json || json.code !== 0 || !json.data) return;
      render(json.data);
    } catch (e) {
      const { kind, text } = describeError(e);
      if (kind === 'unauthorized') {
        // 跳转由 client 负责。不要把 Redis 未启用的提示文案套到 401 上，那会误导排障
        who.value = '未登录';
        connected.value = false;
      } else {
        // 一次网络抖动不该把监控页刷成空白，保留上一次数据
        console.warn('刷新消费组指标失败', text);
      }
    } finally {
      loading.value = false;
    }
  }

  let timer: number | undefined;

  function startTimer() {
    stopTimer();
    timer = window.setInterval(() => {
      if (autoRefresh.value) refresh();
    }, 10000);
  }

  function stopTimer() {
    if (timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  }

  watch(autoRefresh, (v) => localStorage.setItem(REFRESH_KEY, v ? '1' : '0'));

  onMounted(async () => {
    await loadCapability();
    await refresh();
    startTimer();
  });

  onBeforeUnmount(stopTimer);
</script>

<style scoped>
  .efbm-page {
    padding: 4px;
  }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .toolbar .left {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .updated,
  .who {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .alert {
    margin-bottom: 12px;
  }

  .hint {
    margin-top: 4px;
    opacity: 0.8;
    font-size: 12px;
  }

  .stats {
    margin-bottom: 16px;
  }

  .stat {
    text-align: center;
    border-top: 3px solid var(--el-color-primary);
  }

  .stat.ok {
    border-top-color: var(--el-color-success);
  }

  .stat.bad {
    border-top-color: var(--el-color-danger);
  }

  .stat-label {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .stat-value {
    margin: 6px 0 2px;
    font-size: 22px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .stat-sub {
    color: var(--el-text-color-secondary);
    font-size: 12px;
    word-break: break-all;
  }

  .card {
    margin-bottom: 16px;
  }

  .card-head {
    font-weight: 600;
  }

  .tag {
    margin-left: 6px;
  }

  .mono {
    font-family: var(--el-font-family-mono, monospace);
    font-size: 12px;
  }

  .sub {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
</style>
