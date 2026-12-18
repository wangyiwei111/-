// 解析分页参数，非法值回退到默认值
export function parsePagination(query, defaultPageSize, maxPageSize = 50) {
  const rawPage = Number(query.page);
  const rawPageSize = Number(query.pageSize);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  let pageSize = Number.isInteger(rawPageSize) && rawPageSize > 0 ? rawPageSize : defaultPageSize;
  pageSize = Math.min(pageSize, maxPageSize);

  return {
    page,
    pageSize,
    offset: (page - 1) * pageSize,
  };
}

export function buildPagination(page, pageSize, total) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}
