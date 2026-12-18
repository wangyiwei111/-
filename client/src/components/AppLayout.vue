<script setup>
import { useUserStore } from '../stores/user';

const userStore = useUserStore();
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-inner">
        <router-link to="/" class="brand" aria-label="三角洲护航点单 首页">
          <span class="brand-mark" aria-hidden="true">Δ</span>
          <span class="brand-text">
            <strong>三角洲护航点单</strong>
            <small>DELTA ESCORT OPS</small>
          </span>
        </router-link>

        <nav class="desktop-nav" aria-label="主导航">
          <router-link to="/" exact-active-class="active">服务大厅</router-link>
          <router-link to="/orders" active-class="active">我的订单</router-link>
          <router-link to="/profile" active-class="active">个人中心</router-link>
          <router-link v-if="userStore.isAdmin" to="/admin/services" active-class="active">
            后台管理
          </router-link>
        </nav>

        <span class="topbar-status" aria-hidden="true">ONLINE // 战术链路</span>
      </div>
    </header>

    <main class="page">
      <router-view />
    </main>

    <nav class="bottom-nav" aria-label="底部导航">
      <router-link to="/" exact-active-class="active">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M9.5 21v-6h5v6" />
        </svg>
        <span>首页</span>
      </router-link>

      <router-link to="/orders" active-class="active">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 8h6M9 12h6M9 16h4" />
        </svg>
        <span>订单</span>
      </router-link>

      <router-link to="/profile" active-class="active">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20c1-3.5 4-5.5 7.5-5.5s6.5 2 7.5 5.5" />
        </svg>
        <span>我的</span>
      </router-link>
    </nav>
  </div>
</template>
