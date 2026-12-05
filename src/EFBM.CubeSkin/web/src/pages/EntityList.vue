<template>
  <div>
    <el-card v-loading="loading">
      <template #header>
        <div class="head">
          <span>{{ meta?.entity?.displayName || entity }}</span>
          <el-tag v-if="meta?.setting?.isReadOnly" size="small" type="info">只读</el-tag>
          <span class="spacer" />
          <span class="total" v-if="pager">共 {{ pager.totalCount }} 条</span>
          <el-button size="small" @click="reload">刷新</el-button>
        </div>
      </template>

      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="err" />

      <el-table :data="rows" border stripe size="small" empty-text="暂无数据">
        <el-table-column
          v-for="col in columns"
          :key="col.name"
          :prop="col.name"
          :label="col.displayName || col.name"
          :min-width="colWidth(col)"
          show-overflow-tooltip
        />
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[20, 50, 100]"
          :total="pager?.totalCount || 0"
          layout="total, sizes, prev, pager, next"
          @current-change="load"
          @size-change="onSizeChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getEntityMeta, getEntityPage, type DataField, type EntityMeta } from '../api/menu'

// P6.3 的起点：先把「meta 驱动列表 + 分页」跑通，搜索 / 表单 / 详情 / 工具栏按钮随后补。
const props = defineProps<{ entity: string }>()

const meta = ref<EntityMeta | null>(null)
const rows = ref<any[]>([])
const pager = ref<any>(null)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const error = ref('')

const columns = computed<DataField[]>(() => meta.value?.list || [])

// 类型决定最小宽度：状态/备注之类给宽一点，ID/布尔给窄
function colWidth(col: DataField): number {
  if (col.primaryKey) return 90
  if (col.typeName === 'Boolean') return 90
  if (col.typeName === 'DateTime') return 170
  if ((col.length || 0) > 200) return 220
  return 130
}

async function loadMeta() {
  meta.value = await getEntityMeta(props.entity)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await getEntityPage(props.entity, page.value, pageSize.value)
    rows.value = Array.isArray(res?.data) ? res.data : []
    pager.value = res?.page || null
  } catch (e: any) {
    error.value = e?.message || '加载失败'
    rows.value = []
  } finally {
    loading.value = false
  }
}

async function reload() {
  try {
    await Promise.all([loadMeta(), load()])
    ElMessage.success('已刷新')
  } catch (e: any) {
    error.value = e?.message || '刷新失败'
  }
}

function onSizeChange() {
  page.value = 1
  load()
}

watch(
  () => props.entity,
  async () => {
    page.value = 1
    error.value = ''
    try {
      await loadMeta()
      await load()
    } catch (e: any) {
      error.value = e?.message || '加载失败'
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.spacer {
  flex: 1;
}
.total {
  color: #909399;
  font-size: 12px;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.err {
  margin-bottom: 12px;
}
</style>
