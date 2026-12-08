import { createApp } from 'vue';
import App from './App.vue';
import { installI18n } from './i18n';
import './fluent.ts';

const app = createApp(App);
installI18n(app);
app.mount('#app');
