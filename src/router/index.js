import { createRouter, createWebHistory } from 'vue-router';
import StudioView from '../components/StudioView.vue';
import MonitoringHistory from '../components/MonitoringHistory.vue';
import AIAgentHub from '../components/AIAgentHub.vue';
import BenchmarkView from '../components/BenchmarkView.vue';
import AuditHistoryView from '../components/AuditHistoryView.vue';

// Route `name`s intentionally match the old activeTab ids ('studio',
// 'monitoring', 'ai-agent', 'benchmark', 'history') — lighthouseStore's
// activeTab getter/setActiveTab action bridge to the router using these
// exact strings, so every existing store.activeTab / setActiveTab() call
// site keeps working unchanged.
const routes = [
  { path: '/', name: 'studio', component: StudioView },
  { path: '/monitoring', name: 'monitoring', component: MonitoringHistory },
  { path: '/ai-agent', name: 'ai-agent', component: AIAgentHub },
  { path: '/benchmark', name: 'benchmark', component: BenchmarkView },
  { path: '/history', name: 'history', component: AuditHistoryView },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
