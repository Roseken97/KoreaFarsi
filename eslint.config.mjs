import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored agent skills (third-party, not app code):
    ".claude/**",
    // pdf.js build files copied into public/ for the in-app PDF reader (third-party, minified):
    "public/pdf.worker.min.mjs",
    "public/pdfjs/**",
  ]),
]);

export default eslintConfig;
