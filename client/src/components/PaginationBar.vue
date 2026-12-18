<script setup>
defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
});
defineEmits(['change']);
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="分页">
    <button
      type="button"
      class="btn btn-ghost btn-sm"
      :disabled="page <= 1"
      @click="$emit('change', page - 1)"
    >
      上一页
    </button>
    <span class="pagination-info">第 {{ page }} / {{ totalPages }} 页</span>
    <button
      type="button"
      class="btn btn-ghost btn-sm"
      :disabled="page >= totalPages"
      @click="$emit('change', page + 1)"
    >
      下一页
    </button>
  </nav>
</template>
