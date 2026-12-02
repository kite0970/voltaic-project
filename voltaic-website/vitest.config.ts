import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

// 루트 2D 사이트 테스트만 실행한다. circuit-lab-vr 은 node --test 를 쓰는 별도 프로젝트다.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { exclude: [...configDefaults.exclude, "circuit-lab-vr/**"] },
});
