<script setup>
import { onBeforeUnmount, onMounted, useId } from 'vue';

const props = defineProps({
  title: { type: String, required: true },
  eyebrow: { type: String, default: '' },
  closable: { type: Boolean, default: true },
});
const emit = defineEmits(['close']);
const titleId = useId();

let previousOverflow = '';

function requestClose() {
  if (props.closable) emit('close');
}

function handleKeydown(event) {
  if (event.key === 'Escape') requestClose();
}

onMounted(() => {
  // 打开弹窗时锁定页面滚动
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow;
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div class="modal-overlay" @click.self="requestClose">
      <section class="modal-card" role="dialog" aria-modal="true" :aria-labelledby="titleId">
        <header class="modal-head">
          <div>
            <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
            <h2 :id="titleId">{{ title }}</h2>
          </div>
          <button
            type="button"
            class="modal-close"
            aria-label="关闭弹窗"
            :disabled="!closable"
            @click="requestClose"
          >
            ×
          </button>
        </header>
        <div class="modal-body">
          <slot />
        </div>
      </section>
    </div>
  </Teleport>
</template>
