// cursor pagination: আগের অংশের শেষ id দিলে তার পরের সারিগুলো আসে।
// নতুন অর্ডার এলেও page নম্বরের মতো সারি সরে যায় না বা দুবার আসে না।
// orderBy-র শেষে id থাকা চাই, যাতে একই সময়ের সারির ক্রম বদলায় না।

export async function paginate(model, { cursor, limit }, { where = {}, orderBy = [{ createdAt: "desc" }, { id: "desc" }], ...query } = {}) {
  const [rows, total] = await Promise.all([
    model.findMany({ where, orderBy, take: limit + 1, ...(cursor && { cursor: { id: cursor }, skip: 1 }), ...query }),
    cursor ? null : model.count({ where }), // মোট সংখ্যা প্রথম অংশেই যথেষ্ট
  ]);
  const more = rows.length > limit;
  const items = more ? rows.slice(0, limit) : rows;
  return { items, total, nextCursor: more ? items.at(-1).id : null };
}
