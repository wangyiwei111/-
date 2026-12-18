// 与服务端保持一致的服务分类
export const SERVICE_CATEGORIES = ['护航', '带出', '摸金', '保单'];

export const CATEGORY_FILTERS = ['全部', ...SERVICE_CATEGORIES];

// 订单状态中文名与样式标识
export const ORDER_STATUS_META = {
  pending: { label: '待接单', tone: 'pending' },
  in_progress: { label: '进行中', tone: 'in_progress' },
  completed: { label: '已完成', tone: 'completed' },
  cancelled: { label: '已取消', tone: 'cancelled' },
};

export const ORDER_STATUS_FILTERS = [
  { value: '', label: '全部' },
  { value: 'pending', label: ORDER_STATUS_META.pending.label },
  { value: 'in_progress', label: ORDER_STATUS_META.in_progress.label },
  { value: 'completed', label: ORDER_STATUS_META.completed.label },
  { value: 'cancelled', label: ORDER_STATUS_META.cancelled.label },
];
