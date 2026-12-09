import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({base:'./',plugins:[VitePWA({registerType:'autoUpdate',manifest:{name:'KABU 株式損益シミュレーター',short_name:'KABU',lang:'ja',start_url:'./',scope:'./',display:'standalone',background_color:'#101922',theme_color:'#101922',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]},workbox:{globPatterns:['**/*.{js,css,html,svg,png}']}})]});
