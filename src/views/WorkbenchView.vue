<template>
  <div class="research-workbench">
    <header class="system-nav nav-scrolled">
      <div class="nav-wrapper">
        <div class="nav-left">
          <div class="logo-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
          <span class="logo-text">Intelligent Intervention System</span>
        </div>
        <nav class="nav-menu">
          <div class="nav-item"><a href="#" class="active">工作台控制中心</a></div>
          <div class="nav-item"><a href="#">人群监测视图</a></div>
          <div class="nav-item"><a href="#">知识图谱管理</a></div>
        </nav>
        <div class="nav-right">
          <div class="user-profile">
            <div class="avatar">Dr.</div>
            <span>职业卫生中心</span>
          </div>
        </div>
      </div>
    </header>

    <div class="data-space-bg">
      <div class="particle p-pb">Pb</div>
      <div class="particle p-hg">Hg</div>
      <div class="particle p-cd">Cd</div>
      <div class="particle p-as">As</div>
    </div>

    <main class="workbench-main">
      <div class="workbench-header">
        <div class="header-info">
          <h1 class="page-title">职业金属暴露评估与决策工作台</h1>
          <div class="status-bar">
            <span class="status-item">评估对象：<strong>张建国 (ID: 10042)</strong></span>
            <span class="status-item">工种：<strong>冶炼车间 - 熔炼工</strong></span>
            <span class="status-item">流程状态：<strong :class="isAssessed ? 'text-success' : 'text-primary'">{{ isAssessed ? '推理完成' : '等待输入' }}</strong></span>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn-outline">导入历史档案</button>
          <button class="btn-primary" @click="generateReport" :disabled="!isAssessed">生成评估报告 (PDF)</button>
        </div>
      </div>

      <div class="workbench-grid">
        
        <section class="panel-col col-left interactive-card" @mousemove="handleMouseMove" @mouseleave="handleMouseLeave">
          <div class="panel-header">
            <h3>多源特征录入 (Input)</h3>
            <span class="badge">Feature</span>
          </div>
          <div class="panel-body">
            
            <div class="form-group">
              <label>环境与生物监测暴露水平</label>
              <div class="input-item">
                <span class="input-label">血 <strong>Pb</strong> (μg/L)</span>
                <input type="number" v-model="inputData.pb" :class="{'alert-border': inputData.pb > 1.0}" />
                <span class="status-icon" v-if="inputData.pb > 1.0">↑异常</span>
              </div>
              <div class="input-item">
                <span class="input-label">尿 <strong>Cd</strong> (μg/g)</span>
                <input type="number" v-model="inputData.cd" />
              </div>
              <div class="input-item">
                <span class="input-label">血 <strong>Hg</strong> (μg/L)</span>
                <input type="number" v-model="inputData.hg" />
              </div>
            </div>

            <div class="form-group">
              <label>个体与早期标志物特征</label>
              <div class="input-item">
                <span class="input-label">年龄 / 工龄 (年)</span>
                <input type="text" value="45 / 12" disabled class="disabled-input" />
              </div>
              <div class="file-upload-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
                <span>多组学筛查数据已接入 (已映射 BM-1, BM-2)</span>
              </div>
            </div>

            <button class="btn-compute" @click="runAssessment" :class="{'computing': isComputing}">
              {{ isComputing ? '模型计算推理中...' : '运行智能评估与因果推理 ✦' }}
            </button>
          </div>
        </section>

        <section class="panel-col col-center">
          
          <div class="interactive-card risk-panel" @mousemove="handleMouseMove" @mouseleave="handleMouseLeave">
            <div class="panel-header">
              <h3>复合风险量化 (Scoring)</h3>
              <span class="badge">Model</span>
            </div>
            
            <div class="risk-display" v-if="isAssessed">
              <div class="risk-score">
                <div class="score-circle danger">
                  <span class="score-val">87<span class="unit">%</span></span>
                  <span class="score-desc">靶器官高风险</span>
                </div>
                <div class="feature-importance">
                  <p>特征归因 (SHAP)</p>
                  <div class="bar-row"><span class="bar-label">Pb</span><div class="bar-track"><div class="bar-fill pb-fill" style="width: 65%"></div></div></div>
                  <div class="bar-row"><span class="bar-label">Cd</span><div class="bar-track"><div class="bar-fill cd-fill" style="width: 25%"></div></div></div>
                </div>
              </div>

              <div class="mini-chart">
                <span class="mini-chart-title">剂量-效应综合评估</span>
                <svg viewBox="0 0 400 120" preserveAspectRatio="none">
                  <line x1="20" y1="10" x2="20" y2="100" stroke="#E5E7EB" stroke-width="1.5"/>
                  <line x1="20" y1="100" x2="380" y2="100" stroke="#E5E7EB" stroke-width="1.5"/>
                  <path class="anim-dash-solid" d="M20,90 Q120,80 200,40 T380,15" fill="none" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>
                  <circle cx="200" cy="40" r="5" fill="#ffffff" stroke="#EF4444" stroke-width="3" class="pulse-point"/>
                </svg>
              </div>
            </div>
            <div class="empty-state" v-else>等待输入数据...</div>
          </div>

          <div class="interactive-card causal-panel bg-white-grid" @mousemove="handleMouseMove" @mouseleave="handleMouseLeave">
            <div class="panel-header">
              <h3>致病因果推理路径 (Explanation)</h3>
              <span class="badge">XAI Graph</span>
            </div>
            <div class="causal-graph-area" v-if="isAssessed">
              <svg class="graph-edges" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                  <marker id="arrowRed" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><polygon points="0 0, 8 4, 0 8" fill="#EF4444" /></marker>
                  <marker id="arrowGrey" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><polygon points="0 0, 8 4, 0 8" fill="#E5E7EB" /></marker>
                </defs>
                <path d="M 15 70 C 35 70, 35 30, 50 30" stroke="#E5E7EB" stroke-width="1.5" fill="none" marker-end="url(#arrowGrey)"/>
                <path d="M 15 30 C 35 30, 35 70, 50 70" stroke="#EF4444" stroke-width="3" fill="none" class="flow-path-anim-red"/>
                <path d="M 50 70 C 65 70, 65 50, 85 50" stroke="#EF4444" stroke-width="3" fill="none" marker-end="url(#arrowRed)" class="flow-path-anim-red" style="animation-delay: 0.5s"/>
              </svg>
              <div class="mock-node-rect node-danger" style="left: 15%; top: 30%;">Pb (超标)</div>
              <div class="mock-node-rect node-inactive" style="left: 15%; top: 70%;">Cd</div>
              <div class="mock-node-rect node-inactive" style="left: 50%; top: 30%;">BM-1</div>
              <div class="mock-node-rect node-danger" style="left: 50%; top: 70%;">BM-2 (异常)</div>
              <div class="mock-node-rect node-target" style="left: 85%; top: 50%;">靶器官 (肾脏)</div>
            </div>
            <div class="empty-state" v-else>等待推理...</div>
          </div>

        </section>

        <section class="panel-col col-right interactive-card" @mousemove="handleMouseMove" @mouseleave="handleMouseLeave">
          <div class="panel-header">
            <h3>智能干预推荐 (Recommendation)</h3>
            <span class="badge">Policy</span>
          </div>
          
          <div class="recommendation-list" v-if="isAssessed">
            
            <div class="action-card p1-card">
              <div class="card-head">
                <span class="priority">P1 紧急干预</span>
                <span class="confidence">匹配度 98%</span>
              </div>
              <h4 class="action-title">立即调离涉 Pb 冶炼岗位</h4>
              <p class="action-reason"><strong>推理依据：</strong>图谱捕捉到骨代谢标志物 BM-2 出现早期严重异常，且 Pb 累积暴露量已达阈值，存在极高的不可逆靶器官损伤风险。</p>
              
              <div class="feedback-actions">
                <button class="btn-accept" @click="handleFeedback(1, 'accept')">采纳执行</button>
                <button class="btn-reject" @click="handleFeedback(1, 'reject')">拒绝并反馈</button>
              </div>
              <div class="reject-box" v-if="rejectState === 1">
                <select class="reject-select"><option>选择拒绝原因用于模型微调...</option><option>无现实调岗条件</option><option>与个人病史冲突</option><option>算法过度干预</option></select>
                <button class="btn-submit-feedback">提交闭环反馈</button>
              </div>
            </div>

            <div class="action-card p2-card">
              <div class="card-head">
                <span class="priority">P2 医学干预</span>
                <span class="confidence">匹配度 85%</span>
              </div>
              <h4 class="action-title">启动专属医学营养支持方案</h4>
              <p class="action-reason"><strong>推理依据：</strong>辅助降低体内重金属负荷，修复早期细胞氧化应激损伤。</p>
              <div class="feedback-actions">
                <button class="btn-accept" @click="handleFeedback(2, 'accept')">采纳执行</button>
                <button class="btn-reject" @click="handleFeedback(2, 'reject')">拒绝并反馈</button>
              </div>
            </div>

          </div>
          <div class="empty-state" v-else>等待生成策略...</div>
        </section>

      </div>
    </main>

    <footer class="system-footer">
      <div class="footer-wrapper">
        <div class="footer-content">
          <div class="footer-brand">
            <div class="footer-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
              Intelligent Intervention System
            </div>
            <p class="brand-slogan">负责任地构建健康数据网络，为职业环境筑起科学防线。</p>
          </div>
          <div class="footer-links-grid">
            <div class="link-column"><h4>核心模型</h4><a>多级风险预警</a><a>复合暴露测算</a><a>因果知识推理</a><a>干预策略引擎</a></div>
            <div class="link-column"><h4>多源数据</h4><a>环境监测档案</a><a>流行病学流调</a><a>靶器官标志物</a><a>数据字典规范</a></div>
          </div>
        </div>
        <div class="footer-bottom">
          <div class="bottom-legal">
            <span>&copy; 2026 Occupational Health AI System. All rights reserved.</span>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'

// 表单输入数据状态
const inputData = ref({
  pb: 1.24,
  cd: 0.89,
  hg: 0.12
})

// 系统流程流转状态
const isComputing = ref(false)
const isAssessed = ref(false)
const rejectState = ref(0)

// 模拟触发推荐系统 Pipeline 运算
const runAssessment = () => {
  if (isAssessed.value) return // 防止重复点击
  isComputing.value = true
  
  // 模拟模型请求耗时
  setTimeout(() => {
    isComputing.value = false
    isAssessed.value = true
  }, 1500)
}

// 反馈闭环操作
const handleFeedback = (cardId, action) => {
  if (action === 'accept') {
    alert('已采纳策略，干预工单已生成！(Reward +1)')
    rejectState.value = 0
  } else {
    rejectState.value = cardId // 展开对应的反馈收集框
  }
}

const generateReport = () => {
  alert('正在生成基于当前因果推理与推荐结果的评估报告 PDF...')
}

// 统一的悬浮聚光灯交互特效 (复用首页核心逻辑)
const handleMouseMove = (e) => {
  const card = e.currentTarget
  const rect = card.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  card.style.setProperty('--mouse-x', `${x}px`)
  card.style.setProperty('--mouse-y', `${y}px`)
  card.style.setProperty('--glow-color', 'rgba(59, 130, 246, 0.05)')
  
  const rotateX = ((y - rect.height / 2) / (rect.height / 2)) * -1.5 
  const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 1.5
  card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`
}

const handleMouseLeave = (e) => {
  e.currentTarget.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)'
}
</script>

<style lang="scss" scoped>
/* 颜色系统 (严格遵循科研与医学风格) */
$color-primary: #1f77b4;
$color-bg: #F3F4F6; /* 工作台背景略深，凸显卡片 */
$color-surface: #FFFFFF;
$text-main: #1F2937;
$color-text-muted: #6B7280;
$color-border: #E5E7EB;

/* 语义色 */
$color-danger: #EF4444; /* P1高危红 */
$color-warning: #F59E0B; /* P2中危橙 */
$color-success: #22C55E; /* 安全/采纳绿 */

.research-workbench {
  min-height: 100vh; background-color: $color-bg;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  padding-top: 72px; /* 给固定导航留位 */
}

/* ==========================================
   1. 顶部导航 (精简版)
   ========================================== */
.system-nav {
  position: fixed; top: 0; left: 0; width: 100%; height: 72px;
  background: #ffffff; border-bottom: 1px solid rgba(0,0,0,0.05); z-index: 100;
  display: flex; justify-content: center;
  
  .nav-wrapper {
    width: 100%; max-width: 1400px; padding: 0 24px;
    display: flex; justify-content: space-between; align-items: center; height: 100%;
  }

  .nav-left { display: flex; align-items: center; gap: 10px; color: $text-main; font-weight: 700; font-size: 1.15rem; .logo-mark { width: 28px; height: 28px; color: $color-primary; display: flex; align-items: center; } }
  .nav-menu {
    display: flex; gap: 32px; height: 100%;
    .nav-item { display: flex; align-items: center; height: 100%; > a { color: $color-text-muted; text-decoration: none; font-size: 1.05rem; font-weight: 600; transition: color 0.2s; &:hover, &.active { color: $color-primary; } } }
  }
  .nav-right .user-profile {
    display: flex; align-items: center; gap: 12px; font-weight: 500; color: $text-main; font-size: 0.95rem;
    .avatar { width: 36px; height: 36px; border-radius: 50%; background: #e0f2fe; color: $color-primary; display: flex; justify-content: center; align-items: center; font-weight: 700; }
  }
}

/* 粒子背景 (弱化版) */
.data-space-bg {
  position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 0;
  .particle { position: absolute; font-weight: 900; opacity: 0.05; user-select: none; }
  .p-pb { top: 10%; left: 5%; font-size: 3rem; color: $color-danger; }
  .p-hg { top: 80%; right: 10%; font-size: 4rem; color: #9467bd; }
  .p-cd { top: 40%; left: 40%; font-size: 5rem; color: $color-warning; opacity: 0.03;}
  .p-as { top: 15%; right: 25%; font-size: 3rem; color: #8c564b; }
}

/* ==========================================
   2. 工作台主框架与顶栏
   ========================================== */
.workbench-main {
  position: relative; z-index: 1; max-width: 1400px; margin: 0 auto; padding: 40px 24px;
}

.workbench-header {
  display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 30px;
  .page-title { font-size: 2rem; font-weight: 800; color: $text-main; margin: 0 0 12px 0; letter-spacing: -0.5px;}
  .status-bar { 
    display: flex; gap: 20px; font-size: 0.95rem; color: $color-text-muted; 
    .status-item strong { color: $text-main; }
    .text-success { color: $color-success !important; }
    .text-primary { color: $color-primary !important; }
  }
  .header-actions {
    display: flex; gap: 12px;
    button { height: 40px; padding: 0 20px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: all 0.2s;}
    .btn-outline { background: #fff; border: 1px solid $color-border; color: $text-main; &:hover { background: #f9fafb; } }
    .btn-primary { background: $color-primary; border: none; color: #fff; &:hover { background: darken($color-primary, 5%); } &:disabled { background: #9ca3af; cursor: not-allowed; } }
  }
}

/* ==========================================
   3. 核心三栏网格布局 (推荐系统流水线)
   ========================================== */
.workbench-grid {
  display: grid;
  grid-template-columns: 320px 1fr 380px; /* 左：320px，中：自适应，右：380px */
  gap: 24px;
  align-items: stretch;
}

.panel-col {
  display: flex; flex-direction: column; gap: 24px;
}

/* 卡片通用基础及交互样式 */
.interactive-card {
  background: $color-surface; border-radius: 16px; border: 1px solid $color-border;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); padding: 24px;
  position: relative; overflow: hidden; transition: transform 0.1s linear, box-shadow 0.2s ease;

  &::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0;
    background: radial-gradient(circle 300px at var(--mouse-x, 50%) var(--mouse-y, 50%), var(--glow-color, rgba(0,0,0,0)), transparent 50%);
    pointer-events: none; z-index: 0; opacity: 0; transition: opacity 0.3s;
  }
  &:hover { box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); z-index: 10; }
  &:hover::before { opacity: 1; }
  > * { position: relative; z-index: 1; }

  /* 标题头统一规范 */
  .panel-header {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #f3f4f6; padding-bottom: 12px;
    h3 { font-size: 1.1rem; font-weight: 700; color: $text-main; margin: 0;}
    .badge { background: #f3f4f6; color: $color-text-muted; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: 600; font-family: monospace; }
  }
}

/* === 左栏：输入区 (Feature Input) === */
.form-group {
  margin-bottom: 24px;
  label { display: block; font-size: 0.9rem; font-weight: 600; color: $color-text-muted; margin-bottom: 12px; }
  
  .input-item {
    display: flex; align-items: center; justify-content: space-between; background: #f9fafb; padding: 10px 16px; border-radius: 8px; margin-bottom: 8px; border: 1px solid transparent; transition: all 0.2s;
    &:hover { border-color: #d1d5db; background: #fff;}
    .input-label { font-size: 0.95rem; color: $text-main; }
    input { width: 80px; padding: 6px 8px; border: 1px solid #d1d5db; border-radius: 6px; text-align: right; font-weight: 600; outline: none; }
    .alert-border { border-color: $color-danger; color: $color-danger; background: #fef2f2; }
    .status-icon { color: $color-danger; font-size: 0.8rem; font-weight: bold; margin-left: -10px; animation: pulseText 1.5s infinite;}
  }
  .disabled-input { background: transparent; border: none !important; color: $color-text-muted; }
  
  .file-upload-box {
    display: flex; align-items: center; gap: 10px; background: #ecfdf5; border: 1px dashed #6ee7b7; color: #059669; padding: 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 500;
    svg { width: 18px; height: 18px; }
  }
}

.btn-compute {
  width: 100%; background: $color-primary; color: #fff; border: none; padding: 14px; border-radius: 8px; font-size: 1.05rem; font-weight: 700; cursor: pointer; transition: all 0.3s;
  &:hover { background: darken($color-primary, 8%); transform: translateY(-2px); box-shadow: 0 10px 15px rgba(31,119,180,0.2); }
  &.computing { background: $color-warning; pointer-events: none; animation: pulseBtn 1.5s infinite; }
}

@keyframes pulseText { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
@keyframes pulseBtn { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.9; transform: scale(0.98); } 100% { opacity: 1; transform: scale(1); } }

/* === 中栏：风险与因果图谱 (Reasoning) === */
.risk-panel { flex: 1; display: flex; flex-direction: column; }
.causal-panel { flex: 1.5; display: flex; flex-direction: column; }

.empty-state { display: flex; justify-content: center; align-items: center; height: 100%; color: #9ca3af; font-size: 1rem; font-style: italic; min-height: 150px; }

/* 风险评分与 SHAP 归因 */
.risk-display { display: flex; flex-direction: column; gap: 20px; height: 100%; }
.risk-score {
  display: flex; align-items: center; gap: 30px;
  .score-circle {
    width: 100px; height: 100px; border-radius: 50%; display: flex; flex-direction: column; justify-content: center; align-items: center;
    border: 6px solid $color-danger; background: #fef2f2;
    .score-val { font-size: 2rem; font-weight: 800; color: $color-danger; line-height: 1; .unit { font-size: 1rem; } }
    .score-desc { font-size: 0.75rem; color: $color-danger; font-weight: 600; margin-top: 4px; }
  }
  .feature-importance {
    flex: 1; p { margin: 0 0 10px 0; font-size: 0.9rem; font-weight: 600; color: $color-text-muted; }
    .bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .bar-label { width: 20px; font-size: 0.85rem; font-weight: 700; color: $text-main; }
    .bar-track { flex: 1; height: 8px; background: #e5e7eb; border-radius: 4px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 4px; transition: width 1s ease-out; }
    .pb-fill { background: $color-danger; } .cd-fill { background: $color-warning; }
  }
}

/* 微缩剂量效应曲线 */
.mini-chart {
  flex: 1; position: relative; background: #f9fafb; border-radius: 12px; padding: 16px; border: 1px solid #f3f4f6;
  .mini-chart-title { display: block; font-size: 0.85rem; font-weight: 600; color: $color-text-muted; margin-bottom: 10px; }
  svg { width: 100%; height: 100px; overflow: visible; }
  .anim-dash-solid { stroke-dasharray: 500; stroke-dashoffset: 500; animation: drawLine 2s ease-out forwards; }
  .pulse-point { animation: pulseRed 1.5s infinite; transform-origin: 200px 40px; opacity: 0; animation: pointShow 0.5s forwards 1.8s, pulseRed 1.5s infinite 1.8s; }
}

@keyframes drawLine { to { stroke-dashoffset: 0; } }
@keyframes pointShow { to { opacity: 1; } }

/* 因果图谱展示 (网格背景 + 节点) */
.bg-white-grid {
  background-color: #ffffff;
  background-image: linear-gradient(to right, rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.03) 1px, transparent 1px);
  background-size: 20px 20px;
}
.causal-graph-area {
  position: relative; width: 100%; flex: 1; min-height: 200px;
  .graph-edges { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
  .flow-path-anim-red { stroke-dasharray: 8 6; animation: pathFlowRed 1s linear infinite; }
  @keyframes pathFlowRed { to { stroke-dashoffset: -14; } }

  .mock-node-rect {
    position: absolute; transform: translate(-50%, -50%); padding: 8px 16px; border-radius: 8px; font-weight: 600; font-size: 0.85rem; background: #fff; cursor: pointer; transition: all 0.2s;
    &:hover { transform: translate(-50%, -50%) scale(1.1); z-index: 10; box-shadow: 0 10px 20px rgba(0,0,0,0.1); }
  }
  .node-inactive { border: 1px solid #D1D5DB; color: #9CA3AF; }
  .node-danger { border: 2px solid $color-danger; color: $color-danger; background: #fef2f2; box-shadow: 0 4px 12px rgba(239,68,68,0.2); }
  .node-target { border: 2px solid $color-danger; color: #fff; background: $color-danger; }
}

/* === 右栏：智能干预推荐 (Recommendation) === */
.recommendation-list { display: flex; flex-direction: column; gap: 20px; }

.action-card {
  background: #fff; border: 1px solid $color-border; border-radius: 12px; padding: 20px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); transition: all 0.3s;
  
  &.p1-card { border-left: 5px solid $color-danger; }
  &.p2-card { border-left: 5px solid $color-primary; }
  
  .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 0.85rem; font-weight: 700; }
  .p1-card .priority { color: $color-danger; background: #fef2f2; padding: 4px 8px; border-radius: 4px;}
  .p2-card .priority { color: $color-primary; background: #eff6ff; padding: 4px 8px; border-radius: 4px;}
  .confidence { color: $color-success; }

  .action-title { font-size: 1.15rem; font-weight: 800; color: $text-main; margin: 0 0 10px 0; }
  .action-reason { font-size: 0.9rem; color: $color-text-muted; line-height: 1.6; margin-bottom: 16px; background: #f9fafb; padding: 10px; border-radius: 6px; }
  
  /* 闭环反馈按钮 */
  .feedback-actions { display: flex; gap: 10px; }
  button { flex: 1; padding: 10px; border-radius: 6px; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; }
  .btn-accept { background: $color-success; color: #fff; border: none; &:hover { background: darken($color-success, 5%); } }
  .btn-reject { background: #fff; color: $color-text-muted; border: 1px solid #d1d5db; &:hover { border-color: $text-main; color: $text-main; } }
  
  /* 反馈表单 */
  .reject-box {
    margin-top: 12px; padding-top: 12px; border-top: 1px dashed #e5e7eb; display: flex; flex-direction: column; gap: 8px;
    .reject-select { width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 6px; outline: none; font-family: inherit; }
    .btn-submit-feedback { background: $text-main; color: #fff; border: none; padding: 8px; }
  }
}

/* ==========================================
   4. 页脚规范对齐
   ========================================== */
.system-footer {
  background: #FFFFFF; border-top: 1px solid rgba(0,0,0,0.05); padding: 60px 0 20px; margin-top: 60px; display: flex; justify-content: center;
  .footer-wrapper { width: 100%; max-width: 1400px; padding: 0 24px; }
  .footer-content { display: flex; gap: 80px; margin-bottom: 40px; }
  .footer-brand { flex: 1; .footer-logo { display: flex; align-items: center; gap: 10px; font-size: 1.2rem; font-weight: 700; color: $text-main; margin-bottom: 16px; svg { width: 26px; height: 26px; color: $color-primary; } } .brand-slogan { font-size: 0.95rem; color: $color-text-muted; line-height: 1.6; max-width: 320px; } }
  .footer-links-grid { flex: 2; display: flex; justify-content: space-between; gap: 20px; .link-column { display: flex; flex-direction: column; gap: 10px; h4 { font-size: 1rem; font-weight: 600; color: $text-main; margin-bottom: 4px; } a { font-size: 0.9rem; color: $color-text-muted; text-decoration: none; cursor: pointer; &:hover { color: $color-primary; } } } }
  .footer-bottom { padding-top: 20px; border-top: 1px solid rgba(0,0,0,0.05); text-align: center; font-size: 0.85rem; color: $color-text-muted; }
}

/* 响应式降级 */
@media (max-width: 1200px) {
  .workbench-grid { grid-template-columns: 1fr; } /* 移动端改为垂直排列 */
  .system-nav .nav-menu { display: none; }
}
</style>