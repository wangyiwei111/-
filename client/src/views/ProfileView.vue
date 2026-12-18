<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { formatPrice } from '../utils/format';

const router = useRouter();
const userStore = useUserStore();

const user = computed(() => userStore.user || {});
const initial = computed(() => (userStore.user?.username || '?').slice(0, 1).toUpperCase());
const roleLabel = computed(() => (userStore.isAdmin ? '管理员' : '普通用户'));

function logout() {
  if (!window.confirm('确定退出登录吗？')) return;
  userStore.logout();
  router.replace('/login');
}
</script>

<template>
  <section class="page-heading">
    <div>
      <p class="eyebrow">OPERATOR PROFILE // 个人中心</p>
      <h1>个人中心</h1>
      <p class="page-desc">查看账号信息、余额，以及订单和后台管理入口。</p>
    </div>
  </section>

  <div class="profile-grid">
    <section class="card profile-card">
      <div class="avatar" aria-hidden="true">{{ initial }}</div>
      <h2>{{ user.username || '加载中...' }}</h2>
      <span class="badge" :class="userStore.isAdmin ? 'admin' : 'user'">{{ roleLabel }}</span>
      <p class="profile-id">用户 ID：{{ user.id ?? '-' }}</p>

      <div class="balance-box">
        <span>账户余额</span>
        <strong>¥{{ formatPrice(user.balance) }}</strong>
        <small>演示余额，下单暂不扣款。</small>
      </div>
    </section>

    <section class="card menu-card" aria-label="个人中心菜单">
      <router-link to="/orders" class="menu-item">
        <span>
          <strong>我的订单</strong>
          <small>查看下单记录与订单状态</small>
        </span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </router-link>

      <router-link v-if="userStore.isAdmin" to="/admin/services" class="menu-item">
        <span>
          <strong>后台管理</strong>
          <small>新增、编辑、下架或删除服务</small>
        </span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </router-link>

      <button type="button" class="menu-item menu-danger" @click="logout">
        <span>
          <strong>退出登录</strong>
          <small>清除本机登录状态</small>
        </span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </button>
    </section>
  </div>
</template>
