<template>
  <div class="efbm-page" v-loading="loading">
    <el-alert
      v-if="limitTip"
      type="warning"
      :closable="false"
      show-icon
      class="limit-tip"
      :title="limitTip"
    />

    <el-row :gutter="16">
      <!-- 1. 按区间批量重放 -->
      <el-col :xs="24" :lg="12">
        <el-card v-if="canWrite" shadow="never" class="card">
          <template #header>
            <div class="card-head">
              <span>按区间批量重放</span>
              <el-tag size="small" type="warning">写操作</el-tag>
            </div>
          </template>
          <p class="tip">按接收时间补数，单次上限默认 500、最多 2000；超出会截断并在结果里说明。</p>
          <el-form label-position="top" size="default">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="起始时间">
                  <el-date-picker
                    v-model="replay.from"
                    type="datetime"
                    placeholder="选择起始时间"
                    value-format="YYYY-MM-DDTHH:mm:ss"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="结束时间">
                  <el-date-picker
                    v-model="replay.to"
                    type="datetime"
                    placeholder="选择结束时间"
                    value-format="YYYY-MM-DDTHH:mm:ss"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="条数上限（0 = 默认 500）">
              <el-input-number v-model="replay.limit" :min="0" :max="2000" style="width: 100%" />
            </el-form-item>
            <el-button type="warning" @click="askReplay">开始重放</el-button>
            <div v-if="confirm === 'replay'" class="confirm-bar">
              <span>确认按该区间批量重放？会产生新消息并推入共享流。</span>
              <el-button type="danger" size="small" @click="doReplay">确认重放</el-button>
              <el-button size="small" @click="confirm = ''">取消</el-button>
            </div>
          </el-form>
        </el-card>
      </el-col>

      <!-- 2. 标记处理状态 -->
      <el-col :xs="24" :lg="12">
        <el-card v-if="canWrite" shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>标记处理状态</span></div>
          </template>
          <p class="tip">只改处理状态与备注，不动报文原文。</p>
          <el-form label-position="top">
            <el-form-item label="报文 ID">
              <el-input v-model="mark.id" placeholder="例如 123" />
            </el-form-item>
            <el-row :gutter="12">
              <el-col :span="10">
                <el-form-item label="处理状态">
                  <el-select v-model="mark.status" style="width: 100%">
                    <el-option label="未处理" :value="0" />
                    <el-option label="已处理" :value="1" />
                    <el-option label="已忽略" :value="2" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="14">
                <el-form-item label="备注">
                  <el-input v-model="mark.remark" placeholder="例如：现场已确认，无需补数" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-button @click="doMark">标记</el-button>
          </el-form>
        </el-card>
      </el-col>

      <!-- 3. 导出（生成清理凭证） -->
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>导出（生成清理凭证）</span></div>
          </template>
          <p class="tip">导出 CSV 并生成一次性凭证；<b>清理必须凭这个凭证</b>，且只删导出过的部分。</p>
          <el-form label-position="top">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="起始时间">
                  <el-date-picker
                    v-model="exportForm.from"
                    type="datetime"
                    placeholder="选择起始时间"
                    value-format="YYYY-MM-DDTHH:mm:ss"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="结束时间">
                  <el-date-picker
                    v-model="exportForm.to"
                    type="datetime"
                    placeholder="选择结束时间"
                    value-format="YYYY-MM-DDTHH:mm:ss"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <el-button type="success" @click="doExport">导出</el-button>
          </el-form>
          <el-alert
            v-if="exportInfo"
            type="success"
            :closable="false"
            class="export-info"
            :title="`已导出 ${exportInfo.rowCount ?? '?'} 条，凭证 ${exportInfo.ticketId}`"
          >
            <div class="mono">文件：{{ exportInfo.filePath }}</div>
            <div class="mono">SHA-256：{{ exportInfo.sha256 }}</div>
            <div>过期：{{ formatTime(exportInfo.expiresAt) }}</div>
          </el-alert>
        </el-card>
      </el-col>

      <!-- 4. 下载导出文件 -->
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>下载导出文件</span></div>
          </template>
          <p class="tip">按导出凭证下载 CSV；文件需存在于服务端导出目录。</p>
          <el-form label-position="top">
            <el-form-item label="导出凭证">
              <el-input v-model="downloadTicket" placeholder="导出后自动填入" />
            </el-form-item>
            <el-button @click="doDownload">下载 CSV</el-button>
          </el-form>
        </el-card>
      </el-col>

      <!-- 5. 凭凭证清理 -->
      <el-col v-if="canDelete" :xs="24" :lg="12">
        <el-card shadow="never" class="card danger-card">
          <template #header>
            <div class="card-head">
              <span>凭凭证清理（不可撤销）</span>
              <el-tag size="small" type="danger">删除</el-tag>
            </div>
          </template>
          <p class="tip">只删「Id ≤ 导出时最大主键」的报文；凭证一次性、默认 30 分钟过期。</p>
          <el-form label-position="top">
            <el-form-item label="导出凭证">
              <el-input v-model="cleanupTicket" placeholder="导出后自动填入" />
            </el-form-item>
            <el-button type="danger" @click="askCleanup">清理</el-button>
            <div v-if="confirm === 'cleanup'" class="confirm-bar">
              <span>清理不可撤销，确认已导出并核对无误？</span>
              <el-button type="danger" size="small" @click="doCleanup">确认清理</el-button>
              <el-button size="small" @click="confirm = ''">取消</el-button>
            </div>
          </el-form>
        </el-card>
      </el-col>
    </el-row>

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
  </div>
</template>

<script setup lang="ts">
  import { onMounted, reactive, ref } from 'vue';
  import { ElMessage } from 'element-plus';
  import {
    apiDownload,
    apiGet,
    apiPost,
    describeError,
    describeResult,
    saveBlob,
    type ApiResult,
  } from '../../../api/admin';

  defineOptions({ name: 'EfbmEventMaintenancePage' });

  const PREFIX = '/api/Efbm/EventMaintenance';

  const loading = ref(false);
  const canWrite = ref(false);
  const canDelete = ref(false);
  const limitTip = ref('');
  const confirm = ref<'' | 'replay' | 'cleanup'>('');
  const result = reactive<{ ok: boolean; text: string }>({ ok: true, text: '' });

  const replay = reactive({ from: '', to: '', limit: 0 });
  const mark = reactive({ id: '', status: 0, remark: '' });
  const exportForm = reactive({ from: '', to: '' });
  const exportInfo = ref<any>(null);
  const downloadTicket = ref('');
  const cleanupTicket = ref('');

  interface Capability {
    canWrite: boolean;
    canDelete: boolean;
    operatorName?: string;
  }

  function setResult(ok: boolean, text: string) {
    result.ok = ok;
    result.text = text;
  }

  function handle(e: unknown) {
    // 401 由官方 client 清令牌并跳转，文案直接用 describeError 的那句，不再让用户「回首页重新登录」
    const { text } = describeError(e);
    setResult(false, text);
  }

  function formatTime(v?: string) {
    if (!v) return '—';
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
  }

  async function loadCapability() {
    try {
      const json = await apiGet<Capability>(`${PREFIX}/Capability`);
      if (json.code !== 0) return;
      const cap = json.data || ({} as Capability);
      canWrite.value = !!cap.canWrite;
      canDelete.value = !!cap.canDelete;

      const missing: string[] = [];
      if (!canWrite.value) missing.push('修改');
      if (!canDelete.value) missing.push('删除');
      if (missing.length) {
        limitTip.value =
          `当前账号（${cap.operatorName || '未知'}）没有${missing.join('、')}权限，相关操作已隐藏。` +
          '如需重放、标记或清理，请联系管理员在「系统管理 → 角色」中授予对应权限。';
      }
    } catch (e) {
      handle(e);
    }
  }

  function askReplay() {
    if (!replay.from || !replay.to) return ElMessage.warning('起止时间必填');
    confirm.value = 'replay';
  }

  async function doReplay() {
    confirm.value = '';
    try {
      const json = await apiPost(`${PREFIX}/ReplayRange`, replay, 'ReplayRange');
      const r = describeResult(json);
      setResult(r.ok, r.text);
    } catch (e) {
      handle(e);
    }
  }

  async function doMark() {
    if (!mark.id) return ElMessage.warning('报文 ID 必填');
    try {
      const json = await apiPost(`${PREFIX}/Mark`, mark);
      const r = describeResult(json);
      setResult(r.ok, r.text);
    } catch (e) {
      handle(e);
    }
  }

  async function doExport() {
    if (!exportForm.from || !exportForm.to) return ElMessage.warning('起止时间必填');
    try {
      const json: ApiResult = await apiPost(`${PREFIX}/Export`, exportForm);
      const r = describeResult(json);
      setResult(r.ok, r.text);
      if (r.ok && json.data) {
        exportInfo.value = json.data;
        downloadTicket.value = json.data.ticketId || '';
        cleanupTicket.value = json.data.ticketId || '';
      }
    } catch (e) {
      handle(e);
    }
  }

  async function doDownload() {
    if (!downloadTicket.value) return ElMessage.warning('请先填写导出凭证');
    try {
      const { blob, fileName } = await apiDownload(
        `${PREFIX}/Download?ticketId=${encodeURIComponent(downloadTicket.value)}`,
      );
      saveBlob(blob, fileName);
      setResult(true, `已下载 ${fileName}（${blob.size} 字节）`);
    } catch (e) {
      handle(e);
    }
  }

  function askCleanup() {
    if (!cleanupTicket.value) return ElMessage.warning('请先填写导出凭证');
    confirm.value = 'cleanup';
  }

  async function doCleanup() {
    confirm.value = '';
    try {
      const json = await apiPost(`${PREFIX}/Cleanup`, { ticketId: cleanupTicket.value }, 'Cleanup');
      const r = describeResult(json);
      setResult(r.ok, r.text);
    } catch (e) {
      handle(e);
    }
  }

  onMounted(async () => {
    loading.value = true;
    await loadCapability();
    loading.value = false;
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

  .tip {
    margin: 0 0 12px;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    line-height: 1.6;
  }

  .confirm-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-light);
    border-left: 3px solid var(--el-color-warning);
    font-size: 13px;
  }

  .export-info {
    margin-top: 12px;
  }

  .mono {
    font-family: var(--el-font-family-mono, monospace);
    font-size: 12px;
    word-break: break-all;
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
