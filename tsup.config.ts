import { defineConfig } from "tsup";

// src/index.ts → dist/index.js 하나로 묶습니다. 패키지(express 등)는 node_modules에서 불러옵니다.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "node",
  target: "node20",
  outDir: "dist",
  clean: true,
  sourcemap: true,
});
