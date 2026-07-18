import { createRouter, createWebHashHistory } from 'vue-router';
import ClientView from '@/views/ClientView.vue';
import CareerView from '@/views/CareerView.vue';
import DebugView from '@/views/DebugView.vue';
import HistoryView from '@/views/HistoryView.vue';
import HextechAugmentsView from '@/views/HextechAugmentsView.vue';
import MatchView from '@/views/MatchView.vue';
import OpggView from '@/views/OpggView.vue';
import ToolsView from '@/views/ToolsView.vue';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/client' },
    { path: '/dashboard', redirect: '/client' },
    { path: '/client', component: ClientView, meta: { title: '客户端' } },
    { path: '/career', component: CareerView, meta: { title: '生涯' } },
    { path: '/history', component: HistoryView, meta: { title: '战绩' } },
    { path: '/match', component: HistoryView, meta: { title: '战绩' } },
    { path: '/live-game', component: MatchView, meta: { title: '对局信息' } },
    { path: '/opgg', component: OpggView, meta: { title: 'OP.GG' } },
    {
      path: '/hextech-augments',
      component: HextechAugmentsView,
      meta: { title: '海克斯科技大乱斗' },
    },
    { path: '/tools', component: ToolsView, meta: { title: '其他功能' } },
    { path: '/settings', redirect: '/client' },
    { path: '/debug', component: DebugView, meta: { title: '调试' } },
  ],
});
