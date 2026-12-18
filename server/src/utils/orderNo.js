import crypto from 'node:crypto';

function pad(value) {
  return String(value).padStart(2, '0');
}

// 订单号：DH + 年月日时分秒 + 4 位随机数
export function generateOrderNo() {
  const now = new Date();
  const datePart = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');

  return `DH${datePart}${crypto.randomInt(1000, 10000)}`;
}
