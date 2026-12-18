// 统一 JSON 返回格式：
// 成功 { success: true, message, data }
// 失败 { success: false, message }

export function ok(res, data = null, message = '操作成功', status = 200) {
  return res.status(status).json({ success: true, message, data });
}

export function fail(res, status, message) {
  return res.status(status).json({ success: false, message });
}
