import { defineConfig } from "@playwright/test";

export default defineConfig({ testMatch: "tests/*.browser.ts", workers: 1 });
