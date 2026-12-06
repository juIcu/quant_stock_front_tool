<template>
  <a-layout class="app-layout">
    <a-layout-header class="app-header">
      <div class="logo">量化选股工具</div>
      <a-menu
        theme="dark"
        mode="horizontal"
        :selected-keys="selectedKeys"
        class="app-menu"
        @click="handleMenuClick"
      >
        <a-menu-item key="/screener">选股</a-menu-item>
        <a-menu-item key="/strategies">策略管理</a-menu-item>
        <a-menu-item key="/detail">标的详情</a-menu-item>
      </a-menu>
      <div class="disclaimer">仅供研究分析，不含自动交易</div>
    </a-layout-header>
    <a-layout-content class="app-content">
      <router-view />
    </a-layout-content>
  </a-layout>
</template>

<script>
export default {
  name: 'App',
  computed: {
    selectedKeys() {
      // 详情页高亮"标的详情"，其余按路径
      return [this.$route.path === '/' ? '/screener' : this.$route.path]
    }
  },
  methods: {
    handleMenuClick({ key }) {
      if (key !== this.$route.path) this.$router.push(key)
    }
  }
}
</script>

<style>
html, body, #app { height: 100%; margin: 0; }
.app-layout { min-height: 100%; background: #f0f2f5; }
.app-header { display: flex; align-items: center; padding: 0 24px; }
.logo { color: #fff; font-size: 17px; font-weight: 600; margin-right: 32px; white-space: nowrap; }
.app-menu { flex: 1; background: transparent; border-bottom: none; }
.disclaimer { color: rgba(255, 255, 255, 0.55); font-size: 12px; white-space: nowrap; }
.app-content { padding: 20px 24px 40px; }
</style>
