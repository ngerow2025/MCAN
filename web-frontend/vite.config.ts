import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path';
import { viteStaticCopy } from "vite-plugin-static-copy";


// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    viteStaticCopy({
      targets: [
        {
          src: "node_modules/scichart/_wasm/scichart2d.wasm",
          dest: "/",
        },
        // same for 3d if needed:
        { 
          src: "node_modules/scichart/_wasm/scichart3d.wasm",
          dest: "/",
        },
      ],
    }),
  ],
  resolve: {
    alias: {
      "@dbc": path.resolve(__dirname, "../../Formula-DBC/")
    }
  }
})
