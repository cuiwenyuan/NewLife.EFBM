<!--
  菜单命中时由同目录的 DefaultListPage.vue 走官方 Section 覆盖渲染；
  直接访问 / 深捞时若菜单尚未加载（matchedMenu 为空），DefaultEntity 会走
  「自定义视图」分支，按本文件渲染。两条路指向同一个页面组件，避免出现空白或兜底页。
-->
<template>
  <Page />
</template>

<script setup lang="ts">
  import Page from './DefaultListPage.vue';

  defineOptions({ name: 'EfbmCustomPageIndex' });
</script>
