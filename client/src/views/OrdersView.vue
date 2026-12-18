<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { cancelOrderApi, getOrdersApi, updateOrderStatusApi } from '../api/orders';
import { ORDER_STATUS_FILTERS, ORDER_STATUS_META } from '../constants';
import { useUserStore } from '../stores/user';
import { formatDateTime, formatPrice } from '../utils/format';
import PaginationBar from '../components/PaginationBar.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const orders = ref([]);
const activeStatus = ref('');
const loading = ref(true);
const error = ref('');
const actionError = ref('');
const actionLoading = ref(null);
const createdNotice = ref(false);
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
});

const isAdmin = computed(() => userStore.isAdmin);
const currentUserId = computed(() => userStore.user?.id);

function statusMeta(status) {
  return ORDER_STATUS_META[status] || { label: status || '未知状态', tone: 'completed' };
}

async function loadOrders() {
  loading.value = true;
  error.value = '';

  try {
    let data;
    // 订单数量减少导致当前页越界时，自动回到最后一页
    for (;;) {
      data = await getOrdersApi({
        status: activeStatus.value,
        page: pagination.page,
        pageSize: pagination.pageSize,
      });
      if (
        data.items.length === 0 &&
        data.pagination.total > 0 &&
        pagination.page > data.pagination.totalPages
      ) {
        pagination.page = data.pagination.totalPages;
        continue;
      }
      break;
    }
    orders.value = data.items;
    Object.assign(pagination, data.pagination);
  } catch (err) {
    error.value = err.message || '订单加载失败，请稍后重试';
    orders.value = [];
  } finally {
    loading.value = false;
  }
}

function changeStatusFilter(status) {
  if (activeStatus.value === status) return;
  activeStatus.value = status;
  pagination.page = 1;
  actionError.value = '';
  loadOrders();
}

function clearStatusFilter() {
  activeStatus.value = '';
  pagination.page = 1;
  loadOrders();
}

function changePage(page) {
  pagination.page = page;
  actionError.value = '';
  loadOrders();
}

function canCancel(order) {
  return order.status === 'pending' && order.user_id === currentUserId.value;
}

function hasAdminActions(order) {
  return isAdmin.value && ['pending', 'in_progress'].includes(order.status);
}

function showActions(order) {
  return canCancel(order) || hasAdminActions(order);
}

function isBusy(order, action) {
  return actionLoading.value === `${action}-${order.id}`;
}

async function handleCancel(order) {
  if (actionLoading.value) return;
  if (!window.confirm(`确认取消订单 ${order.order_no} 吗？`)) return;

  actionError.value = '';
  actionLoading.value = `cancel-${order.id}`;
  try {
    await cancelOrderApi(order.id);
    await loadOrders();
  } catch (err) {
    actionError.value = err.message || '取消订单失败，请稍后重试';
  } finally {
    actionLoading.value = null;
  }
}

async function handleStatus(order, nextStatus) {
  if (actionLoading.value) return;
  if (
    nextStatus === 'completed' &&
    !window.confirm(`确认将订单 ${order.order_no} 标记为已完成吗？`)
  ) {
    return;
  }

  actionError.value = '';
  actionLoading.value = `status-${order.id}`;
  try {
    await updateOrderStatusApi(order.id, nextStatus);
    await loadOrders();
  } catch (err) {
    actionError.value = err.message || '更新订单状态失败，请稍后重试';
  } finally {
    actionLoading.value = null;
  }
}

onMounted(() => {
  // 从下单弹窗跳转过来时显示一次成功提示，并清理地址栏参数
  if (route.query.created === '1') {
    createdNotice.value = true;
    router.replace({ path: '/orders' });
  }
  loadOrders();
});
</script>

<template>
  <section class="page-heading">
    <div>
      <p class="eyebrow">ORDER CENTER // 订单</p>
      <h1>我的订单</h1>
      <p class="page-desc">
        {{
          isAdmin
            ? '管理员视角：这里显示全部用户的订单，可将待接单订单接单、将进行中订单标记完成。'
            : '查看自己的下单记录；待接单订单可以取消，其余状态由管理员处理。'
        }}
      </p>
    </div>
  </section>

  <div class="chip-row filter-row" role="group" aria-label="订单状态筛选">
    <button
      v-for="filter in ORDER_STATUS_FILTERS"
      :key="filter.value"
      type="button"
      class="chip"
      :class="{ active: activeStatus === filter.value }"
      @click="changeStatusFilter(filter.value)"
    >
      {{ filter.label }}
    </button>
  </div>

  <p v-if="createdNotice" class="notice" role="status">下单成功，订单已提交，等待管理员接单。</p>
  <p v-if="actionError" class="notice error" role="alert">{{ actionError }}</p>
  <p class="result-meta">
    共 {{ pagination.total }} 条订单
    <span v-if="pagination.totalPages > 1">
      · 第 {{ pagination.page }} / {{ pagination.totalPages }} 页
    </span>
  </p>

  <div v-if="loading" class="state-card">正在加载订单...</div>

  <div v-else-if="error" class="state-card">
    <p>{{ error }}</p>
    <button type="button" class="btn btn-ghost btn-sm" @click="loadOrders">重新加载</button>
  </div>

  <div v-else-if="orders.length === 0" class="state-card">
    <p>
      {{
        activeStatus
          ? '当前筛选条件下没有订单。'
          : isAdmin
            ? '暂时没有任何订单。'
            : '还没有订单，去服务大厅看看吧。'
      }}
    </p>
    <button
      v-if="activeStatus"
      type="button"
      class="btn btn-ghost btn-sm"
      @click="clearStatusFilter"
    >
      查看全部订单
    </button>
    <router-link v-else-if="!isAdmin" to="/" class="btn btn-gold btn-sm">去下单</router-link>
  </div>

  <div v-else class="order-list">
    <article v-for="order in orders" :key="order.id" class="order-card">
      <div class="order-head">
        <div>
          <span class="order-no-label">订单号</span>
          <span class="order-no">{{ order.order_no }}</span>
        </div>
        <span class="badge" :class="statusMeta(order.status).tone">
          {{ statusMeta(order.status).label }}
        </span>
      </div>

      <h3>{{ order.service_title }}</h3>

      <dl class="order-meta">
        <div v-if="isAdmin">
          <dt>下单用户</dt>
          <dd>{{ order.username }}</dd>
        </div>
        <div>
          <dt>区服</dt>
          <dd>{{ order.server_name || '未填写' }}</dd>
        </div>
        <div>
          <dt>数量</dt>
          <dd>× {{ order.quantity }}</dd>
        </div>
        <div>
          <dt>订单金额</dt>
          <dd class="price-cell">¥{{ formatPrice(order.total_price) }}</dd>
        </div>
        <div>
          <dt>下单时间</dt>
          <dd>{{ formatDateTime(order.created_at) }}</dd>
        </div>
      </dl>

      <p class="order-remark"><span>备注</span>{{ order.remark || '无' }}</p>

      <div v-if="showActions(order)" class="order-actions">
        <button
          v-if="canCancel(order)"
          type="button"
          class="btn btn-danger btn-sm"
          :disabled="actionLoading !== null"
          @click="handleCancel(order)"
        >
          {{ isBusy(order, 'cancel') ? '取消中...' : '取消订单' }}
        </button>

        <template v-if="isAdmin">
          <button
            v-if="order.status === 'pending'"
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="actionLoading !== null"
            @click="handleStatus(order, 'in_progress')"
          >
            {{ isBusy(order, 'status') ? '处理中...' : '接单' }}
          </button>
          <button
            v-else-if="order.status === 'in_progress'"
            type="button"
            class="btn btn-gold btn-sm"
            :disabled="actionLoading !== null"
            @click="handleStatus(order, 'completed')"
          >
            {{ isBusy(order, 'status') ? '处理中...' : '标记完成' }}
          </button>
        </template>
      </div>
    </article>
  </div>

  <PaginationBar :page="pagination.page" :total-pages="pagination.totalPages" @change="changePage" />
</template>
