import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import path from "path";
import { visualizer } from "rollup-plugin-visualizer";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.VITE_API_URL;
  // 에이전트(챗봇) 서버 — 키는 VITE_ 접두어가 없어 브라우저 번들에 들어가지 않고,
  // 개발 서버 프록시가 `/proxy/agent` 요청에 붙여 넘긴다 (src/pages/agent/api/agent-api.ts)
  const agentTarget = env.AGENT_API_URL;
  const agentKey = env.AGENT_API_KEY;

  const proxy: Record<string, ProxyOptions> = {};
  if (apiTarget) {
    proxy["/api"] = {
      target: apiTarget,
      changeOrigin: true,
      rewrite: (requestPath) => requestPath.replace(/^\/api/, ""),
      configure: (server) => {
        server.on("proxyReq", (proxyRequest) => {
          proxyRequest.removeHeader("origin");
        });
      },
    };
  }
  if (agentTarget) {
    proxy["/proxy/agent"] = {
      target: agentTarget,
      changeOrigin: true,
      rewrite: (requestPath) => requestPath.replace(/^\/proxy\/agent/, ""),
      configure: (server) => {
        server.on("proxyReq", (proxyRequest) => {
          proxyRequest.removeHeader("origin");
          // `Bearer` 가 아니라 `ApiKey` (에이전트 API 명세 1)
          if (agentKey)
            proxyRequest.setHeader("Authorization", `ApiKey ${agentKey}`);
        });
      },
    };
  }

  return {
    server: {
      host: "0.0.0.0",
      port: 8880,
      proxy,
    },
    plugins: [
      react(),
      svgr({
        svgrOptions: {
          titleProp: true,
          exportType: "default",
          ref: true,
          svgo: false,
        },
        include: "**/*.svg?react",
      }),
      visualizer({
        // 빌드할 때마다 브라우저가 열리지 않게 한다 — stats.html 은 직접 열어 본다
        open: false,
        filename: "stats.html",
        gzipSize: true,
        brotliSize: true,
      }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    /** DevExtreme SCSS (node_modules) dan keladigan Sass deprecation spamini kamaytirish */
    css: {
      preprocessorOptions: {
        scss: {
          quietDeps: true,
          silenceDeprecations: ["import", "global-builtin", "color-functions"],
        },
      },
    },

    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("devextreme/ui/data_grid")) return "dx-datagrid";

              if (id.includes("devextreme/ui")) return "dx-widgets";

              if (id.includes("devextreme-react")) return "dx-react";

              if (id.includes("devextreme-quill")) return "dx-quill";

              if (id.includes("exceljs")) return "excel";

              return "vendor";
            }
          }
        },
      },
    },
  };
});
