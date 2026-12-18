function pad(value) {
  return String(value).padStart(2, '0');
}

// 金额统一保留两位小数
export function formatPrice(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2) : '0.00';
}

// 数据库中的时间是 UTC（YYYY-MM-DD HH:MM:SS），转换为浏览器本地时间显示
export function formatDateTime(value) {
  if (!value) return '-';

  const raw = String(value).trim();
  const hasTimezone = /Z$|[+-]\d{2}:?\d{2}$/.test(raw);
  const date = new Date(hasTimezone ? raw : `${raw.replace(' ', 'T')}Z`);

  if (Number.isNaN(date.getTime())) return raw;

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}
