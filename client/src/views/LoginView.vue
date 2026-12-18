<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const mode = ref('login');
const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
});
const loading = ref(false);
const error = ref('');

function switchMode(nextMode) {
  if (loading.value || mode.value === nextMode) return;
  mode.value = nextMode;
  error.value = '';
  form.password = '';
  form.confirmPassword = '';
}

function getRedirectTarget() {
  const target = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  // 只允许站内路径，避免开放重定向
  return target.startsWith('/') && !target.startsWith('//') ? target : '/';
}

async function submit() {
  if (loading.value) return;
  error.value = '';

  const username = form.username.trim();
  const password = form.password;

  if (!username) {
    error.value = '请输入用户名';
    return;
  }
  if (mode.value === 'register') {
    if (username.length < 2 || username.length > 30) {
      error.value = '用户名长度需为 2-30 个字符';
      return;
    }
    if (/\s/.test(username)) {
      error.value = '用户名不能包含空格';
      return;
    }
    if (password.length < 6 || password.length > 50) {
      error.value = '密码长度需为 6-50 个字符';
      return;
    }
    if (password !== form.confirmPassword) {
      error.value = '两次输入的密码不一致';
      return;
    }
  } else if (!password) {
    error.value = '请输入密码';
    return;
  }

  loading.value = true;
  try {
    if (mode.value === 'login') {
      await userStore.login({ username, password });
    } else {
      await userStore.register({ username, password });
    }
    await router.replace(getRedirectTarget());
  } catch (err) {
    error.value = err.message || '操作失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="auth-page">
    <section class="auth-brand">
      <p class="eyebrow">DELTA FORCE // ESCORT OPS</p>
      <h1>三角洲<span>护航点单</span></h1>
      <p>
        为课内考核打造的极简全栈点单系统。选择护航服务，填写区服与数量，提交订单后等待管理员接单。
      </p>
      <ul class="auth-points">
        <li>JWT 登录鉴权，普通用户与管理员权限分离</li>
        <li>服务大厅支持搜索、分类筛选与分页下单</li>
        <li>订单状态流转：待接单 → 进行中 → 已完成</li>
      </ul>
    </section>

    <section class="auth-panel" aria-label="登录与注册">
      <div class="auth-tabs" role="tablist" aria-label="登录或注册">
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'login'"
          :class="{ active: mode === 'login' }"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'register'"
          :class="{ active: mode === 'register' }"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <form class="auth-form" novalidate @submit.prevent="submit">
        <div class="field">
          <label for="auth-username">用户名</label>
          <input
            id="auth-username"
            v-model="form.username"
            class="input"
            type="text"
            name="username"
            maxlength="30"
            autocomplete="username"
            placeholder="请输入用户名"
          />
        </div>

        <div class="field">
          <label for="auth-password">密码</label>
          <input
            id="auth-password"
            v-model="form.password"
            class="input"
            type="password"
            name="password"
            maxlength="50"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
            :placeholder="mode === 'login' ? '请输入密码' : '请设置 6-50 位密码'"
          />
        </div>

        <div v-if="mode === 'register'" class="field">
          <label for="auth-confirm-password">确认密码</label>
          <input
            id="auth-confirm-password"
            v-model="form.confirmPassword"
            class="input"
            type="password"
            name="confirmPassword"
            maxlength="50"
            autocomplete="new-password"
            placeholder="请再次输入密码"
          />
        </div>

        <p v-if="error" class="form-error" role="alert">{{ error }}</p>

        <button type="submit" class="btn btn-primary btn-block" :disabled="loading">
          <template v-if="loading">处理中...</template>
          <template v-else>{{ mode === 'login' ? '进入战场' : '注册并登录' }}</template>
        </button>
      </form>

      <div class="auth-hint">
        <span>测试账号</span>
        <p>管理员：<code>admin</code> / <code>123456</code></p>
        <p>普通用户：<code>player</code> / <code>123456</code></p>
      </div>
    </section>
  </div>
</template>
