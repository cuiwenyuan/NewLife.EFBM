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
          <el-form ref="replayFormRef" :model="replay" :rules="timeRules" label-position="top" size="default">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="起始时间" prop="from">
                  <el-date-picker
                    v-model="replay.from"
                    type="datetime"
                    placeholder="选择起始时间"
                    value-format="YYYY-MM-DDTHH:mm:ssZ"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="结束时间" prop="to">
                  <el-date-picker
                    v-model="replay.to"
                    type="datetime"
                    placeholder="选择结束时间"
                    value-format="YYYY-MM-DDTHH:mm:ssZ"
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
          <el-form ref="markFormRef" :model="mark" :rules="markRules" label-position="top">
            <el-form-item label="报文 ID" prop="id">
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
          <el-form ref="exportFormRef" :model="exportForm" :rules="timeRules" label-position="top">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="起始时间" prop="from">
                  <el-date-picker
                    v-model="exportForm.from"
                    type="datetime"
                    placeholder="选择起始时间"
                    value-format="YYYY-MM-DDTHH:mm:ssZ"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="结束时间" prop="to">
                  <el-date-picker
                    v-model="exportForm.to"
                    type="datetime"
                    placeholder="选择结束时间"
                    value-format="YYYY-MM-DDTHH:mm:ssZ"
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
            <el-button size="small" class="download-now" @click="doDownload">立即下载 CSV</el-button>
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
          <el-form ref="downloadFormRef" :model="downloadForm" :rules="ticketRules" label-position="top">
            <el-form-item label="导出凭证" prop="ticketId">
              <el-input v-model="downloadForm.ticketId" placeholder="导出后自动填入" />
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
          <el-form ref="cleanupFormRef" :model="cleanupForm" :rules="ticketRules" label-position="top">
            <el-form-item label="导出凭证" prop="ticketId">
              <el-input v-model="cleanupForm.ticketId" placeholder="导出后自动填入" />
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

    <ResultPanel :ok="result.ok" :text="result.text" />
  </div>
</template>

<script setup lang="ts">
  import { onMounted, reactive, ref } from 'vue';
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
  import { apiDownload, apiPost, describeResult, saveBlob } from '../../../api/admin';
  import type { ExportInfo, ExportRequest, MarkRequest, ReplayRangeRequest } from '../../../api/types';
  import ResultPanel from '../../../components/ResultPanel.vue';
  import { formatTime, useEfbmPage } from '../../../composables/useEfbmPage';
  import '../../../styles/efbm.css';

  defineOptions({ name: 'EfbmEventMaintenancePage' });

  const PREFIX = '/api/Efbm/EventMaintenance';

  const { canWrite, canDelete, limitTip, result, setResult, handle, loadCapability } = useEfbmPage(PREFIX, {
    hint: '相关操作已隐藏。',
  });

  const loading = ref(false);
  const confirm = ref<'' | 'replay' | 'cleanup'>('');

  const replayFormRef = ref<FormInstance>();
  const markFormRef = ref<FormInstance>();
  const exportFormRef = ref<FormInstance>();
  const downloadFormRef = ref<FormInstance>();
  const cleanupFormRef = ref<FormInstance>();

  const replay = reactive<ReplayRangeRequest>({ from: '', to: '', limit: 0 });
  const mark = reactive<MarkRequest>({ id: '', status: 0, remark: '' });
  const exportForm = reactive<ExportRequest>({ from: '', to: '' });
  const exportInfo = ref<ExportInfo | null>(null);
  const downloadForm = reactive({ ticketId: '' });
  const cleanupForm = reactive({ ticketId: '' });

  const timeRules: FormRules = {
    from: [{ required: true, message: '起始时间必填', trigger: 'change' }],
    to: [{ required: true, message: '结束时间必填', trigger: 'change' }],
  };
  const markRules: FormRules = {
    id: [{ required: true, message: '报文 ID 必填', trigger: 'blur' }],
  };
  const ticketRules: FormRules = {
    ticketId: [{ required: true, message: '请先填写导出凭证', trigger: 'blur' }],
  };

  /** Element Plus 的 validate 失败会 reject，统一吞掉——红框已经给用户看了 */
  async function valid(form: FormInstance | undefined): Promise<boolean> {
    if (!form) return true;
    try {
      await form.validate();
      return true;
    } catch {
      return false;
    }
  }

  async function askReplay() {
    if (!(await valid(replayFormRef.value))) return;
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
    if (!(await valid(markFormRef.value))) return;
    try {
      const json = await apiPost(`${PREFIX}/Mark`, mark, 'Mark');
      const r = describeResult(json);
      setResult(r.ok, r.text);
    } catch (e) {
      handle(e);
    }
  }

  async function doExport() {
    if (!(await valid(exportFormRef.value))) return;
    try {
      const json = await apiPost<ExportInfo>(`${PREFIX}/Export`, exportForm);
      const r = describeResult(json);
      setResult(r.ok, r.text);
      if (r.ok && json.data) {
        exportInfo.value = json.data;
        downloadForm.ticketId = json.data.ticketId || '';
        cleanupForm.ticketId = json.data.ticketId || '';
      }
    } catch (e) {
      handle(e);
    }
  }

  async function doDownload() {
    if (!(await valid(downloadFormRef.value))) return;
    try {
      const { blob, fileName } = await apiDownload(
        `${PREFIX}/Download?ticketId=${encodeURIComponent(downloadForm.ticketId)}`,
      );
      saveBlob(blob, fileName);
      setResult(true, `已下载 ${fileName}（${blob.size} 字节）`);
    } catch (e) {
      handle(e);
    }
  }

  async function askCleanup() {
    if (!(await valid(cleanupFormRef.value))) return;
    confirm.value = 'cleanup';
  }

  async function doCleanup() {
    confirm.value = '';
    try {
      const json = await apiPost(`${PREFIX}/Cleanup`, { ticketId: cleanupForm.ticketId }, 'Cleanup');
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
  .download-now {
    margin-top: 8px;
  }
</style>
