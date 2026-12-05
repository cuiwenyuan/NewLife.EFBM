<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="brand">电动折盒机</div>
      <el-scrollbar>
        <el-menu :default-active="activePath" :default-openeds="opened" router @select="onSelect">
          <template v-for="root in menus" :key="root.id">
            <el-sub-menu v-if="root.children && root.children.length" :index="'root-' + root.id">
              <template #title>{{ root.displayName }}</template>
              <el-menu-item
                v-for="leaf in visibleChildren(root)"
                :key="leaf.id"
                :index="menuIndex(leaf)"
                :disabled="!leaf.url"
              >
                {{ leaf.displayName }}<span v-if="!leaf.url" class="soon">（待迁移）</span>
              </el-menu-item>
            </el-sub-menu>
            <el-menu-item v-else :index="menuIndex(root)">{{ root.displayName }}</el-menu-item>
          </template>
        </el-menu>
      </el-scrollbar>
    </el-aside>

    <el-container>
      <el-header class="header">
        <span class="title">{{ pageTitle }}</span>
        <span class="spacer" />
        <span class="who">{{ who }}</span>
        <el-button link type="primary" @click="doLogout">退出</el-button>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getMenuTree, type MenuNode } from '../api/menu'
import { profile, logout, type Profile } from '../api/auth'

const route = useRoute()
const router = useRouter()
const menus = ref<MenuNode[]>([])
const me = ref<Profile | null>(null)

// 自建前端只实现了实体页：魔方自带的系统管理 / 魔方管理页面暂不接管，
// 菜单项保留但置灰并标注「待迁移」，避免点进去看到空白。
const SUPPORTED_PREFIX = '/Efbm/'

const who = computed(() => {
  const p = me.value
  if (!p) return ''
  return `${p.displayName || p.name}${p.roleName ? '（' + p.roleName + '）' : ''}`
})

/** 页头标题取菜单里的中文名，而不是 URL 里的实体英文名。 */
const pageTitle = computed(() => {
  if (route.name !== 'entity') return '概览'
  const entity = String(route.params.entity || '')
  for (const root of menus.value) {
    for (const leaf of root.children || []) {
      if (leaf.url && leaf.url.toLowerCase() === ('/efbm/' + entity).toLowerCase()) return leaf.displayName
    }
  }
  return entity
})
const activePath = computed(() => route.fullPath)
const opened = computed(() => menus.value.map((m) => 'root-' + m.id))

/** 菜单项可用性：实体页走路由、静态页整页跳转、其余暂不支持。 */
function menuIndex(node: MenuNode): string {
  if (!node.url) return 'disabled-' + node.id
  if (node.url.endsWith('.html')) return node.url // 交给 onSelect 整页跳转
  if (node.url.startsWith(SUPPORTED_PREFIX)) return node.url
  return 'disabled-' + node.id
}

function visibleChildren(root: MenuNode): MenuNode[] {
  return (root.children || []).filter((c) => c.visible !== false)
}

function onSelect(index: string) {
  if (index.endsWith('.html')) {
    // 四个运维页尚未迁入 SPA（P6.4），过渡期直接打开静态页
    location.href = index
    return
  }
  if (index.startsWith('/')) router.push(index)
}

function doLogout() {
  logout()
  ElMessage.success('已退出')
  router.replace('/login')
}

onMounted(async () => {
  try {
    const [tree, p] = await Promise.all([getMenuTree(), profile()])
    // 只保留有可见子项的根，避免出现空展开项
    menus.value = (tree || []).filter((m) => m.visible !== false && visibleChildren(m).length > 0)
    me.value = p
  } catch (e: any) {
    ElMessage.error(e?.message || '加载菜单失败')
  }
})
</script>

<style scoped>
.layout {
  height: 100%;
  /* 后台是宽屏工作台：窗口太窄时横向滚动，而不是把表格挤成一列文字 */
  min-width: 860px;
}
.aside {
  background: #304156;
  display: flex;
  flex-direction: column;
}
.brand {
  height: 56px;
  line-height: 56px;
  text-align: center;
  color: #fff;
  font-weight: 600;
  letter-spacing: 1px;
  background: #263445;
}
.aside :deep(.el-menu) {
  background: #304156;
  border-right: none;
}
.aside :deep(.el-sub-menu__title),
.aside :deep(.el-menu-item) {
  color: #bfcbd9;
}
.aside :deep(.el-menu-item:hover),
.aside :deep(.el-sub-menu__title:hover) {
  background: #263445;
}
.aside :deep(.el-menu-item.is-active) {
  color: #fff;
  background: #409eff;
}
.header {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
}
.title {
  font-weight: 600;
}
.spacer {
  flex: 1;
}
.who {
  color: #606266;
  font-size: 13px;
}
.main {
  padding: 16px;
}
.soon {
  color: #c0c4cc;
  font-size: 12px;
}
</style>
