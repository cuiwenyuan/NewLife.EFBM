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
            <el-button v-if="canWrite" size="small" type="warning" @click="openEditor(row as FaultItem)">手动关闭</el-button>
            <span v-else class="readonly">只读</span>
          </template>
        </el-table-column>
      </el-table>

      <!-- 与官方实体页同一套分页器；回调拿 pageIndex/pageSize，不再手写上一页/下一页 -->
      <CubePager
        :key="`pager-${page}-${query.pageSize}`"
        :total="total"
        :current-page="page"
        :page-size="query.pageSize"
        :page-sizes="[20, 50, 100]"
        layout="prev, pager, next, total"
        :fn-pager="onPager"
      />
    </el-card>

    <ResultPanel :ok="result.ok" :text="result.text" />

    <el-dialog v-model="editor.visible" title="手动关闭故障" width="520px">
      <el-form ref="closeFormRef" :model="editor" :rules="closeRules" label-position="top">
        <p class="tip">关闭故障 #{{ editor.id }}，原因必填并写进审计：</p>
        <el-form-item prop="remark">
          <el-input
            v-model="editor.remark"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="例如：设备已报废，现场确认无需处理"
          />
        </el-form-item>
        <p class="tip small">
          关闭后设备侧再上报 <code>FAULT_CLEARED</code> 也不会改回未清除；原因会写进审计日志。
        </p>
      </el-form>
      <template #footer>
        <el-button @click="editor.visible = false">取消</el-button>
        <el-button type="danger" :loading="editor.saving" @click="doClose">确认关闭（不可撤销）</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
  import { onMounted, reactive, ref } from 'vue';
  import type { FormInstance, FormRules } from 'element-plus';
  import CubePager from '@newlifex/cube-vue/core/components/CubePager.vue';
  import { apiGet, apiPost, describeResult } from '../../../api/admin';
  import type { FaultItem, QueryOpenData } from '../../../api/types';
  import ResultPanel from '../../../components/ResultPanel.vue';
  import { useEfbmPage } from '../../../composables/useEfbmPage';
  import '../../../styles/efbm.css';

  defineOptions({ name: 'EfbmFaultDisposalPage' });

  const PREFIX = '/api/Efbm/FaultDisposal';

  // 本页没有删除动作，权限黄条只提醒「修改」
  const { canWrite, limitTip, result, setResult, handle, loadCapability } = useEfbmPage(PREFIX, {
    useWrite: true,
    useDelete: false,
    hint: '「手动关闭」按钮已隐藏。',
  });

  const loading = ref(false);
  const items = ref<FaultItem[]>([]);
  const total = ref(0);
  const page = ref(1);
  const query = reactive({ deviceId: '', pageSize: 20 });
  const editor = reactive({ visible: false, id: 0, remark: '', saving: false });
  const closeFormRef = ref<FormInstance>();

  const closeRules: FormRules = {
    remark: [{ required: true, message: '关闭原因必填', trigger: 'blur' }],
  };

  async function load(target = 1) {
    loading.value = true;
    try {
      const url =
        `${PREFIX}/QueryOpen?page=${target || 1}` +
        `&pageSize=${encodeURIComponent(String(query.pageSize))}` +
        `&deviceId=${encodeURIComponent(query.deviceId.trim())}`;
      const json = await apiGet<QueryOpenData>(url);
      if (json.code !== 0) return setResult(false, json.message || '查询失败');

      const d = json.data || ({} as QueryOpenData);
      items.value = d.items || [];
      page.value = d.page || 1;
      total.value = d.total ?? 0;
    } catch (e) {
      handle(e);
    } finally {
      loading.value = false;
    }
  }

  /** CubePager 回调：{ params: { pageIndex, pageSize }, type } */
  function onPager(ctx: { params: { pageIndex: number; pageSize: number } }) {
    query.pageSize = ctx.params.pageSize;
    void load(ctx.params.pageIndex);
  }

  function openEditor(row: FaultItem) {
    editor.visible = true;
    editor.id = row.id;
    editor.remark = '';
    closeFormRef.value?.clearValidate();
  }

  async function doClose() {
    if (!closeFormRef.value) return;
    try {
      await closeFormRef.value.validate();
    } catch {
      return;
    }

    editor.saving = true;
    try {
      const json = await apiPost(`${PREFIX}/Close`, { id: editor.id, remark: editor.remark.trim() }, 'Close');
      const r = describeResult(json);
      setResult(r.ok, r.text);
      if (r.ok) {
        editor.visible = false;
        await load(items.value.length === 1 && page.value > 1 ? page.value - 1 : page.value);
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
