import ImageCompressor from "../tools/image-compressor/ImageCompressor.astro";

export const toolRegistry = {
  "image-compressor": {
    id: "image-compressor",
    category: "image",
    component: ImageCompressor
  }
} as const;

export type ToolId = keyof typeof toolRegistry;

export function getRegisteredTool(toolId: string) {
  if (!Object.hasOwn(toolRegistry, toolId)) return null;
  return toolRegistry[toolId as ToolId];
}