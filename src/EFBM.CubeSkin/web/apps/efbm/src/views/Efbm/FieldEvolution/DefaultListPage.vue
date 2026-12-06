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
          <span>扫描窗口</span>
          <span class="who">{{ who }}</span>
        </div>
      </template>
      <el-form inline size="default">
        <el-form-item label="最近天数">
          <el-input-number v-model="scanForm.days" :min="1" :max="90" style="width: 120px" />
        </el-form-item>
        <el-form-item label="扫描上限">
          <el-input-number v-model="scanForm.maxRows" :min="1" :max="20000" :step="500" style="width: 140px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="scanning" @click="doScan">扫描</el-button>
        </el-form-item>
      </el-form>
      <p class="tip">
        扫描窗口内 <code>UnknownFields</code> 非空的原始报文，按「事件 + 字段」聚合。
        <template v-if="data">
          统计窗口 <b>{{ data.from }} ~ {{ data.to }}</b>，实际扫描 <b>{{ data.scannedRows }}</b> 条
          （上限 {{ data.maxRows }}）。
        </template>
      </p>
      <el-alert
        v-if="data && data.truncated"
        type="warning"
        :closable="false"
        title="窗口内报文超过扫描上限"
      >
        只统计了最近 <b>{{ data.maxRows }}</b> 条；「首次出现时间」是<b>窗口内</b>首次，不是历史首次。
      </el-alert>
      <p v-if="hitLine" class="hit-line">{{ hitLine }}</p>
    </el-card>

    <el-card shadow="never" class="card">
      <template #header>
        <div class="card-head"><span>未登记字段（{{ unknown.length }}）</span></div>
      </template>
      <el-table :data="unknown" border stripe size="default" v-loading="scanning" empty-text="窗口内没有出现未登记字段">
        <el-table-column prop="eventText" label="事件" min-width="150" show-overflow-tooltip />
        <el-table-column label="字段" min-width="140">
          <template #default="{ row }"><code>{{ row.fieldName }}</code></template>
        </el-table-column>
        <el-table-column prop="count" label="次数" width="80" />
        <el-table-column prop="firstSeen" label="首次出现" width="160">
          <template #default="{ row }">{{ row.firstSeen || '—' }}</template>
        </el-table-column>
        <el-table-column prop="lastSeen" label="最近出现" width="160">
          <template #default="{ row }">{{ row.lastSeen || '—' }}</template>
        </el-table-column>
        <el-table-column label="推断类型" width="110">
          <template #default="{ row }"><el-tag size="small">{{ row.inferredType }}</el-tag></template>
        </el-table-column>
        <el-table-column label="样例值" min-width="200">
          <template #default="{ row }"><span class="mono">{{ shortSample(row.sample) }}</span></template>
        </el-table-column>
        <el-table-column label="样例设备" width="130">
          <template #default="{ row }">
            <router-link
              v-if="row.sampleEventId > 0"
              :to="`/Efbm/DeviceEventRaw/Detail/${row.sampleEventId}`"
              target="_blank"
              rel="noopener"
            >{{ row.sampleDeviceId }}</router-link>
            <span v-else>{{ row.sampleDeviceId }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ $index, row }">
            <el-button v-if="canWrite" size="small" @click="fillUnknown($index, row)">登记</el-button>
            <span v-else class="readonly">只读</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="card">
      <template #header>
        <div class="card-head">
          <span>已登记字段（代码 {{ known.length }} + 登记 {{ registered.length }}）</span>
        </div>
      </template>
      <el-table :data="knownRows" border stripe size="default" empty-text="没有已登记字段">
        <el-table-column prop="eventText" label="事件" min-width="150" show-overflow-tooltip />
        <el-table-column label="字段" min-width="150">
          <template #default="{ row }"><code>{{ row.fieldName }}</code></template>
        </el-table-column>
        <el-table-column prop="displayName" label="中文名" min-width="130" />
        <el-table-column label="类型" width="110">
          <template #default="{ row }"><el-tag size="small">{{ row.jsonType }}</el-tag></template>
        </el-table-column>
        <el-table-column label="已固化" width="90">
          <template #default="{ row }">{{ row.solidified ? '✅' : '—' }}</template>
        </el-table-column>
        <el-table-column label="来源" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="row.dictId ? 'success' : 'primary'">{{ row.source }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <template v-if="row.dictId">
              <el-button v-if="canWrite" size="small" @click="fillRegistered(row)">修改</el-button>
              <el-button v-if="canDelete" size="small" type="danger" @click="askDelete(row)">删除</el-button>
              <span v-if="!canWrite && !canDelete" class="readonly">只读</span>
            </template>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-row :gutter="16">
      <el-col :xs="24" :lg="12">
        <el-card v-if="canWrite" shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>登记 / 修改</span></div>
          </template>
          <el-form label-position="top">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="事件名">
                  <el-input v-model="form.eventName" placeholder="如 FAULT_REPORTED" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="字段名">
                  <el-input v-model="form.fieldName" placeholder="如 motorTemp" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="中文名">
                  <el-input v-model="form.displayName" placeholder="留空则用字段名" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="类型">
                  <el-select v-model="form.jsonType" style="width: 100%">
                    <el-option v-for="t in jsonTypes" :key="t" :label="t" :value="t" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="备注">
              <el-input v-model="form.remark" placeholder="样例：..." />
            </el-form-item>
            <el-form-item>
              <el-checkbox v-model="form.solidified">已在模型里固化成列</el-checkbox>
            </el-form-item>
            <el-button type="primary" :loading="saving" @click="doRegister">
              {{ form.id > 0 ? '保存修改' : '登记' }}
            </el-button>
            <el-button @click="resetForm">重置</el-button>
          </el-form>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card v-if="canWrite" shadow="never" class="card">
          <template #header>
            <div class="card-head"><span>回溯回填</span></div>
          </template>
          <el-form label-position="top">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="事件名（可选）">
                  <el-input v-model="backfill.eventName" placeholder="留空 = 全部事件" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="字段名（可选）">
                  <el-input v-model="backfill.fieldName" placeholder="留空 = 所有已固化字段" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="最近天数（0 = 不限）">
              <el-input-number v-model="backfill.days" :min="0" :max="3650" style="width: 100%" />
            </el-form-item>
            <el-form-item>
              <el-checkbox v-model="backfill.dryRun">只试运行，不写库</el-checkbox>
            </el-form-item>
            <el-button type="warning" :loading="backfilling" @click="askBackfill">开始回填</el-button>
            <div v-if="backfillConfirm" class="confirm-bar">
              <span>将{{ backfillRange }}，<b>会写库</b>（只补空缺，不覆盖已有值）。</span>
              <el-button type="danger" size="small" :loading="backfilling" @click="doBackfill">确认写入</el-button>
              <el-button size="small" @click="backfillConfirm = false">取消</el-button>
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

    <el-dialog v-model="del.visible" title="确认删除登记" width="480px">
      <p class="tip">
        确认删除登记 <code>{{ del.label }}</code>？
        只删这条现场补登记录，代码字典与已固化的列都不受影响。
      </p>
      <template #footer>
        <el-button @click="del.visible = false">取消</el-button>
        <el-button type="danger" :loading="del.saving" @click="doDelete">确认删除</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue';
  import { ElMessage } from 'element-plus';
  import { apiGet, apiPost, describeError, describeResult } from '../../../api/admin';

  defineOptions({ name: 'EfbmFieldEvolutionPage' });

  const PREFIX = '/api/Efbm/FieldEvolution';

  const scanning = ref(false);
  const saving = ref(false);
  const backfilling = ref(false);
  const canWrite = ref(false);
  const canDelete = ref(false);
  const limitTip = ref('');
  const who = ref('读取登录态…');

  const data = ref<any>(null);
  const unknown = computed<any[]>(() => data.value?.unknown || []);
  const known = computed<any[]>(() => data.value?.known || []);
  const registered = computed<any[]>(() => data.value?.registered || []);
  const knownRows = computed<any[]>(() => [...known.value, ...registered.value]);
  const jsonTypes = computed<string[]>(() => data.value?.jsonTypes || ['String', 'Int32', 'Decimal', 'Boolean', 'DateTime']);
  const hitLine = computed(() => {
    const hit = data.value?.hit || [];
    if (!hit.length) return '';
    return `窗口内命中的已登记新字段：${hit.map((e: any) => `${e.eventText}.${e.fieldName}（${e.count} 次）`).join('、')}`;
  });

  const scanForm = reactive({ days: 7, maxRows: 2000 });
  const form = reactive({
    id: 0,
    eventName: '',
    fieldName: '',
    displayName: '',
    jsonType: 'String',
    solidified: false,
    remark: '',
  });
  const backfill = reactive({ eventName: '', fieldName: '', days: 0, dryRun: false });
  const backfillConfirm = ref(false);
  const result = reactive<{ ok: boolean; text: string }>({ ok: true, text: '' });
  const del = reactive({ visible: false, id: 0, label: '', saving: false });

  const shortSample = (s: unknown) => {
    const v = s === null || s === undefined ? '' : String(s);
    return v.length > 120 ? `${v.slice(0, 120)}…` : v;
  };

  function setResult(ok: boolean, text: string) {
    result.ok = ok;
    result.text = text;
  }

  function handle(e: unknown) {
    const { kind, text } = describeError(e);
    // 401 由官方 client 清令牌并跳转，文案直接用 describeError 的那句
    if (kind === 'unauthorized') who.value = '未登录';
    setResult(false, text);
  }

  async function loadCapability() {
    try {
      const json = await apiGet<any>(`${PREFIX}/Capability`);
      if (json.code !== 0) return;
      const cap = json.data || {};
      canWrite.value = !!cap.canWrite;
      canDelete.value = !!cap.canDelete;
      // 取自后端审计用的操作人名，别再显示无信息的「已登录」
      const name = String(cap.operatorName || '').trim();
      who.value = name
        ? `${name}${canWrite.value ? '' : '（只读）'}`
        : canWrite.value ? '已登录' : '已登录（只读）';

      const missing: string[] = [];
      if (!canWrite.value) missing.push('修改');
      if (!canDelete.value) missing.push('删除');
      if (missing.length) {
        limitTip.value =
          `当前账号（${cap.operatorName || '未知'}）没有${missing.join('、')}权限，相关操作已隐藏。` +
          '如需补登字段、回填历史数据或删除登记，请联系管理员在「系统管理 → 角色」中授予对应权限。';
      }
    } catch (e) {
      handle(e);
    }
  }

  /**
   * 扫描窗口。announce=false 时只刷新数据、不覆盖执行结果面板——
   * 登记/删除/回填成功后会再扫一次，不能让「扫描完成」冲掉动作本身的提示。
   */
  async function doScan(announce = true) {
    scanning.value = true;
    try {
      const json = await apiGet<any>(
        `${PREFIX}/Scan?days=${encodeURIComponent(String(scanForm.days))}` +
          `&maxRows=${encodeURIComponent(String(scanForm.maxRows))}`,
      );
      if (json.code !== 0) return setResult(false, json.message || '扫描失败');
      data.value = json.data || {};
      scanForm.days = data.value.days || scanForm.days;
      scanForm.maxRows = data.value.maxRows || scanForm.maxRows;
      if (announce)
        setResult(true, `扫描完成：未登记 ${unknown.value.length} 项，已登记 ${knownRows.value.length} 项。`);
    } catch (e) {
      handle(e);
    } finally {
      scanning.value = false;
    }
  }

  function fillForm(id: number, eventName: string, fieldName: string, displayName: string, jsonType: string, sample: string) {
    form.id = id || 0;
    form.eventName = eventName || '';
    form.fieldName = fieldName || '';
    form.displayName = displayName || fieldName || '';
    if (jsonType) form.jsonType = jsonType;
    form.solidified = false;
    form.remark = sample ? `样例：${sample}` : '';
  }

  function fillUnknown(_index: number, row: any) {
    fillForm(0, row.event, row.fieldName, row.fieldName, row.inferredType, shortSample(row.sample));
  }

  function fillRegistered(row: any) {
    fillForm(row.dictId, row.event, row.fieldName, row.displayName, row.jsonType, '');
    form.solidified = row.solidified === true;
    form.remark = row.remark || '';
  }

  function resetForm() {
    fillForm(0, '', '', '', 'String', '');
    form.remark = '';
  }

  async function doRegister() {
    if (!form.eventName.trim() || !form.fieldName.trim()) return ElMessage.warning('事件名与字段名必填');

    saving.value = true;
    try {
      const json = await apiPost(
        `${PREFIX}/Register`,
        {
          id: form.id || 0,
          eventName: form.eventName.trim(),
          fieldName: form.fieldName.trim(),
          displayName: form.displayName.trim(),
          jsonType: form.jsonType,
          solidified: form.solidified,
          remark: form.remark.trim(),
        },
        'Register',
      );
      const r = describeResult(json);
      setResult(r.ok, r.text);
      if (r.ok) {
        resetForm();
        await doScan(false); // 保留「已登记」提示
      }
    } catch (e) {
      handle(e);
    } finally {
      saving.value = false;
    }
  }

  function askDelete(row: any) {
    del.visible = true;
    del.id = row.dictId;
    del.label = `${row.eventText}.${row.fieldName}`;
  }

  async function doDelete() {
    del.saving = true;
    try {
      const json = await apiPost(`${PREFIX}/Delete`, { id: del.id }, 'Delete');
      const r = describeResult(json);
      setResult(r.ok, r.text);
      if (r.ok) {
        del.visible = false;
        await doScan(false); // 保留「已删除」提示
      }
    } catch (e) {
      handle(e);
    } finally {
      del.saving = false;
    }
  }

  const backfillRange = computed(() => {
    const { eventName, fieldName, days } = backfill;
    return (
      '回填' +
      (eventName ? `事件 ${eventName}` : '全部事件') +
      '，' +
      (fieldName ? `字段 ${fieldName}` : '所有已固化字段') +
      '，' +
      (days && Number(days) > 0 ? `最近 ${days} 天` : '不限时间')
    );
  });

  function askBackfill() {
    // 试运行不写库，一次点击即可
    if (backfill.dryRun) return doBackfill();
    backfillConfirm.value = true;
  }

  async function doBackfill() {
    backfilling.value = true;
    try {
      const json = await apiPost(
        `${PREFIX}/Backfill`,
        {
          eventName: backfill.eventName.trim(),
          fieldName: backfill.fieldName.trim(),
          days: backfill.days || 0,
          dryRun: backfill.dryRun,
        },
        'Backfill',
      );
      const r = describeResult(json);
      // r.text 已带 message/成功失败兜底，直接拼 json.message 在缺 message 时会显示 undefined
      setResult(r.ok, r.text + (json.data
        ? `\n字段：${(json.data.fields || []).join('、') || '—'}` +
          `\n扫描 ${json.data.scanned} 条，${json.data.dryRun ? '将回填 ' : '回填 '}${json.data.updated} 条` +
          (json.data.failed ? `，失败 ${json.data.failed} 条` : '') +
          (json.data.truncated ? '（已达单次上限）' : '')
        : ''));
      if (r.ok) {
        backfillConfirm.value = false;
        if (!backfill.dryRun) await doScan(false); // 保留回填结果提示
      }
    } catch (e) {
      handle(e);
    } finally {
      backfilling.value = false;
    }
  }

  onMounted(async () => {
    await loadCapability();
    // 首屏只加载数据，不把结果面板写成「扫描完成」——和另外三页的「尚未执行」保持一致
    await doScan(false);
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

  .who {
    color: var(--el-text-color-secondary);
    font-size: 12px;
    font-weight: 400;
  }

  .tip {
    margin: 8px 0 0;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    line-height: 1.7;
  }

  .hit-line {
    margin: 10px 0 0;
    padding: 8px 12px;
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-light);
    font-size: 12px;
    color: var(--el-text-color-regular);
  }

  .mono {
    font-family: var(--el-font-family-mono, monospace);
    font-size: 12px;
  }

  .readonly {
    color: var(--el-text-color-secondary);
    font-size: 12px;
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
