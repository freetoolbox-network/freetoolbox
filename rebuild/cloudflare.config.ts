import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "freetoolbox-prototype",
    compatibilityDate: "2026-02-24",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/worker.ts",
    triggers: [
      triggers.scheduled({ schedule: "* * * * *" })
    ],
    env: {
      DB: bindings.d1({ name: "freetoolbox-prototype" }),
      MEDIA: bindings.r2({ name: "freetoolbox-prototype-media" }),
      EMDASH_ROOMS: bindings.durableObject({
        worker: "freetoolbox-prototype",
        exportName: "EmDashRoom"
      })
    },
    exports: {
      EmDashRoom: exports.durableObject({ storage: "sqlite" })
    }
  }
});