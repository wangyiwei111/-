import { createRouter, createWebHistory } from 'vue-router';
import AppLayout from '../components/AppLayout.vue';
import LoginView from '../views/LoginView.vue';
import HomeView from '../views/HomeView.vue';
import OrdersView from '../views/OrdersView.vue';
import ProfileView from '../views/ProfileView.vue';
import AdminServicesView from '../views/AdminServicesView.vue';
import { useUserStore } from '../stores/user';

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { guestOnly: true, title: '登录 / 注册' },
  },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'home',
        component: HomeView,
        meta: { title: '服务大厅' },
      },
      {
        path: 'orders',
        name: 'orders',
        component: OrdersView,
        meta: { title: '我的订单' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: ProfileView,
        meta: { title: '个人中心' },
      },
      {
        path: 'admin/services',
        name: 'admin-services',
        component: AdminServicesView,
        meta: { requiresAdmin: true, title: '服务管理' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

// 路由守卫：未登录跳登录页；普通用户不能访问管理页；已登录用户不再进入登录页
router.beforeEach((to) => {
  const userStore = useUserStore();

  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  if (to.meta.guestOnly && userStore.isLoggedIn) {
    return { path: '/' };
  }
  if (to.meta.requiresAdmin && !userStore.isAdmin) {
    return { path: '/' };
  }
  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 三角洲护航点单` : '三角洲护航点单';
});

export default router;
