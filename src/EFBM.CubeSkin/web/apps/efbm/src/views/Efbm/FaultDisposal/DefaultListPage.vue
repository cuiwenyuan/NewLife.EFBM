<template>
  <div class="efbm-page">
    <el-alert
      v-if="limitTip"
      type="warning"
      :closable="false"
      show-icon
      class="limit-tip"
      :title="limitTip"
    />

    <el-card shadow="never" class="card">
      <template #header>
        <div class="card-head">
          <span>未关闭故障</span>
          <div class="head-right">
            <span class="total">共 {{ total }} 条</span>
            <el-button size="small" :loading="loading" @click="load(page)">刷新</el-button>
          </div>
        </div>
      </template>

      <el-form inline size="default" class="query-form">
        <el-form-item label="设备编号">
          <el-input v-model="query.deviceId" placeholder="留空查全部" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item label="每页">
          <el-select v-model="query.pageSize" style="width: 110px" @change="load(1)">
            <el-option :value="20" label="20" />
            <el-option :value="50" label="50" />
            <el-option :value="100" label="100" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="load(1)">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="items" border stripe size="default" v-loading="loading" empty-text="没有未关闭的故障">
        <el-table-column prop="id" label="编号" width="80" />
        <el-table-column prop="deviceId" label="设备" width="140" />
        <el-table-column prop="message" label="故障信息" min-width="220" show-overflow-tooltip />
        <el-table-column prop="occurredAt" label="发生时间" width="180">
          <template #default="{ row }">{{ row.occurredAt || '—' }}</template>
        </el-table-column>
        <el-table-column prop="duration" label="已持续" width="110">
          <template #default="{ row }">{{ row.duration || '—' }}</template>
        </el-table-column>
        <el-table-column prop="eventKey" label="幂等键" width="180" show-overflow-tooltip>
          <template #default="{ row }"><span class="mono">{{ row.eventKey || '—' }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canWrite" size="small" type="warning" @click="openEditor(row)">手动关闭</el-button>
            <span v-else class="readonly">只读</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-button size="small" :disabled="page <= 1" @click="load(page - 1)">上一页</el-button>
        <span class="page-info">{{ totalPages > 0 ? `第 ${page} / ${totalPages} 页` : '—' }}</span>
        <el-button size="small" :disabled="totalPages === 0 || page >= totalPages" @click="load(page + 1)">
          下一页
        </el-button>
      </div>
    </el-card>

    <el-card shadow="never" class="card result-card">
      <template #header>
        <div class="card-head"><span>执行结果</span></div>
      </template>
      <el-alert
        v-if="result.text"
        :type="result.ok ? 'success' : 'error'"
        :closable="false"
        :title="result.ok ? '成功' : '失败'"
        show-icon
      />
      <pre class="result">{{ result.text || '（尚未执行）' }}</pre>
    </el-card>

    <el-dialog v-model="editor.visible" title="手动关闭故障" width="520px">
      <p class="tip">
        关闭故障 #{{ editor.id }}，原因（必填，写进审计）：
      </p>
      <el-input
        v-model="editor.remark"
        type="textarea"
        :rows="3"
        maxlength="200"
        show-word-limit
        placeholder="例如：设备已报废，现场确认无需处理"
      />
      <p class="tip small">
        关闭后设备侧再上报 <code>FAULT_CLEARED</code> 也不会改回未清除；原因会写进审计日志。
      </p>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="danger" :loading="editor.saving" @click="doClose">确认关闭（不可撤销）</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, reactive, ref } from 'vue';
  import { ElMessage } from 'element-plus';
  import { apiGet, apiPost, describeError, describeResult } from '../../../api/admin';

  defineOptions({ name: 'EfbmFaultDisposalPage' });

  const PREFIX = '/api/Efbm/FaultDisposal';

  interface FaultItem {
    id: number;
    deviceId: string;
    message: string;
    occurredAt: string;
    duration: string;
    eventKey: string;
  }

  const loading = ref(false);
  const canWrite = ref(false);
  const limitTip = ref('');
  const items = ref<FaultItem[]>([]);
  const total = ref(0);
  const page = ref(1);
  const totalPages = ref(0);
  const result = reactive<{ ok: boolean; text: string }>({ ok: true, text: '' });
  const query = reactive({ deviceId: '', pageSize: 20 });
  const editor = reactive({ visible: false, id: 0, remark: '', saving: false });

  function setResult(ok: boolean, text: string) {
    result.ok = ok;
    result.text = text;
  }

  function handle(e: unknown) {
    // 401 由官方 client 清令牌并跳转，文案直接用 describeError 的那句，不再让用户「回首页重新登录」
    const { text } = describeError(e);
    setResult(false, text);
  }

  async function loadCapability() {
    try {
      const json = await apiGet<any>(`${PREFIX}/Capability`);
      if (json.code !== 0) return;
      const cap = json.data || {};
      canWrite.value = !!cap.canWrite;
      if (!canWrite.value) {
        limitTip.value =
          `当前账号（${cap.operatorName || '未知'}）没有修改权限，「手动关闭」按钮已隐藏。` +
          '如需处置故障，请联系管理员在「系统管理 → 角色」中授予对应权限。';
      }
    } catch (e) {
      handle(e);
    }
  }

  async function load(target = 1) {
    loading.value = true;
    try {
      const url =
        `${PREFIX}/QueryOpen?page=${target || 1}` +
        `&pageSize=${encodeURIComponent(String(query.pageSize))}` +
        `&deviceId=${encodeURIComponent(query.deviceId.trim())}`;
      const json = await apiGet<any>(url);
      if (json.code !== 0) return setResult(false, json.message || '查询失败');

      const d = json.data || {};
      items.value = d.items || [];
      page.value = d.page || 1;
      totalPages.value = d.totalPages || 0;
      total.value = d.total ?? 0;
    } catch (e) {
      handle(e);
    } finally {
      loading.value = false;
    }
  }

  function openEditor(row: FaultItem) {
    editor.visible = true;
    editor.id = row.id;
    editor.remark = '';
  }

  async function doClose() {
    const remark = editor.remark.trim();
    if (!remark) return ElMessage.warning('关闭原因必填');

    editor.saving = true;
    try {
      const json = await apiPost(`${PREFIX}/Close`, { id: editor.id, remark }, 'Close');
      const r = describeResult(json);
      setResult(r.ok, r.text);
      if (r.ok) {
        editor.visible = false;
        await load(page.value > 1 && items.value.length === 1 ? page.value - 1 : page.value);
      }
    } catch (e) {
      handle(e);
    } finally {
      editor.saving = false;
    }
  }

  onMounted(async () => {
    await loadCapability();
    await load(1);
  });
</script>

<style scoped>
  .efbm-page {
    padding: 4px;
  }

  .limit-tip {
    margin-bottom: 16px;
  }

  .card {
    margin-bottom: 16px;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-weight: 600;
  }

  .head-right {
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 400;
  }

  .total {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  .query-form {
    margin-bottom: 4px;
  }

  .mono {
    font-family: var(--el-font-family-mono, monospace);
    font-size: 12px;
  }

  .readonly {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .pager {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 12px;
  }

  .page-info {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  .tip {
    margin: 0 0 10px;
    color: var(--el-text-color-regular);
    font-size: 13px;
    line-height: 1.6;
  }

  .tip.small {
    margin: 10px 0 0;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  .result-card .result {
    margin: 12px 0 0;
    padding: 12px;
    min-height: 72px;
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-light);
    color: var(--el-text-color-regular);
    font-size: 13px;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style>
