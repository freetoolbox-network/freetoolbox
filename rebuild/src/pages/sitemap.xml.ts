import { getEmDashCollection, getEmDashReferences } from "emdash";
import { getRegisteredTool } from "../registry/tools";

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export async function GET({ request }: { request: Request }) {
  const origin = new URL(request.url).origin;
  const { entries: categories, error } = await getEmDashCollection("tool_categories", {
    orderBy: { sort_order: "asc" },
    limit: 100
  });
  if (error) throw error;

  const categoryEntries = await Promise.all(categories.map(async (category) => {
    const tools = [];
    let cursor: string | undefined;
    do {
      const result = await getEmDashReferences("tool_categories", category.id, "tools", {
        limit: 100,
        cursor
      });
      if (result.error) throw result.error;
      tools.push(...result.entries);
      cursor = result.nextCursor;
    } while (cursor);
    return { category, tools };
  }));

  const paths = new Set<string>(["/"]);
  for (const { category, tools } of categoryEntries) {
    paths.add(`/${category.id}/`);
    for (const tool of tools) {
      if (tool.data.status !== "published") continue;
      const implementation = getRegisteredTool(tool.data.tool_id);
      if (!implementation || implementation.category !== category.id) continue;
      paths.add(`/${category.id}/${tool.id}/`);
    }
  }

  const body = [...paths].map((path) =>
    `  <url><loc>${xmlEscape(new URL(path, origin).toString())}</loc></url>`
  ).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" }
  });
}