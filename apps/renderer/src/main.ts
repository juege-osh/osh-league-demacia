import { createApp } from 'vue';
import { createPinia } from 'pinia';

import App from './App.vue';
import { router } from './router';
import './styles/tokens.css';
import './styles/main.css';

const appTitle = 'League Demacia';

router.afterEach((to) => {
  const routeTitle = typeof to.meta.title === 'string' ? to.meta.title : '';
  document.title = routeTitle ? `${appTitle} - ${routeTitle}` : appTitle;
});

createApp(App).use(createPinia()).use(router).mount('#app');
