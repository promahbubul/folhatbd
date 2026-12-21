const PAGE_SIZE = 20;

export async function paginate(model, page, { where = {}, orderBy = [{ createdAt: "desc" }, { id: "desc" }], ...query } = {}) {
  const [items, total] = await Promise.all([
    model.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, ...query }),
    model.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
