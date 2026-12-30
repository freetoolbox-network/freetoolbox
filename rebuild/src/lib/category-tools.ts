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

  return entries;
}
