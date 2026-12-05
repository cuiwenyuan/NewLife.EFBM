<template>
  <div>
    <el-alert
      type="success"
      :closable="false"
      show-icon
      title="自建前端的骨架已生效"
      description="魔方自带的 Vue 皮肤已被 EFBM 皮肤替换：/、/Efbm/* 均由本应用渲染。四个运维页在迁移完成前仍走原有静态页。"
      class="tip"
    />

    <el-row :gutter="16">
      <el-col :span="8">
        <el-card>
          <template #header>服务状态</template>
          <p v-if="health">框架 {{ health.framework }} · {{ health.deployment }} · 认证 {{ health.authMode }}</p>
          <p v-if="health">Stream：{{ health.streamKey }}</p>
          <el-skeleton v-else :rows="2" animated />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>当前账号</template>
          <p v-if="me">{{ me.displayName }}（{{ me.name }}）</p>
          <p v-if="me">角色：{{ me.roleNames || me.roleName || '—' }}</p>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>运维入口（过渡期静态页）</template>
          <el-space direction="vertical" alignment="start">
            <el-link type="primary" href="/admin/maintenance.html">数据维护</el-link>
            <el-link type="primary" href="/admin/fault-disposal.html">故障处置</el-link>
            <el-link type="primary" href="/admin/queue-monitor.html">消费组监控</el-link>
            <el-link type="primary" href="/admin/field-evolution.html">字段演进</el-link>
          </el-space>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { profile, type Profile } from '../api/auth'

const health = ref<any>(null)
const me = ref<Profile | null>(null)

onMounted(async () => {
  try {
    health.value = await (await fetch('/health')).json()
  } catch {
    health.value = null
  }
  try {
    me.value = await profile()
  } catch {
    me.value = null
  }
})
</script>

<style scoped>
.tip {
  margin-bottom: 16px;
}
p {
  margin: 6px 0;
  font-size: 13px;
  color: #606266;
}
</style>
