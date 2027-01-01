import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // android/ios는 Capacitor가 생성한 네이티브 프로젝트 — 빌드 산출물(JS 브리지 포함)이라 lint 대상이 아니다.
  { ignores: ["dist", "android", "ios", "docs/game", "docs/qa"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },
  // scripts/*.mjs 는 파일만 .{ts,tsx} 밖이라 문법만 봤다(2027-01-01 점검 7/7-3) — ci-local 의 죽은 잠금 걷기 같은
  // 평소 안 타는 갈래에 오타가 있어도 그 상황이 와야 터졌다. 퍼펫티어 page.evaluate(() => …) 안은 브라우저 전역(document 등)을
  // 그대로 쓰므로 node · browser 전역을 같이 연다(no-undef 로 실제 오타만 잡고, 있는 전역까지 에러로 만들지 않는다)
  {
    extends: [js.configs.recommended],
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.node, ...globals.browser },
    },
    rules: { "no-unused-vars": "off", "no-empty": ["error", { allowEmptyCatch: true }] },
  },
);
