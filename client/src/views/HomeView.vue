<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getServicesApi } from '../api/services';
import { CATEGORY_FILTERS } from '../constants';
import { formatPrice } from '../utils/format';
import OrderModal from '../components/OrderModal.vue';
import PaginationBar from '../components/PaginationBar.vue';

const router = useRouter();

const services = ref([]);
const keywordInput = ref('');
const appliedKeyword = ref('');
const activeCategory = ref('全部');
const loading = ref(true);
const error = ref('');
const selectedService = ref(null);
const pagination = reactive({
  page: 1,
  pageSize: 6,
  total: 0,
  totalPages: 0,
});

async function loadServices() {
  loading.value = true;
  error.value = '';

  try {
    let data;
    // 数据量减少导致当前页越界时，自动回到最后一页
    for (;;) {
      data = await getServicesApi({
        keyword: appliedKeyword.value,
        category: activeCategory.value === '全部' ? '' : activeCategory.value,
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
    services.value = data.items;
    Object.assign(pagination, data.pagination);
  } catch (err) {
    error.value = err.message || '服务加载失败，请稍后重试';
    services.value = [];
  } finally {
    loading.value = false;
  }
}

function search() {
  appliedKeyword.value = keywordInput.value.trim();
  pagination.page = 1;
  loadServices();
}

function selectCategory(category) {
  if (activeCategory.value === category) return;
  activeCategory.value = category;
  appliedKeyword.value = keywordInput.value.trim();
  pagination.page = 1;
  loadServices();
}

function resetFilters() {
  keywordInput.value = '';
  appliedKeyword.value = '';
  activeCategory.value = '全部';
  pagination.page = 1;
  loadServices();
}

function changePage(page) {
  pagination.page = page;
  loadServices();
}

function openOrder(service) {
  if (service.status !== 'on') return;
  selectedService.value = service;
}

function handleCreated() {
  selectedService.value = null;
  router.push({ path: '/orders', query: { created: '1' } });
}

onMounted(loadServices);
</script>

<template>
  <section class="page-heading">
    <div>
      <p class="eyebrow">SERVICE HALL // 服务大厅</p>
      <h1>三角洲护航点单</h1>
      <p class="page-desc">选择护航、带出、摸金或保单服务，填写区服与数量后提交订单。</p>
    </div>
  </section>

  <form class="search-form" role="search" @submit.prevent="search">
    <input
      v-model="keywordInput"
      class="input"
      type="search"
      placeholder="搜索服务标题或描述"
      aria-label="搜索服务"
    />
    <button type="submit" class="btn btn-gold">搜索</button>
  </form>

  <div class="chip-row filter-row" role="group" aria-label="服务分类筛选">
    <button
      v-for="category in CATEGORY_FILTERS"
      :key="category"
      type="button"
      class="chip"
      :class="{ active: activeCategory === category }"
      @click="selectCategory(category)"
    >
      {{ category }}
    </button>
  </div>

  <p class="result-meta">
    共 {{ pagination.total }} 项服务
    <span v-if="pagination.totalPages > 1">
      · 第 {{ pagination.page }} / {{ pagination.totalPages }} 页
    </span>
  </p>

  <div v-if="loading" class="state-card">正在加载服务...</div>

  <div v-else-if="error" class="state-card">
    <p>{{ error }}</p>
    <button type="button" class="btn btn-ghost btn-sm" @click="loadServices">重新加载</button>
  </div>

  <div v-else-if="services.length === 0" class="state-card">
    <p>
      {{
        appliedKeyword || activeCategory !== '全部'
          ? '没有找到匹配的服务，换个关键词或分类试试。'
          : '暂时没有可下单的服务，请等待管理员上架。'
      }}
    </p>
    <button
      v-if="appliedKeyword || activeCategory !== '全部'"
      type="button"
      class="btn btn-ghost btn-sm"
      @click="resetFilters"
    >
      清空筛选
    </button>
  </div>

  <div v-else class="service-grid">
    <article
      v-for="service in services"
      :key="service.id"
      class="service-card"
      :class="{ 'is-off': service.status !== 'on' }"
    >
      <div class="service-top">
        <span class="category-tag">{{ service.category }}</span>
        <span class="service-state" :class="service.status === 'on' ? 'is-online' : 'is-offline'">
          {{ service.status === 'on' ? '可接单' : '已下架' }}
        </span>
      </div>

      <h2>{{ service.title }}</h2>
      <p class="service-desc">{{ service.description || '暂无服务描述' }}</p>

      <div class="service-bottom">
        <div class="price"><small>¥</small>{{ formatPrice(service.price) }}</div>
        <button
          type="button"
          class="btn btn-gold btn-sm"
          :disabled="service.status !== 'on'"
          @click="openOrder(service)"
        >
          {{ service.status === 'on' ? '立即下单' : '已下架' }}
        </button>
      </div>
    </article>
  </div>

  <PaginationBar :page="pagination.page" :total-pages="pagination.totalPages" @change="changePage" />

  <OrderModal
    v-if="selectedService"
    :service="selectedService"
    @close="selectedService = null"
    @created="handleCreated"
  />
</template>
