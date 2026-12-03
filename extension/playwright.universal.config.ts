import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'magister/tests/e2e',testMatch:'magister.spec.mjs',timeout:45000,workers:1,reporter:'list',use:{trace:'retain-on-failure'}});
