<script setup>
import { computed, ref } from 'vue';
import { createOrderApi } from '../api/orders';
import { formatPrice } from '../utils/format';
import BaseModal from './BaseModal.vue';

const props = defineProps({
  service: { type: Object, required: true },
});
const emit = defineEmits(['close', 'created']);

const serverName = ref('国服');
const quantity = ref(1);
const remark = ref('');
const submitting = ref(false);
const error = ref('');

const amount = computed(() => {
  const count = Number(quantity.value);
  const price = Number(props.service.price) || 0;
  if (!Number.isInteger(count) || count < 1 || count > 99) return 0;
  return Math.round(price * count * 100) / 100;
});

async function submitOrder() {
  error.value = '';

  const count = Number(quantity.value);
  if (!Number.isInteger(count) || count < 1 || count > 99) {
    error.value = '数量需为 1-99 的整数';
    return;
  }

  const server = serverName.value.trim();
  if (!server) {
    error.value = '请填写区服，例如：国服';
    return;
  }
  if (server.length > 50) {
    error.value = '区服不能超过 50 个字符';
    return;
  }
  if (remark.value.trim().length > 200) {
    error.value = '备注不能超过 200 个字符';
    return;
  }

  submitting.value = true;
  try {
    await createOrderApi({
      service_id: props.service.id,
      server_name: server,
      quantity: count,
      remark: remark.value.trim(),
    });
    emit('created');
  } catch (err) {
    error.value = err.message || '下单失败，请稍后重试';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <BaseModal
    title="提交订单"
    eyebrow="NEW ORDER // 下单"
    :closable="!submitting"
    @close="emit('close')"
  >
    <div class="order-service-box">
      <div>
        <span class="category-tag">{{ service.category }}</span>
        <h3>{{ service.title }}</h3>
      </div>
      <span class="order-service-price">¥{{ formatPrice(service.price) }}</span>
    </div>

    <form class="order-form" novalidate @submit.prevent="submitOrder">
      <div class="field">
        <label for="order-server">区服</label>
        <input
          id="order-server"
          v-model="serverName"
          class="input"
          type="text"
          maxlength="50"
          placeholder="例如：国服 / 亚服"
          autocomplete="off"
        />
      </div>

      <div class="field">
        <label for="order-quantity">数量</label>
        <input
          id="order-quantity"
          v-model.number="quantity"
          class="input"
          type="number"
          min="1"
          max="99"
          step="1"
          inputmode="numeric"
        />
        <small class="field-hint">数量需为 1-99 的整数，订单金额 = 服务单价 × 数量。</small>
      </div>

      <div class="field">
        <label for="order-remark">备注（选填）</label>
        <textarea
          id="order-remark"
          v-model="remark"
          class="textarea"
          rows="3"
          maxlength="200"
          placeholder="例如：可开始时间、想打的地图或特别需求"
        ></textarea>
      </div>

      <div class="order-total">
        <span>预计订单金额</span>
        <strong>¥{{ formatPrice(amount) }}</strong>
      </div>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" :disabled="submitting" @click="emit('close')">
          取消
        </button>
        <button type="submit" class="btn btn-gold" :disabled="submitting">
          {{ submitting ? '提交中...' : '确认下单' }}
        </button>
      </div>
    </form>
  </BaseModal>
</template>
