<template>
  <el-result icon="warning" title="该页面尚未在自建前端中实现" :sub-title="path">
    <template #extra>
      <p class="hint">
        自建前端（皮肤 EFBM）目前接管了 14 个 EFBM 业务页；魔方自带的系统管理与魔方管理页面仍在排期。
        需要管理用户 / 角色时，可先用接口或切回官方 Vue 皮肤。
      </p>
      <el-button type="primary" @click="$router.push('/')">回到概览</el-button>
    </template>
  </el-result>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const path = computed(() => route.fullPath)
</script>

<style scoped>
.hint {
  max-width: 560px;
  margin: 0 auto 16px;
  color: #909399;
  font-size: 13px;
  line-height: 1.7;
  text-align: center;
}
</style>
