<!--
  四个运维页共用的执行结果面板：第一行是给人看的结果，后续 JSON 折叠收起。
  原来每页都把整个响应摊在 <pre> 里，人反而找不到「导出几条、凭证是什么」。
-->
<template>
  <el-card shadow="never" class="card result-card">
    <template #header>
      <div class="card-head"><span>执行结果</span></div>
    </template>

    <template v-if="hasText">
      <el-alert
        :type="ok ? 'success' : 'error'"
        :closable="false"
        :title="ok ? '成功' : '失败'"
        :description="head"
        show-icon
      />
      <el-collapse v-if="detail" class="raw">
        <el-collapse-item title="原始响应" name="raw">
          <pre class="result">{{ detail }}</pre>
        </el-collapse-item>
      </el-collapse>
    </template>
    <div v-else class="empty">（尚未执行）</div>
  </el-card>
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  defineOptions({ name: 'EfbmResultPanel' });

  const props = defineProps<{ ok: boolean; text: string }>();

  const hasText = computed(() => !!props.text);
  const head = computed(() => (props.text || '').split('\n')[0] || '操作完成');
  const detail = computed(() => (props.text || '').split('\n').slice(1).join('\n').trim());
</script>

<style scoped>
  .raw {
    margin-top: 8px;
  }

  .result {
    margin: 0;
    padding: 12px;
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-light);
    color: var(--el-text-color-regular);
    font-size: 12px;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .empty {
    padding: 24px 12px;
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
    font-size: 13px;
    text-align: center;
  }
</style>
