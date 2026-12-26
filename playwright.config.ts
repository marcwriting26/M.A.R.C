import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests',
  timeout:30000,
  fullyParallel:true,
  workers:2,
  use:{baseURL:'http://127.0.0.1:4173',headless:true,launchOptions:process.env.MARC_CHROMIUM_PATH?{executablePath:process.env.MARC_CHROMIUM_PATH,args:['--disable-gpu','--no-sandbox']}:{}},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:false,timeout:30000},
});
