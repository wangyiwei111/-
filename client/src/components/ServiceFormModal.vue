<script setup>
import { computed, reactive, ref } from 'vue';
import { createServiceApi, updateServiceApi } from '../api/services';
import { SERVICE_CATEGORIES } from '../constants';
import BaseModal from './BaseModal.vue';

const props = defineProps({
  service: { type: Object, default: null },
});
const emit = defineEmits(['close', 'saved']);

const isEdit = computed(() => Boolean(props.service?.id));

// 编辑时回填原值；新增时给一个默认分类
const form = reactive({
  title: props.service?.title || '',
  category: props.service?.category || SERVICE_CATEGORIES[0],
  price: props.service?.price ?? '',
  description: props.service?.description || '',
  status: props.service?.status || 'on',
});

const submitting = ref(false);
const error = ref('');

async function submitService() {
  error.value = '';

  const title = form.title.trim();
  const category = form.category;
  const price = Number(form.price);
  const description = form.description.trim();
  const status = form.status;

  if (!title) {
    error.value = '请填写服务标题';
    return;
  }
  if (title.length > 80) {
    error.value = '服务标题不能超过 80 个字符';
    return;
  }
  if (!SERVICE_CATEGORIES.includes(category)) {
    error.value = '请选择有效的服务分类';
    return;
  }
  if (form.price === '' || form.price === null || !Number.isFinite(price) || price <= 0) {
    error.value = '价格必须是大于 0 的数字';
    return;
  }
  if (price > 1000000) {
    error.value = '价格不能超过 1000000';
    return;
  }
  if (description.length > 500) {
    error.value = '服务描述不能超过 500 个字符';
    return;
  }

  const payload = {
    title,
    category,
    price: Math.round(price * 100) / 100,
    description,
    status,
  };

  submitting.value = true;
  try {
    if (isEdit.value) {
      await updateServiceApi(props.service.id, payload);
    } else {
      await createServiceApi(payload);
    }
    emit('saved');
  } catch (err) {
    error.value = err.message || '保存失败，请稍后重试';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <BaseModal
    :title="isEdit ? '编辑服务' : '新增服务'"
    :eyebrow="isEdit ? 'EDIT SERVICE // 编辑' : 'NEW SERVICE // 新增'"
    :closable="!submitting"
    @close="emit('close')"
  >
    <form class="order-form" novalidate @submit.prevent="submitService">
      <div class="field">
        <label for="service-title">服务标题</label>
        <input
          id="service-title"
          v-model="form.title"
          class="input"
          type="text"
          maxlength="80"
          placeholder="例如：烽火地带 · 绝密护航"
        />
      </div>

      <div class="field-row">
        <div class="field">
          <label for="service-category">分类</label>
          <select id="service-category" v-model="form.category" class="input">
            <option v-for="item in SERVICE_CATEGORIES" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>

        <div class="field">
          <label for="service-price">价格（元）</label>
          <input
            id="service-price"
            v-model.number="form.price"
            class="input"
            type="number"
            min="0.01"
            step="0.01"
            inputmode="decimal"
            placeholder="188"
          />
        </div>
      </div>

      <div class="field">
        <label for="service-description">服务描述</label>
        <textarea
          id="service-description"
          v-model="form.description"
          class="textarea"
          rows="3"
          maxlength="500"
          placeholder="简单说明服务内容、适用场景和注意事项"
        ></textarea>
      </div>

      <div class="field">
        <label for="service-status">上架状态</label>
        <select id="service-status" v-model="form.status" class="input">
          <option value="on">上架中（用户可下单）</option>
          <option value="off">已下架（保留展示但不可下单）</option>
        </select>
      </div>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" :disabled="submitting" @click="emit('close')">
          取消
        </button>
        <button type="submit" class="btn btn-primary" :disabled="submitting">
          {{ submitting ? '保存中...' : isEdit ? '保存修改' : '创建服务' }}
        </button>
      </div>
    </form>
  </BaseModal>
</template>
