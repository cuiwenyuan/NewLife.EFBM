<template>
  <div class="login-wrap">
    <el-card class="login-card">
      <h2>电动折盒机管理后台</h2>
      <p class="sub">自建前端 · Cube 皮肤 EFBM</p>
      <el-form :model="form" @submit.prevent="submit">
        <el-form-item>
          <el-input v-model="form.username" placeholder="用户名" size="large" autofocus />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" placeholder="密码" size="large" show-password @keyup.enter="submit" />
        </el-form-item>
        <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon class="err" />
        <el-button type="primary" size="large" :loading="loading" class="submit" @click="submit">登录</el-button>
      </el-form>
      <p class="hint">账号由魔方的「用户」页维护；默认 admin / admin，上线前必须改。</p>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login } from '../api/auth'

const route = useRoute()
const router = useRouter()
const form = reactive({ username: '', password: '' })
const loading = ref(false)
const error = ref('')

async function submit() {
  if (!form.username || !form.password) {
    error.value = '请填写用户名与密码'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await login(form.username, form.password)
    ElMessage.success('登录成功')
    const redirect = (route.query.redirect as string) || '/'
    await router.replace(redirect)
  } catch (e: any) {
    error.value = e?.message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: linear-gradient(135deg, #eef2f7, #dfe7f1);
}
.login-card {
  width: 380px;
  padding: 8px 12px 4px;
}
h2 {
  margin: 8px 0 4px;
  font-size: 20px;
}
.sub {
  margin: 0 0 20px;
  color: #909399;
  font-size: 13px;
}
.err {
  margin-bottom: 12px;
}
.submit {
  width: 100%;
}
.hint {
  margin: 14px 0 4px;
  color: #a8abb2;
  font-size: 12px;
  line-height: 1.6;
}
</style>
