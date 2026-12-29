<template>
  <div class="apple-landing">
    <HeroAuroraCanvas />

    <!-- 1. Apple Liquid Glass 顶部导航栏 -->
    <header class="glass-header">
      <div class="header-inner">
        <button type="button" class="brand-trigger" @click="scrollToSection('top')">
          <span class="brand-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2.5L3 7l9 4.5L21 7l-9-4.5z" />
              <path d="M3 16.5L12 21l9-4.5" />
              <path d="M3 11.75L12 16.25l9-4.5" />
            </svg>
          </span>
          <span class="brand-copy">
            <span class="brand-name">{{ PRODUCT_SHORT_NAME }}</span>
            <span class="brand-tag">职业金属复合暴露循证平台</span>
          </span>
        </button>

        <nav class="header-nav" aria-label="首页锚点导航">
          <a href="#capabilities" @click.prevent="scrollToSection('capabilities')">核心工作台</a>
          <a href="#experience-guide" @click.prevent="scrollToSection('experience-guide')">验证路径</a>
          <a href="#experience-note" @click.prevent="scrollToSection('experience-note')">方法学边界</a>
        </nav>

        <div class="header-actions">
          <button type="button" class="nav-link-btn" @click="goToAgent">医学知识问答</button>
          <button type="button" class="nav-cta-btn" @click="goToSystem">
            <span>进入工作台</span>
            <el-icon aria-hidden="true"><ArrowRight /></el-icon>
          </button>
        </div>
      </div>
    </header>

    <!-- 2. Apple × Gemini Keynote Hero -->
    <main id="top" ref="heroRootRef" class="landing-main">
      <section class="hero-stage">
        <div class="hero-pill js-hero-reveal">
          <svg class="gemini-spark" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 1.5C10.6 6.2 13.8 9.4 18.5 10C13.8 10.6 10.6 13.8 10 18.5C9.4 13.8 6.2 10.6 1.5 10C6.2 9.4 9.4 6.2 10 1.5Z" fill="url(#sparkGrad)" />
            <defs>
              <linearGradient id="sparkGrad" x1="1.5" y1="1.5" x2="18.5" y2="18.5" gradientUnits="userSpaceOnUse">
                <stop stop-color="#0071E3" />
                <stop offset="0.55" stop-color="#6366F1" />
                <stop offset="1" stop-color="#06B6D4" />
              </linearGradient>
            </defs>
          </svg>
          <span>NHANES 2017–2018 建模底座</span>
          <span class="pill-sep" aria-hidden="true">·</span>
          <span>11 项职业金属暴露与四阶循证闭环</span>
        </div>

        <h1 class="hero-headline js-hero-reveal">
          <span class="headline-base">{{ heroTitleLines[0] }}</span>
          <span class="headline-spectrum">{{ heroTitleLines[1] }}</span>
        </h1>

        <p class="hero-lead js-hero-reveal">
          围绕重金属与环境复合暴露，将档案口径核验、智能表格清洗、12 项健康结局条件估计、职业暴露因果图谱与分级干预方案融为一体，带来边界清晰、证据可溯的临床决策支持体验。
        </p>

        <div class="hero-actions js-hero-reveal">
          <button type="button" class="btn-apple-primary" @click="goToSystem">
            <span>开始评估与决策</span>
            <el-icon aria-hidden="true"><ArrowRight /></el-icon>
          </button>
          <button type="button" class="btn-apple-glass" @click="goToCausal">
            <span>探索因果证据图谱</span>
          </button>
          <button type="button" class="btn-apple-link" @click="scrollToSection('experience-guide')">
            <span>四步验证路线</span>
          </button>
        </div>

        <!-- 四阶悬浮流程 Dock -->
        <div class="workflow-dock js-hero-reveal" role="navigation" aria-label="系统四阶核心工作流">
          <button type="button" class="dock-item" @click="goToSystem">
            <span class="dock-num">1</span>
            <span class="dock-body">
              <span class="dock-head"><strong>暴露档案与清洗</strong><span class="dock-chip">数据治理</span></span>
              <span class="dock-desc">单人 10 项口径核验与批量表格映射</span>
            </span>
          </button>

          <button type="button" class="dock-item" @click="navigateTo('/risk')">
            <span class="dock-num">2</span>
            <span class="dock-body">
              <span class="dock-head"><strong>12 项结局条件估计</strong><span class="dock-chip">模型推演</span></span>
              <span class="dock-desc">SHAP 归因、剂量响应与队列预警</span>
            </span>
          </button>

          <button type="button" class="dock-item" @click="goToCausal">
            <span class="dock-num">3</span>
            <span class="dock-body">
              <span class="dock-head"><strong>四层因果知识图谱</strong><span class="dock-chip">循证溯源</span></span>
              <span class="dock-desc">暴露源 → 标志物 → 机制 → 临床结局</span>
            </span>
          </button>

          <button type="button" class="dock-item" @click="goToPlan">
            <span class="dock-num">4</span>
            <span class="dock-body">
              <span class="dock-head"><strong>分级干预与问答</strong><span class="dock-chip">行动闭环</span></span>
              <span class="dock-desc">工程防护清单与循证医学文献检索</span>
            </span>
          </button>
        </div>
      </section>

      <!-- 3. Apple Bento 核心工作台标本展示区 -->
      <section id="capabilities" class="bento-section apple-scroll-reveal">
        <div class="section-intro">
          <span class="section-pill">核心工作台矩阵</span>
          <h2>严谨口径、透明推演与可追溯证据链</h2>
          <p>每个视图均源自系统真实运行的分析模块，拒绝脱离样本类型与测量单位的笼统推断。</p>
        </div>

        <div class="bento-grid">
          <!-- Bento 1：可交互实时暴露标本 -->
          <article class="bento-card" @click="goToSystem">
            <div class="bento-stage">
              <div class="stage-bar">
                <span class="stage-title">样本口径核验</span>
                <span class="stage-status is-safe">已匹配参考界值</span>
              </div>

              <div class="metal-switcher" role="group" aria-label="切换预览金属指标" @click.stop>
                <button
                  v-for="item in previewBiomarkers"
                  :key="item.symbol"
                  type="button"
                  class="metal-pill"
                  :class="{ 'is-selected': activeMetalSymbol === item.symbol }"
                  :aria-pressed="activeMetalSymbol === item.symbol"
                  @click="activeMetalSymbol = item.symbol"
                >
                  <span>{{ item.symbol }}</span>
                  <small>{{ item.shortName }}</small>
                </button>
              </div>

              <div class="biomarker-spotlight">
                <div class="spotlight-top">
                  <div>
                    <strong class="spotlight-name">{{ activeBiomarker.label }}</strong>
                    <span class="spotlight-sample">{{ activeBiomarker.sample }}</span>
                  </div>
                  <div class="spotlight-reading">
                    <span class="reading-num">{{ activeBiomarker.value }}</span>
                    <span class="reading-unit">{{ activeBiomarker.unit }}</span>
                  </div>
                </div>

                <div class="gauge-rail">
                  <div
                    class="gauge-fill"
                    :class="activeBiomarker.tone"
                    :style="{ width: activeBiomarker.fillPct + '%' }"
                  />
                  <span class="gauge-ref" style="left: 65%" title="参考界值 100%" />
                </div>

                <div class="spotlight-meta">
                  <span>{{ activeBiomarker.refNote }}</span>
                  <span class="ratio-chip" :class="activeBiomarker.tone">{{ activeBiomarker.ratio }}</span>
                </div>
              </div>

              <div class="stage-foot">
                <span>缺失值严格保留为空，不作填零</span>
                <strong>5 / 10 项可比对</strong>
              </div>
            </div>

            <div class="bento-copy">
              <div class="copy-head">
                <h3>暴露档案与多维分析</h3>
                <span class="enter-cue">数据接入 <el-icon aria-hidden="true"><ArrowRight /></el-icon></span>
              </div>
              <p>支持单人暴露档案录入与参考值核对、群体 CSV/Excel 批量导入、字段自动映射及相关性、分位数、PCA 和分布图联动。</p>
            </div>
          </article>

          <!-- Bento 2：条件估计与剂量响应曲面 -->
          <article class="bento-card" @click="navigateTo('/risk')">
            <div class="bento-stage">
              <div class="stage-bar">
                <span class="stage-title">剂量响应与局部归因</span>
                <span class="stage-status is-model">NHANES v5</span>
              </div>

              <div class="curve-card">
                <div class="curve-head">
                  <div>
                    <strong>全血铅 (Pb) 条件敏感性曲线</strong>
                    <small>固定协变量 · 收缩压条件估计</small>
                  </div>
                  <span class="delta-pill">ΔSBP +4.8 mmHg</span>
                </div>

                <svg class="response-svg" viewBox="0 0 320 136" aria-hidden="true">
                  <defs>
                    <linearGradient id="appleBandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#0071E3" stop-opacity="0.18" />
                      <stop offset="100%" stop-color="#5E5CE6" stop-opacity="0.02" />
                    </linearGradient>
                    <linearGradient id="appleCurveGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stop-color="#0891B2" />
                      <stop offset="52%" stop-color="#0071E3" />
                      <stop offset="100%" stop-color="#7C5CFF" />
                    </linearGradient>
                  </defs>

                  <line x1="20" y1="20" x2="300" y2="20" class="svg-grid" />
                  <line x1="20" y1="54" x2="300" y2="54" class="svg-grid" />
                  <line x1="20" y1="88" x2="300" y2="88" class="svg-grid" />
                  <line x1="20" y1="104" x2="300" y2="104" class="svg-axis" />

                  <path
                    d="M 24 90 C 88 86, 144 64, 206 44 C 246 31, 274 22, 296 14 L 296 40 C 274 47, 246 56, 206 68 C 144 84, 88 100, 24 103 Z"
                    fill="url(#appleBandGrad)"
                  />
                  <path
                    d="M 24 96 C 88 92, 144 74, 206 56 C 246 44, 274 35, 296 27"
                    fill="none"
                    stroke="url(#appleCurveGrad)"
                    stroke-width="2.75"
                    stroke-linecap="round"
                  />

                  <line x1="206" y1="14" x2="206" y2="104" class="svg-guide" />
                  <circle cx="206" cy="56" r="9" class="svg-pulse" />
                  <circle cx="206" cy="56" r="4" class="svg-dot" />

                  <text x="24" y="128" class="svg-tick">10 μg/L</text>
                  <text x="206" y="128" text-anchor="middle" class="svg-tick is-active">当前 42 μg/L</text>
                  <text x="296" y="128" text-anchor="end" class="svg-tick">80 μg/L</text>
                </svg>
              </div>

              <div class="stage-foot">
                <span>Pb × Cd 联合响应与 SHAP 归因</span>
                <strong>12 项生理结局</strong>
              </div>
            </div>

            <div class="bento-copy">
              <div class="copy-head">
                <h3>条件估计与队列相对预警</h3>
                <span class="enter-cue">风险分析 <el-icon aria-hidden="true"><ArrowRight /></el-icon></span>
              </div>
              <p>基于已部署模型计算 12 项健康指标条件估计，提供 SHAP 局部贡献、铅输入敏感性、铅镉联合响应及全文件相对预警排序。</p>
            </div>
          </article>

          <!-- Bento 3：动态流光因果知识图谱 -->
          <article class="bento-card" @click="goToCausal">
            <div class="bento-stage">
              <div class="stage-bar">
                <span class="stage-title">四层循证通路</span>
                <span class="stage-status is-evidence">PMID / 指南可溯</span>
              </div>

              <div class="dag-stage">
                <svg class="dag-wires" viewBox="0 0 320 144" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M 88 42 C 120 42, 122 48, 152 48" class="wire-base" />
                  <path d="M 88 42 C 120 42, 122 100, 152 100" class="wire-base" />
                  <path d="M 88 104 C 120 104, 122 100, 152 100" class="wire-base" />
                  <path d="M 218 48 C 236 48, 238 42, 254 42" class="wire-base" />
                  <path d="M 218 100 C 236 100, 238 104, 254 104" class="wire-base" />

                  <path d="M 88 42 C 120 42, 122 48, 152 48" class="wire-flow" />
                  <path d="M 88 104 C 120 104, 122 100, 152 100" class="wire-flow wire-delay" />
                  <path d="M 218 48 C 236 48, 238 42, 254 42" class="wire-flow" />
                  <path d="M 218 100 C 236 100, 238 104, 254 104" class="wire-flow wire-delay" />
                </svg>

                <div class="dag-cols">
                  <div class="dag-col">
                    <span class="dag-label">暴露标志物</span>
                    <div class="dag-node is-source">
                      <strong>血铅 Pb</strong>
                      <small>蓄电池 / 熔炼</small>
                    </div>
                    <div class="dag-node is-source">
                      <strong>血镉 Cd</strong>
                      <small>电镀 / 焊接</small>
                    </div>
                  </div>
                  <div class="dag-col">
                    <span class="dag-label">毒理机制</span>
                    <div class="dag-node is-mech">
                      <strong>ROS 应激</strong>
                      <small>NO 活性下降</small>
                    </div>
                    <div class="dag-node is-mech">
                      <strong>肾小管损伤</strong>
                      <small>MT 蛋白饱和</small>
                    </div>
                  </div>
                  <div class="dag-col">
                    <span class="dag-label">结局与防护</span>
                    <div class="dag-node is-target">
                      <strong>SBP / DBP</strong>
                      <small>排风 + 复查</small>
                    </div>
                    <div class="dag-node is-target">
                      <strong>肾功 eGFR</strong>
                      <small>轮岗 + 监测</small>
                    </div>
                  </div>
                </div>
              </div>

              <div class="stage-foot">
                <span>覆盖 Pb、Cd、Hg 等 11 项因子</span>
                <strong>原文一键核查</strong>
              </div>
            </div>

            <div class="bento-copy">
              <div class="copy-head">
                <h3>职业暴露因果知识图谱</h3>
                <span class="enter-cue">因果图谱 <el-icon aria-hidden="true"><ArrowRight /></el-icon></span>
              </div>
              <p>覆盖 11 种金属与环境因子的暴露来源、生物标志物、毒理机制、健康结局与防护控制链路，直接衔接分级干预方案与问答。</p>
            </div>
          </article>
        </div>
      </section>

      <!-- 4. 四步体验路径 -->
      <section id="experience-guide" class="guide-section apple-scroll-reveal">
        <div class="section-intro">
          <span class="section-pill">推荐体验路线</span>
          <h2>四步走通公开样本决策闭环</h2>
          <p>无需准备本地文件，使用内置合成档案与 NHANES 2017–2018 公开成人体检样本即可完成端到端体验。</p>
        </div>

        <div class="guide-grid">
          <article
            v-for="item in experienceGuides"
            :key="item.num"
            class="guide-card"
            @click="item.action()"
          >
            <div class="guide-top">
              <div class="guide-art-wrap">
                <img :src="item.illustration" alt="" class="guide-art" loading="lazy" />
              </div>
              <span class="guide-num">{{ item.num }}</span>
            </div>
            <h3>{{ item.title }}</h3>
            <p>{{ item.desc }}</p>
            <button type="button" class="guide-cta" @click.stop="item.action()">
              <span>{{ item.cta }}</span>
              <el-icon aria-hidden="true"><ArrowRight /></el-icon>
            </button>
          </article>
        </div>

        <!-- 方法学边界声明 -->
        <div id="experience-note" class="boundary-card" role="note" aria-label="公开数据体验与系统边界说明">
          <div class="boundary-label">
            <span class="boundary-dot" aria-hidden="true" />
            <span>方法学与临床边界说明</span>
          </div>
          <p>
            单人示例采用显式标记的合成参考档案；群体演示采用 NHANES 2017–2018 公开成人体检子样本。所有模型输出均为横断面健康指标条件估计与队列内相对排序，仅供职业卫生科研与风险筛查辅助参考，不替代临床诊断、职业病鉴定或现场工程合规裁定。
          </p>
        </div>
      </section>
    </main>

    <!-- 5. Apple 极简页脚 -->
    <footer class="apple-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <span class="footer-title">{{ PRODUCT_NAME }}</span>
          <span class="footer-copy">© 2026 Occupational Metal Co-Exposure Decision Support Platform</span>
        </div>
        <nav class="footer-nav" aria-label="页脚快捷导航">
          <a href="#capabilities" @click.prevent="scrollToSection('capabilities')">核心工作台</a>
          <a href="/data-cleaning" @click.prevent="goToCleaning">数据清洗</a>
          <a href="/causal" @click.prevent="goToCausal">因果图谱</a>
          <a href="/plan" @click.prevent="goToPlan">干预方案</a>
          <a href="/agent" @click.prevent="goToAgent">医学知识问答</a>
        </nav>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ArrowRight } from '@element-plus/icons-vue'
import { PRODUCT_NAME, PRODUCT_SHORT_NAME } from '~/utils/product'
import workflowCleaning from '~/assets/illustrations/workflow/table-cleaning.svg'
import workflowRisk from '~/assets/illustrations/workflow/risk-assessment.svg'
import workflowSource from '~/assets/illustrations/workflow/source-index.svg'
import workflowFollowUp from '~/assets/illustrations/workflow/follow-up.svg'

useHead({
  title: PRODUCT_NAME,
})

const heroTitleLines = ['面向职业金属复合暴露的', '智能干预推荐与决策支持系统']
const heroRootRef = ref<HTMLElement | null>(null)
let gsapCtx: gsap.Context | null = null

const previewBiomarkers = [
  {
    symbol: 'Pb',
    shortName: '血铅',
    label: '全血铅 · Pb',
    sample: '全血样本 · Whole Blood',
    value: '42.0',
    unit: 'μg/L',
    ratio: '120% 参考值',
    fillPct: 78,
    tone: 'is-elevated',
    refNote: 'CDC / CSTE 成人参考界值：35.0 μg/L',
  },
  {
    symbol: 'Cd',
    shortName: '血镉',
    label: '全血镉 · Cd',
    sample: '全血样本 · Whole Blood',
    value: '3.20',
    unit: 'μg/L',
    ratio: '64% 参考值',
    fillPct: 44,
    tone: 'is-normal',
    refNote: 'OSHA 职业血镉参考界值：5.0 μg/L',
  },
  {
    symbol: 'As',
    shortName: '尿砷',
    label: '尿形态砷 · As',
    sample: '随机尿 · Speciated',
    value: '28.0',
    unit: 'μg/L',
    ratio: '80% 参考值',
    fillPct: 56,
    tone: 'is-moderate',
    refNote: 'Mayo 毒性形态砷参考：< 35.0 μg/L',
  },
] as const

const activeMetalSymbol = ref<'Pb' | 'Cd' | 'As'>('Pb')
const activeBiomarker = computed(
  () => previewBiomarkers.find(item => item.symbol === activeMetalSymbol.value) ?? previewBiomarkers[0]
)

const goToSystem = () => navigateTo('/datainput')
const goToAgent = () => navigateTo('/agent')
const goToCleaning = () => navigateTo('/data-cleaning')
const goToCausal = () => navigateTo('/causal')
const goToPlan = () => navigateTo('/plan')

const experienceGuides = [
  {
    num: '01',
    title: '录入或体验公开样本',
    desc: '在数据输入页一键填入合成示例或体验 NHANES 公开样本，也可先前往数据清洗页规范原始表格。',
    cta: '前往数据输入',
    illustration: workflowCleaning,
    action: goToSystem,
  },
  {
    num: '02',
    title: '运行风险条件估计',
    desc: '支持单人 12 项生理结局估计与 20 人公开队列全文件评估，直观查看相对预警排序与归因图表。',
    cta: '前往风险分析',
    illustration: workflowRisk,
    action: () => navigateTo('/risk'),
  },
  {
    num: '03',
    title: '核查因果证据链路',
    desc: '按金属或结局浏览四层因果知识图谱，追溯研究类型、统计指标、原文定位与现场核查要点。',
    cta: '前往因果图谱',
    illustration: workflowSource,
    action: goToCausal,
  },
  {
    num: '04',
    title: '制定干预与循证问答',
    desc: '衔接岗位防护、监测随访与交接清单，或在医学知识问答中围绕铅镉暴露与健康结局深入追问。',
    cta: '前往干预方案',
    illustration: workflowFollowUp,
    action: goToPlan,
  },
]

const scrollToSection = (id: string) => {
  if (typeof document === 'undefined') return
  const target = document.getElementById(id)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

onMounted(() => {
  if (!heroRootRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsapCtx = gsap.context(() => {
    gsap.from('.js-hero-reveal', {
      y: 22,
      opacity: 0,
      duration: 0.78,
      stagger: 0.085,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    })
  }, heroRootRef.value)
})

onBeforeUnmount(() => {
  gsapCtx?.revert()
})
</script>

<style scoped>
.apple-landing {
  position: relative;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #ffffff 0%, #f5f5f7 38%, #f5f5f7 100%);
  color: var(--ink-primary);
  font-family: var(--font-sans);
  overflow-x: clip;
}

.apple-landing *,
.apple-landing *::before,
.apple-landing *::after {
  box-sizing: border-box;
}

/* =========================================================
   1. Apple Liquid Glass Header
   ========================================================= */
.glass-header {
  position: sticky;
  inset-block-start: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(24px) saturate(190%);
  -webkit-backdrop-filter: blur(24px) saturate(190%);
  border-bottom: 1px solid rgba(15, 23, 42, 0.065);
}

.header-inner {
  max-width: 1280px;
  min-height: 60px;
  margin-inline: auto;
  padding: 8px clamp(18px, 3vw, 36px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.brand-trigger {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 11px;
  cursor: pointer;
  text-align: left;
}

.brand-emblem {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1d1d1f 0%, #0071e3 100%);
  color: #ffffff;
  display: grid;
  place-items: center;
  box-shadow: 0 4px 12px -3px rgba(0, 113, 227, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.28);
  flex-shrink: 0;
}

.brand-emblem svg {
  width: 18px;
  height: 18px;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.brand-name {
  font-family: var(--font-display);
  font-size: 0.98rem;
  font-weight: 700;
  color: #1d1d1f;
  letter-spacing: -0.02em;
}

.brand-tag {
  font-size: 0.7rem;
  color: #6e6e73;
  font-weight: 500;
}

.header-nav {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.042);
}

.header-nav a {
  text-decoration: none;
  color: #424245;
  font-size: 0.84rem;
  font-weight: 550;
  padding: 6px 15px;
  border-radius: 999px;
  transition: color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
}

.header-nav a:hover {
  color: #1d1d1f;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.header-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.nav-link-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: #424245;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 550;
  padding: 7px 14px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.18s ease, background-color 0.18s ease;
}

.nav-link-btn:hover {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.07);
}

.nav-cta-btn {
  appearance: none;
  border: 0;
  background: #1d1d1f;
  color: #ffffff;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.2s var(--ease-standard), box-shadow 0.2s ease;
}

.nav-cta-btn:hover {
  background: #0071e3;
  box-shadow: 0 6px 18px -6px rgba(0, 113, 227, 0.45);
}

.nav-cta-btn:active {
  transform: scale(0.98);
}

/* =========================================================
   2. Hero Stage
   ========================================================= */
.landing-main {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1280px;
  margin-inline: auto;
  padding-inline: clamp(18px, 3vw, 36px);
  flex: 1;
}

.hero-stage {
  padding-block: clamp(54px, 7.5vw, 94px) clamp(38px, 5vw, 56px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.hero-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 16px 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.84);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 2px 12px -4px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  font-size: 0.8rem;
  font-weight: 550;
  color: #424245;
  margin-bottom: 24px;
}

.gemini-spark {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.pill-sep {
  color: #b0b3ba;
}

.hero-headline {
  margin: 0 0 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-family: var(--font-display);
  font-size: clamp(2.15rem, 4.8vw, 4.1rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.035em;
}

.headline-base {
  color: #1d1d1f;
}

.headline-spectrum {
  background: linear-gradient(110deg, #0071e3 0%, #5e5ce6 46%, #7c5cff 76%, #0891b2 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-lead {
  max-width: 660px;
  margin: 0 0 32px;
  font-size: clamp(0.98rem, 1.35vw, 1.12rem);
  line-height: 1.72;
  color: #6e6e73;
  font-weight: 450;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: clamp(36px, 5vw, 54px);
}

.btn-apple-primary {
  appearance: none;
  border: 0;
  padding: 13px 26px;
  border-radius: 999px;
  background: linear-gradient(180deg, #1a84ff 0%, #0071e3 100%);
  color: #ffffff;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  box-shadow:
    0 2px 6px rgba(0, 113, 227, 0.24),
    0 12px 28px -8px rgba(0, 113, 227, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  transition: transform 0.24s var(--ease-standard), box-shadow 0.24s ease, filter 0.2s ease;
}

.btn-apple-primary:hover {
  transform: translateY(-1.5px);
  box-shadow:
    0 4px 10px rgba(0, 113, 227, 0.28),
    0 16px 34px -8px rgba(0, 113, 227, 0.52),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.btn-apple-primary:active {
  transform: scale(0.98);
}

.btn-apple-glass {
  appearance: none;
  padding: 13px 24px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.1);
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(16px);
  color: #1d1d1f;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 10px -4px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  transition: transform 0.24s var(--ease-standard), border-color 0.2s ease, background-color 0.2s ease;
}

.btn-apple-glass:hover {
  transform: translateY(-1.5px);
  background: #ffffff;
  border-color: rgba(0, 113, 227, 0.26);
  color: #0071e3;
}

.btn-apple-link {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 11px 16px;
  border-radius: 999px;
  color: #0071e3;
  font: inherit;
  font-size: 0.92rem;
  font-weight: 550;
  cursor: pointer;
  transition: background-color 0.18s ease;
}

.btn-apple-link:hover {
  background: rgba(0, 113, 227, 0.07);
}

/* Floating Workflow Dock */
.workflow-dock {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 10px;
  border-radius: 26px;
  background: rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid rgba(15, 23, 42, 0.07);
  box-shadow:
    0 2px 6px rgba(0, 0, 0, 0.025),
    0 20px 48px -20px rgba(15, 23, 42, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}

.dock-item {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 18px;
  padding: 15px 16px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s var(--ease-standard);
}

.dock-item:hover {
  background: #ffffff;
  border-color: rgba(15, 23, 42, 0.065);
  box-shadow: 0 8px 22px -10px rgba(15, 23, 42, 0.1);
  transform: translateY(-2px);
}

.dock-num {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(0, 113, 227, 0.09);
  color: #0071e3;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.dock-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.dock-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.dock-head strong {
  font-size: 0.92rem;
  font-weight: 650;
  color: #1d1d1f;
}

.dock-chip {
  font-size: 0.7rem;
  font-weight: 550;
  color: #6e6e73;
  background: #f0f2f6;
  padding: 2px 8px;
  border-radius: 999px;
}

.dock-desc {
  font-size: 0.79rem;
  line-height: 1.5;
  color: #6e6e73;
}

/* =========================================================
   3. Bento Capabilities Section
   ========================================================= */
.bento-section,
.guide-section {
  padding-block: clamp(44px, 6vw, 76px);
}

.section-intro {
  text-align: center;
  max-width: 640px;
  margin: 0 auto clamp(32px, 4vw, 48px);
}

.section-pill {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 600;
  color: #0071e3;
  background: rgba(0, 113, 227, 0.08);
  padding: 5px 14px;
  border-radius: 999px;
  margin-bottom: 14px;
}

.section-intro h2 {
  margin: 0 0 12px;
  font-size: clamp(1.65rem, 3vw, 2.4rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.section-intro p {
  margin: 0;
  font-size: 0.98rem;
  color: #6e6e73;
  line-height: 1.68;
}

.bento-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  align-items: stretch;
}

.bento-card {
  background: #ffffff;
  border-radius: 26px;
  corner-shape: squircle;
  border: 1px solid rgba(15, 23, 42, 0.068);
  box-shadow: var(--shadow-card);
  padding: 16px;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 0.34s var(--ease-standard), box-shadow 0.34s var(--ease-standard), border-color 0.25s ease;
}

.bento-card:hover {
  transform: translateY(-4px);
  border-color: rgba(0, 113, 227, 0.18);
  box-shadow: var(--shadow-card-hover);
}

.bento-stage {
  background: #f5f5f7;
  border-radius: 18px;
  padding: 16px;
  height: 278px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border: 1px solid rgba(15, 23, 42, 0.045);
}

.stage-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.stage-title {
  font-size: 0.78rem;
  font-weight: 600;
  color: #424245;
}

.stage-status {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.stage-status.is-safe {
  color: #0d9488;
  background: rgba(13, 148, 136, 0.1);
}

.stage-status.is-model {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.1);
}

.stage-status.is-evidence {
  color: #5e5ce6;
  background: rgba(94, 92, 230, 0.1);
}

/* Bento 1 Interactive Metal Preview */
.metal-switcher {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 4px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.045);
}

.metal-pill {
  appearance: none;
  border: 0;
  background: transparent;
  border-radius: 10px;
  padding: 6px 8px;
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  color: #6e6e73;
  font: inherit;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.metal-pill span {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
}

.metal-pill small {
  font-size: 0.72rem;
}

.metal-pill.is-selected {
  background: #ffffff;
  color: #1d1d1f;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.biomarker-spotlight {
  background: #ffffff;
  border-radius: 14px;
  padding: 14px 16px;
  border: 1px solid rgba(15, 23, 42, 0.055);
  box-shadow: 0 2px 10px -4px rgba(15, 23, 42, 0.06);
}

.spotlight-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.spotlight-name {
  display: block;
  font-size: 0.9rem;
  font-weight: 650;
  color: #1d1d1f;
}

.spotlight-sample {
  font-size: 0.72rem;
  color: #86868b;
}

.spotlight-reading {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.reading-num {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 700;
  color: #1d1d1f;
  letter-spacing: -0.02em;
}

.reading-unit {
  font-size: 0.74rem;
  color: #6e6e73;
  margin-left: 3px;
}

.gauge-rail {
  position: relative;
  height: 8px;
  border-radius: 999px;
  background: #eef0f4;
  overflow: visible;
  margin-bottom: 10px;
}

.gauge-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.45s var(--ease-out-expo), background 0.3s ease;
}

.gauge-fill.is-elevated {
  background: linear-gradient(90deg, #f59e0b 0%, #ef4444 100%);
}

.gauge-fill.is-normal {
  background: linear-gradient(90deg, #14b8a6 0%, #0d9488 100%);
}

.gauge-fill.is-moderate {
  background: linear-gradient(90deg, #3b82f6 0%, #6366f1 100%);
}

.gauge-ref {
  position: absolute;
  top: -3px;
  bottom: -3px;
  width: 2px;
  border-radius: 999px;
  background: #1d1d1f;
  opacity: 0.55;
}

.spotlight-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.72rem;
  color: #6e6e73;
}

.ratio-chip {
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}

.ratio-chip.is-elevated {
  color: #d92d20;
  background: #fef3f2;
}

.ratio-chip.is-normal {
  color: #0d9488;
  background: #eefbf7;
}

.ratio-chip.is-moderate {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.09);
}

/* Bento 2 Response Curve */
.curve-card {
  background: #ffffff;
  border-radius: 14px;
  padding: 12px 14px 8px;
  border: 1px solid rgba(15, 23, 42, 0.055);
  box-shadow: 0 2px 10px -4px rgba(15, 23, 42, 0.06);
}

.curve-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.curve-head strong {
  display: block;
  font-size: 0.82rem;
  color: #1d1d1f;
}

.curve-head small {
  display: block;
  font-size: 0.7rem;
  color: #86868b;
}

.delta-pill {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 650;
  color: #0071e3;
  background: rgba(0, 113, 227, 0.08);
  padding: 3px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

.response-svg {
  display: block;
  width: 100%;
  height: auto;
}

.svg-grid {
  stroke: rgba(15, 23, 42, 0.065);
  stroke-dasharray: 3 3;
}

.svg-axis {
  stroke: rgba(15, 23, 42, 0.14);
}

.svg-guide {
  stroke: rgba(0, 113, 227, 0.36);
  stroke-dasharray: 3 3;
}

.svg-pulse {
  fill: rgba(0, 113, 227, 0.18);
}

@media (prefers-reduced-motion: no-preference) {
  .svg-pulse {
    transform-origin: 206px 60px;
    animation: dotPulse 2.8s ease-in-out infinite;
  }
}

@keyframes dotPulse {
  0%, 100% { transform: scale(0.88); opacity: 0.55; }
  50% { transform: scale(1.28); opacity: 0.18; }
}

.svg-dot {
  fill: #0071e3;
  stroke: #ffffff;
  stroke-width: 2;
}

.svg-tick {
  font-size: 9px;
  fill: #86868b;
  font-family: var(--font-mono);
}

.svg-tick.is-active {
  fill: #0071e3;
  font-weight: 650;
}

/* Bento 3 Animated Causal DAG */
.dag-stage {
  position: relative;
  background: #ffffff;
  border-radius: 14px;
  padding: 12px 10px;
  border: 1px solid rgba(15, 23, 42, 0.055);
  box-shadow: 0 2px 10px -4px rgba(15, 23, 42, 0.06);
}

.dag-wires {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.wire-base {
  fill: none;
  stroke: rgba(15, 23, 42, 0.12);
  stroke-width: 1.4;
}

.wire-flow {
  fill: none;
  stroke: #0071e3;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 12 72;
  opacity: 0.72;
}

@media (prefers-reduced-motion: no-preference) {
  .wire-flow {
    animation: flowDash 3.2s linear infinite;
  }
  .wire-delay {
    animation-delay: -1.6s;
  }
}

@keyframes flowDash {
  from { stroke-dashoffset: 84; }
  to { stroke-dashoffset: 0; }
}

.dag-cols {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.dag-col {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.dag-label {
  font-size: 0.66rem;
  font-weight: 600;
  color: #86868b;
  text-align: center;
}

.dag-node {
  border-radius: 10px;
  padding: 7px 8px;
  background: #f8f9fc;
  border: 1px solid rgba(15, 23, 42, 0.07);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.dag-node strong {
  font-size: 0.74rem;
  font-weight: 650;
  color: #1d1d1f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dag-node small {
  font-size: 0.64rem;
  color: #6e6e73;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dag-node.is-source {
  background: rgba(0, 113, 227, 0.06);
  border-color: rgba(0, 113, 227, 0.16);
}

.dag-node.is-mech {
  background: rgba(94, 92, 230, 0.06);
  border-color: rgba(94, 92, 230, 0.16);
}

.dag-node.is-target {
  background: rgba(13, 148, 136, 0.07);
  border-color: rgba(13, 148, 136, 0.18);
}

.stage-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.73rem;
  color: #6e6e73;
}

.stage-foot strong {
  color: #1d1d1f;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.bento-copy {
  padding: 18px 8px 6px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.copy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.copy-head h3 {
  margin: 0;
  font-size: 1.16rem;
  font-weight: 650;
  color: #1d1d1f;
}

.enter-cue {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #0071e3;
  white-space: nowrap;
  transition: transform 0.2s var(--ease-standard);
}

.bento-card:hover .enter-cue {
  transform: translateX(3px);
}

.bento-copy p {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.66;
  color: #6e6e73;
}

/* =========================================================
   4. Guide Section & Boundary Statement
   ========================================================= */
.guide-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.guide-card {
  background: #ffffff;
  border-radius: 22px;
  corner-shape: squircle;
  border: 1px solid rgba(15, 23, 42, 0.068);
  box-shadow: var(--shadow-card);
  padding: 22px;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 0.28s var(--ease-standard), box-shadow 0.28s ease, border-color 0.22s ease;
}

.guide-card:hover {
  transform: translateY(-3px);
  border-color: rgba(0, 113, 227, 0.18);
  box-shadow: var(--shadow-card-hover);
}

.guide-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.guide-art-wrap {
  width: 68px;
  height: 52px;
  border-radius: 14px;
  background: #f5f5f7;
  display: grid;
  place-items: center;
  padding: 6px;
}

.guide-art {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.guide-num {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 650;
  color: #86868b;
  background: #f5f5f7;
  padding: 4px 10px;
  border-radius: 999px;
}

.guide-card h3 {
  margin: 0 0 8px;
  font-size: 1.04rem;
  font-weight: 650;
}

.guide-card p {
  margin: 0 0 18px;
  font-size: 0.85rem;
  line-height: 1.65;
  color: #6e6e73;
  flex: 1;
}

.guide-cta {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  color: #0071e3;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.guide-card:hover .guide-cta {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.boundary-card {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(15, 23, 42, 0.07);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.boundary-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 650;
  color: #1d1d1f;
}

.boundary-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #0071e3;
}

.boundary-card p {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.72;
  color: #6e6e73;
}

/* =========================================================
   5. Apple Minimal Footer
   ========================================================= */
.apple-footer {
  border-top: 1px solid rgba(15, 23, 42, 0.07);
  background: rgba(255, 255, 255, 0.64);
  margin-top: 24px;
}

.footer-inner {
  max-width: 1280px;
  margin-inline: auto;
  padding: 26px clamp(18px, 3vw, 36px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.footer-title {
  font-size: 0.86rem;
  font-weight: 650;
  color: #1d1d1f;
}

.footer-copy {
  font-size: 0.76rem;
  color: #86868b;
}

.footer-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
}

.footer-nav a {
  text-decoration: none;
  font-size: 0.82rem;
  font-weight: 500;
  color: #6e6e73;
  transition: color 0.18s ease;
}

.footer-nav a:hover {
  color: #0071e3;
}

/* Responsive */
@media (max-width: 1120px) {
  .workflow-dock {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .bento-grid {
    grid-template-columns: 1fr;
  }
  .guide-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .header-nav,
  .brand-tag,
  .nav-link-btn {
    display: none;
  }
  .workflow-dock,
  .guide-grid {
    grid-template-columns: 1fr;
  }
}
</style>
