import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    vue({
      // Fluent UI Web Components 是原生自定义元素，告诉 Vue 模板编译器不要把
      // fluent-* 解析成 Vue 组件（否则会当成未注册组件处理，属性绑定也会失效）。
      template: {
        compilerOptions: {
          isCustomElement: (tag: string) => tag.startsWith('fluent-'),
        },
      },
    }),
  ],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
});
