<script setup>
import { onMounted, reactive, ref } from 'vue';
import { deleteServiceApi, getServicesApi } from '../api/services';
import { formatPrice } from '../utils/format';
import PaginationBar from '../components/PaginationBar.vue';
import ServiceFormModal from '../components/ServiceFormModal.vue';

const services = ref([]);
const keywordInput = ref('');
const appliedKeyword = ref('');
const loading = ref(true);
const error = ref('');
const notice = ref('');
const actionError = ref('');
const deletingId = ref(null);
const modalOpen = ref(false);
const editingService = ref(null);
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
    // 删除导致当前页越界时，自动回到最后一页
    for (;;) {
      data = await getServicesApi({
        keyword: appliedKeyword.value,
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
  notice.value = '';
  actionError.value = '';
  loadServices();
}

function resetSearch() {
  keywordInput.value = '';
  appliedKeyword.value = '';
  pagination.page = 1;
  loadServices();
}

function changePage(page) {
  pagination.page = page;
  actionError.value = '';
  loadServices();
}

function openCreate() {
  editingService.value = null;
  modalOpen.value = true;
}

function openEdit(service) {
  editingService.value = service;
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
  editingService.value = null;
}

async function handleSaved() {
  const wasEdit = Boolean(editingService.value);
  modalOpen.value = false;
  editingService.value = null;
  notice.value = wasEdit ? '服务已更新' : '服务已新增';
  actionError.value = '';
  await loadServices();
}

async function removeService(service) {
  if (deletingId.value !== null) return;
  if (!window.confirm(`确定删除服务“${service.title}”吗？删除后不可恢复。`)) return;

  notice.value = '';
  actionError.value = '';
  deletingId.value = service.id;
  try {
    await deleteServiceApi(service.id);
    notice.value = '服务已删除';
    await loadServices();
  } catch (err) {
    actionError.value = err.message || '删除服务失败，请稍后重试';
  } finally {
    deletingId.value = null;
  }
}

onMounted(loadServices);
</script>

<template>
  <section class="page-heading">
    <div>
      <p class="eyebrow">ADMIN CONSOLE // 后台管理</p>
      <h1>服务管理</h1>
      <p class="page-desc">维护服务大厅中的护航服务：新增、编辑、上下架或删除。</p>
    </div>
  </section>

  <div class="toolbar admin-toolbar">
    <form class="search-form" role="search" @submit.prevent="search">
      <input
        v-model="keywordInput"
        class="input"
        type="search"
        placeholder="搜索服务标题或描述"
        aria-label="搜索服务"
      />
      <button type="submit" class="btn btn-ghost">搜索</button>
    </form>
    <button type="button" class="btn btn-gold" @click="openCreate">+ 新增服务</button>
  </div>

  <p v-if="notice" class="notice" role="status">{{ notice }}</p>
  <p v-if="actionError" class="notice error" role="alert">{{ actionError }}</p>

  <p class="result-meta">
    共 {{ pagination.total }} 条服务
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
    <p>{{ appliedKeyword ? '没有找到匹配的服务。' : '暂时没有服务，点击“新增服务”创建第一条服务。' }}</p>
    <button
      v-if="appliedKeyword"
      type="button"
      class="btn btn-ghost btn-sm"
      @click="resetSearch"
    >
      清空搜索
    </button>
  </div>

  <div v-else class="admin-service-list">
    <article v-for="service in services" :key="service.id" class="admin-service-card">
      <div class="admin-service-main">
        <div class="admin-service-head">
          <h2>{{ service.title }}</h2>
          <span class="category-tag">{{ service.category }}</span>
          <span class="badge" :class="service.status === 'on' ? 'on' : 'off'">
            {{ service.status === 'on' ? '上架中' : '已下架' }}
          </span>
        </div>

        <p class="admin-service-desc">{{ service.description || '暂无服务描述' }}</p>

        <div class="admin-service-meta">
          <span class="admin-service-price">¥{{ formatPrice(service.price) }}</span>
          <span>服务 ID：{{ service.id }}</span>
        </div>
      </div>

      <div class="admin-service-actions">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="deletingId !== null"
          @click="openEdit(service)"
        >
          编辑
        </button>
        <button
          type="button"
          class="btn btn-danger btn-sm"
          :disabled="deletingId !== null"
          @click="removeService(service)"
        >
          {{ deletingId === service.id ? '删除中...' : '删除' }}
        </button>
      </div>
    </article>
  </div>

  <PaginationBar :page="pagination.page" :total-pages="pagination.totalPages" @change="changePage" />

  <ServiceFormModal
    v-if="modalOpen"
    :service="editingService"
    @close="closeModal"
    @saved="handleSaved"
  />
</template>
