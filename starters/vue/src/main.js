import { createApp } from 'vue';
import { WowPlugin } from 'wowjs/vue';
import 'wowjs/wow.css';
import './style.css';
import App from './App.vue';

createApp(App).use(WowPlugin).mount('#app');
