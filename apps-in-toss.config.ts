import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  // 콘솔 appName과 동일해야 해요.
  appName: "dodgebullets",

  brand: {
    primaryColor: "#e4b657"
  },

  permissions: [],
  webBundleDir: "dist"
});
