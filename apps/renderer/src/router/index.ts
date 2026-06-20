import { createRouter, createWebHashHistory } from 'vue-router';
import DashboardView from '@/views/DashboardView.vue';
import ClientView from '@/views/ClientView.vue';
import CareerView from '@/views/CareerView.vue';
import DebugView from '@/views/DebugView.vue';
import MatchView from '@/views/MatchView.vue';
import SettingsView from '@/views/SettingsView.vue';
import ToolsView from '@/views/ToolsView.vue';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', component: DashboardView },
    { path: '/client', component: ClientView },
    { path: '/career', component: CareerView },
    { path: '/match', component: MatchView },
    { path: '/tools', component: ToolsView },
    { path: '/settings', component: SettingsView },
    { path: '/debug', component: DebugView },
  ],
});
