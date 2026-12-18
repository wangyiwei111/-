<script setup>
import { onMounted } from 'vue';
import { useUserStore } from './stores/user';

const userStore = useUserStore();

// 页面刷新后校验一次 token 并同步最新的用户信息；401 由 axios 拦截器统一跳转登录页
onMounted(() => {
  if (userStore.token) {
    userStore.fetchMe().catch(() => {});
  }
});
</script>

<template>
  <router-view />
</template>
