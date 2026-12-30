import { getEmDashReferences } from "emdash";

export async function getAllCategoryTools(categorySlug: string) {
  const entries: Awaited<ReturnType<typeof getEmDashReferences>>["entries"] = [];
  let cursor: string | undefined;

  do {
    const result = await getEmDashReferences("tool_categories", categorySlug, "tools", {
      limit: 100,
      cursor
    });
    if (result.error) throw result.error;
    entries.push(...result.entries);
    cursor = result.nextCursor;
  } while (cursor);

  // Reference queries expose cursor pagination but no orderBy option.
  // Sort the complete result after pagination so every category uses the same order.
  return entries.sort((a, b) => {
    const orderDifference = Number(a.data.sort_order ?? 100) - Number(b.data.sort_order ?? 100);
    if (orderDifference !== 0) return orderDifference;
    return String(a.data.name ?? "").localeCompare(String(b.data.name ?? ""));
  });
}
