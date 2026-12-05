<template>
  <router-view />
</template>

<script setup lang="ts">
// 根组件只放路由出口：登录页与后台布局是两个互斥的顶层分支。
</script>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}

body {
  font-family: system-ui, -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif;
  background: #f5f7fa;
  color: #303133;
}
</style>
