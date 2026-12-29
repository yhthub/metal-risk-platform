<template>
  <div class="keynote-home">
    <!-- 1. Apple Dynamic Glass Navigation (自动随滚动由深空黑玻璃过渡为陶瓷白玻璃) -->
    <header :class="['apple-nav', { 'is-light-mode': isScrolledPastHero }]">
      <div class="nav-inner">
        <NuxtLink to="/" class="brand-link" :title="PRODUCT_NAME">
          <span class="brand-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2.5L3 7l9 4.5L21 7l-9-4.5z" />
              <path d="M3 16.5L12 21l9-4.5" />
              <path d="M3 11.75L12 16.25l9-4.5" />
            </svg>
          </span>
          <span class="brand-text">{{ PRODUCT_SHORT_NAME }}</span>
        </NuxtLink>

        <nav class="nav-links" aria-label="主要功能">
          <div class="nav-dropdown-wrap">
            <NuxtLink to="/datainput" class="nav-top-link">数据接入</NuxtLink>
            <div class="glass-dropdown">
              <NuxtLink to="/datainput">单人录入与群体导入</NuxtLink>
              <NuxtLink to="/data-cleaning">数据清洗与格式转换</NuxtLink>
            </div>
          </div>
          <div class="nav-dropdown-wrap">
            <NuxtLink to="/risk?mode=individual" class="nav-top-link">风险分析</NuxtLink>
            <div class="glass-dropdown">
              <NuxtLink to="/risk?mode=individual">单人风险分析</NuxtLink>
              <NuxtLink to="/risk?mode=batch">群体风险分析</NuxtLink>
            </div>
          </div>
          <div class="nav-dropdown-wrap">
            <NuxtLink to="/plan" class="nav-top-link">方案推荐</NuxtLink>
          </div>
          <div class="nav-dropdown-wrap">
            <NuxtLink to="/agent" class="nav-top-link">知识服务</NuxtLink>
            <div class="glass-dropdown">
              <NuxtLink to="/agent">医学知识问答</NuxtLink>
              <NuxtLink to="/causal">因果知识推理</NuxtLink>
            </div>
          </div>
        </nav>

        <div class="nav-actions">
          <a class="nav-ghost" href="#experience-guide" @click.prevent="scrollToSection('experience-guide')">体验指南</a>
          <button type="button" class="nav-primary" @click="goToWorkspace">
            <span>进入工作台</span>
            <el-icon aria-hidden="true"><ArrowRight /></el-icon>
          </button>
        </div>
      </div>
    </header>

    <!-- 2. ACT I — Gemini × Celestial Stardust Cinematic Hero -->
    <section ref="heroSectionRef" class="celestial-hero-stage" aria-label="系统主视觉舞台">
      <CelestialExposureHero
        :mode="particleMode"
        :paused="particlePaused"
        @reduced-motion-change="osReducedMotion = $event"
      />

      <div class="hero-content">
        <div class="gemini-hero-badge js-hero-item">
          <svg class="gemini-spark-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 1.2C10.6 6 14 9.4 18.8 10C14 10.6 10.6 14 10 18.8C9.4 14 6 10.6 1.2 10C6 9.4 9.4 6 10 1.2Z" fill="url(#heroSparkGrad)" />
            <defs>
              <linearGradient id="heroSparkGrad" x1="1.2" y1="1.2" x2="18.8" y2="18.8" gradientUnits="userSpaceOnUse">
                <stop stop-color="#FFE3A3" />
                <stop offset="0.52" stop-color="#8FD3FF" />
                <stop offset="1" stop-color="#A78BFA" />
              </linearGradient>
            </defs>
          </svg>
          <span>NHANES 2017–2018 建模底座</span>
          <span class="badge-dot-sep" aria-hidden="true">·</span>
          <span>暴露 — 生物标志物 — 结局 — 干预全链条闭环</span>
        </div>

        <h1 class="hero-title js-hero-item" :aria-label="PRODUCT_NAME">
          <span class="hero-line-white">面向职业金属复合暴露的</span>
          <span class="hero-line-spectrum">智能干预推荐与决策支持系统</span>
        </h1>

        <p class="hero-subtitle js-hero-item">
          连接暴露档案核验、表格智能清洗、12 项生理结局条件估计、职业暴露因果星图与循证医学问答，以透明口径与可溯证据守护职业健康防线。
        </p>

        <!-- Gemini 风格液态玻璃交互命令框 -->
        <form class="gemini-command-bar js-hero-item" @submit.prevent="submitHeroPrompt">
          <span class="command-spark" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none">
              <path d="M10 2C10.5 6.1 13.9 9.5 18 10C13.9 10.5 10.5 13.9 10 18C9.5 13.9 6.1 10.5 2 10C6.1 9.5 9.5 6.1 10 2Z" fill="currentColor" />
            </svg>
          </span>
          <input
            v-model="heroPrompt"
            type="text"
            class="command-input"
            aria-label="向医学知识助手提问"
            placeholder="试试向医学助手提问，例如：铅暴露与高血压、镉暴露与肾损伤…"
          />
          <button type="submit" class="command-submit">
            <span>立即探索</span>
            <el-icon aria-hidden="true"><ArrowRight /></el-icon>
          </button>
        </form>

        <!-- 快速直达胶囊 -->
        <div class="hero-quick-actions js-hero-item">
          <button type="button" class="hero-cta-solid" @click="goToWorkspace">
            <span>进入评估工作台</span>
            <el-icon aria-hidden="true"><ArrowRight /></el-icon>
          </button>
          <NuxtLink to="/risk?mode=batch" class="hero-cta-glass">20 人 NHANES 群体评估</NuxtLink>
          <NuxtLink to="/causal" class="hero-cta-glass">浏览 Pb × Cd 因果星图</NuxtLink>
        </div>
      </div>

      <!-- 左下提示 + 右下双轨星尘模式与无障碍暂停控制 -->
      <p class="stage-hint" aria-hidden="true">移动指针感受星尘引力扰动 · 点击深空释放星尘脉冲</p>

      <div class="stage-controls" role="toolbar" aria-label="星尘粒子动效控制">
        <div class="mode-pills" role="group" aria-label="粒子流动模式">
          <button
            type="button"
            class="ctrl-btn"
            :class="{ 'is-active': particleMode === 'iconic' }"
            :aria-pressed="particleMode === 'iconic'"
            @click="particleMode = 'iconic'"
          >
            双轨流光
          </button>
          <button
            type="button"
            class="ctrl-btn"
            :class="{ 'is-active': particleMode === 'orbit' }"
            :aria-pressed="particleMode === 'orbit'"
            @click="particleMode = 'orbit'"
          >
            双星公转
          </button>
        </div>
        <button
          type="button"
          class="ctrl-btn ctrl-pause"
          :class="{ 'is-paused': effectivelyPaused }"
          @click="toggleParticleMotion"
        >
          <span class="pause-dot" aria-hidden="true" />
          <span>{{ effectivelyPaused ? '播放动效' : '暂停动效' }}</span>
        </button>
      </div>
    </section>

    <!-- 3. ACT II — Apple Porcelain Keynote Bento Showcase -->
    <main class="porcelain-stage">
      <!-- 四阶闭环概览条 -->
      <div class="loop-ribbon-wrap apple-scroll-reveal">
        <div class="loop-ribbon" role="navigation" aria-label="四阶核心工作流">
          <NuxtLink to="/datainput" class="loop-node">
            <span class="loop-num">01</span>
            <span><strong>数据接入</strong><small>单人口径核验 · 表格清洗</small></span>
          </NuxtLink>
          <span class="loop-connector" aria-hidden="true" />
          <NuxtLink to="/datainput" class="loop-node">
            <span class="loop-num">02</span>
            <span><strong>多维分析</strong><small>相关性 · 分位数 · PCA</small></span>
          </NuxtLink>
          <span class="loop-connector" aria-hidden="true" />
          <NuxtLink to="/risk?mode=individual" class="loop-node">
            <span class="loop-num">03</span>
            <span><strong>风险推演</strong><small>12 项条件估计 · SHAP 归因</small></span>
          </NuxtLink>
          <span class="loop-connector" aria-hidden="true" />
          <NuxtLink to="/plan" class="loop-node">
            <span class="loop-num">04</span>
            <span><strong>方案推荐</strong><small>因果溯源 · 分级防护随访</small></span>
          </NuxtLink>
        </div>
      </div>

      <!-- Apple Pro 非对称 Bento 卡片矩阵（带实时指针高光追踪 + 首页可交互组件） -->
      <section id="capabilities" class="bento-section" aria-label="功能概览">
        <div class="section-header apple-scroll-reveal">
          <span class="section-kicker">核心工作台能力</span>
          <h2>严谨口径、实时推演与可追溯循证</h2>
          <p>每一张交互卡片均映射系统真实模块，让复杂的复合暴露评估变得直观、清晰、可验证。</p>
        </div>

        <div class="pro-bento-grid">
          <!-- Bento 1 (Span 7 · Apple Ceramic): 可交互实时暴露口径核验器 -->
          <article
            class="pro-card span-7 is-light apple-scroll-reveal"
            @pointermove="trackSpotlight"
          >
            <div class="card-top-bar">
              <div>
                <span class="card-eyebrow">单人档案与多维分析</span>
                <h3>样本与单位严格对齐的暴露画像</h3>
              </div>
              <NuxtLink to="/datainput" class="card-arrow-link">
                数据接入 <el-icon aria-hidden="true"><ArrowRight /></el-icon>
              </NuxtLink>
            </div>

            <div class="metal-lab-box">
              <div class="metal-tabs" role="group" aria-label="预览不同重金属参考口径">
                <button
                  v-for="metal in previewMetals"
                  :key="metal.symbol"
                  type="button"
                  class="metal-tab"
                  :class="{ 'is-selected': selectedMetal === metal.symbol }"
                  :aria-pressed="selectedMetal === metal.symbol"
                  @click="selectedMetal = metal.symbol"
                >
                  <strong>{{ metal.symbol }}</strong>
                  <span>{{ metal.short }}</span>
                </button>
              </div>

              <div class="metal-readout-panel">
                <div class="metal-readout-head">
                  <div>
                    <span class="metal-title">{{ currentMetal.name }}</span>
                    <span class="metal-matrix">{{ currentMetal.matrix }}</span>
                  </div>
                  <div class="metal-value-wrap">
                    <span class="metal-num">{{ currentMetal.value }}</span>
                    <span class="metal-unit">{{ currentMetal.unit }}</span>
                  </div>
                </div>

                <div class="apple-meter">
                  <div
                    class="apple-meter-fill"
                    :class="currentMetal.tone"
                    :style="{ width: currentMetal.pct + '%' }"
                  />
                  <span class="apple-meter-threshold" style="left: 64%" title="参考界值线" />
                </div>

                <div class="metal-readout-foot">
                  <span>{{ currentMetal.reference }}</span>
                  <span class="status-pill" :class="currentMetal.tone">{{ currentMetal.badge }}</span>
                </div>
              </div>
            </div>

            <p class="card-summary">
              支持单人 10 项金属口径核验与群体 CSV / Excel 智能清洗映射，缺失值严格保留为空，自动联动相关性热图、四分位数、箱线图与 PCA 降维视图。
            </p>
          </article>

          <!-- Bento 2 (Span 5 · Apple Pro Dark Card): 可拖动全血铅实时剂量响应模拟 -->
          <article
            class="pro-card span-5 is-dark apple-scroll-reveal"
            @pointermove="trackSpotlight"
          >
            <div class="card-top-bar">
              <div>
                <span class="card-eyebrow is-dark-eyebrow">实时交互演示 · 条件估计</span>
                <h3>全血铅剂量 — 收缩压响应曲面</h3>
              </div>
              <NuxtLink to="/risk?mode=individual" class="card-arrow-link is-dark-link">
                风险大屏 <el-icon aria-hidden="true"><ArrowRight /></el-icon>
              </NuxtLink>
            </div>

            <div class="dose-lab">
              <div class="dose-metrics">
                <div class="dose-metric">
                  <span>当前模拟血铅</span>
                  <strong>{{ simPb }} <small>μg/L</small></strong>
                </div>
                <div class="dose-metric is-highlight">
                  <span>条件估计收缩压</span>
                  <strong>{{ simSbp.toFixed(1) }} <small>mmHg</small></strong>
                </div>
                <div class="dose-metric">
                  <span>相对基线增量</span>
                  <strong class="delta-accent">+{{ simDelta.toFixed(1) }}</strong>
                </div>
              </div>

              <svg class="dark-curve-svg" viewBox="0 0 320 132" aria-hidden="true">
                <defs>
                  <linearGradient id="darkCurveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#60A5FA" stop-opacity="0.34" />
                    <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0" />
                  </linearGradient>
                  <linearGradient id="darkCurveStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#38BDF8" />
                    <stop offset="52%" stop-color="#818CF8" />
                    <stop offset="100%" stop-color="#FBBF24" />
                  </linearGradient>
                </defs>
                <line x1="20" y1="24" x2="300" y2="24" class="d-grid" />
                <line x1="20" y1="62" x2="300" y2="62" class="d-grid" />
                <line x1="20" y1="100" x2="300" y2="100" class="d-axis" />

                <path :d="doseAreaPath" fill="url(#darkCurveFill)" />
                <path :d="doseLinePath" fill="none" stroke="url(#darkCurveStroke)" stroke-width="2.8" stroke-linecap="round" />

                <line :x1="simPoint.x" y1="14" :x2="simPoint.x" y2="100" class="d-guide" />
                <circle :cx="simPoint.x" :cy="simPoint.y" r="10" class="d-halo" />
                <circle :cx="simPoint.x" :cy="simPoint.y" r="4.5" class="d-dot" />

                <text x="20" y="122" class="d-tick">10 μg/L</text>
                <text x="160" y="122" text-anchor="middle" class="d-tick">45 μg/L</text>
                <text x="300" y="122" text-anchor="end" class="d-tick">80 μg/L</text>
              </svg>

              <label class="dose-slider-row">
                <span>拖动调节全血铅浓度</span>
                <input
                  v-model.number="simPb"
                  type="range"
                  min="10"
                  max="80"
                  step="1"
                  aria-label="调节模拟全血铅浓度"
                />
              </label>
            </div>
          </article>

          <!-- Bento 3 (Span 5 · Light Ceramic): 职业暴露四层因果星图 -->
          <article
            class="pro-card span-5 is-light apple-scroll-reveal"
            @pointermove="trackSpotlight"
          >
            <div class="card-top-bar">
              <div>
                <span class="card-eyebrow">四层循证知识图谱</span>
                <h3>从暴露源直达岗位防护靶点</h3>
              </div>
              <NuxtLink to="/causal" class="card-arrow-link">
                因果星图 <el-icon aria-hidden="true"><ArrowRight /></el-icon>
              </NuxtLink>
            </div>

            <div class="mini-atlas">
              <svg class="mini-atlas-wires" viewBox="0 0 320 176" preserveAspectRatio="none" aria-hidden="true">
                <path d="M 160 88 C 122 88, 114 42, 74 42" class="m-wire" />
                <path d="M 160 88 C 122 88, 114 134, 74 134" class="m-wire" />
                <path d="M 160 88 C 198 88, 206 42, 246 42" class="m-wire" />
                <path d="M 160 88 C 198 88, 206 134, 246 134" class="m-wire" />

                <path d="M 160 88 C 122 88, 114 42, 74 42" class="m-pulse" />
                <path d="M 160 88 C 198 88, 206 42, 246 42" class="m-pulse m-delay-1" />
                <path d="M 160 88 C 122 88, 114 134, 74 134" class="m-pulse m-delay-2" />
                <path d="M 160 88 C 198 88, 206 134, 246 134" class="m-pulse m-delay-1" />
              </svg>

              <div class="atlas-col-left">
                <div class="atlas-chip is-mech"><strong>ROS 应激</strong><small>血管内皮损伤</small></div>
                <div class="atlas-chip is-mech"><strong>肾小管蓄积</strong><small>金属硫蛋白饱和</small></div>
              </div>

              <div class="atlas-medallion" aria-hidden="true">
                <span class="medallion-num">82</span>
                <strong>Pb</strong>
                <span class="medallion-zh">全血铅</span>
              </div>

              <div class="atlas-col-right">
                <div class="atlas-chip is-health"><strong>收缩压升高</strong><small>SBP / DBP</small></div>
                <div class="atlas-chip is-ctrl"><strong>排风与复查</strong><small>工程 + 随访</small></div>
              </div>
            </div>

            <p class="card-summary">
              收录 11 类重金属与环境因子的研究对照与岗位核查要点，每条边均可一键溯源 PubMed 摘要与职业卫生标准原文。
            </p>
          </article>

          <!-- Bento 4 (Span 7 · Gemini Spectral Glass): 循证医学问答与分级干预 -->
          <article
            class="pro-card span-7 is-gemini-soft apple-scroll-reveal"
            @pointermove="trackSpotlight"
          >
            <div class="card-top-bar">
              <div>
                <span class="card-eyebrow">知识问答与分级干预闭环</span>
                <h3>带文献引用的循证解答与行动清单</h3>
              </div>
              <div class="dual-links">
                <NuxtLink to="/agent" class="card-arrow-link">医学问答 <el-icon aria-hidden="true"><ArrowRight /></el-icon></NuxtLink>
                <NuxtLink to="/plan" class="card-arrow-link">方案推荐 <el-icon aria-hidden="true"><ArrowRight /></el-icon></NuxtLink>
              </div>
            </div>

            <div class="gemini-preview-box">
              <div class="g-user-pill">铅镉联合暴露对血压和肾功能有哪些协同影响？</div>
              <div class="g-assistant-card">
                <div class="g-assistant-head">
                  <span class="g-spark-badge" aria-hidden="true">✦</span>
                  <strong>医学知识助手 · 混合检索循证回答</strong>
                </div>
                <p>
                  多项成人职业队列与 NHANES 横断面研究表明，血铅升高与收缩压上升存在稳定正相关 <span class="g-cite">E1</span>，而血镉在近端肾小管蓄积后可显著增加尿白蛋白肌酐比（UACR）异常风险 <span class="g-cite">E2</span>。建议优先核查熔炼与电镀工位局部排风并启动周期生物监测。
                </p>
                <div class="tier-pills">
                  <span class="tier-pill is-t1">一级预防 · 工程排风整改</span>
                  <span class="tier-pill is-t2">二级预防 · 血铅/尿镉随访</span>
                  <span class="tier-pill is-t3">岗位交接 · 报告一键打印</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- 4. 快速开始体验卡片（完整保留原始插画与路由入口） -->
      <section id="experience-guide" class="guide-section apple-scroll-reveal" data-workflow-art aria-labelledby="experience-guide-title">
        <div class="section-header">
          <span class="section-kicker">快速开始</span>
          <h2 id="experience-guide-title">选择适合你的体验方式</h2>
          <p>内置合成参考档案与 NHANES 公开体检数据，无需准备本地文件即可立即体验。</p>
        </div>

        <div class="guide-cards-grid">
          <NuxtLink to="/datainput" class="exp-card">
            <div class="exp-art-frame">
              <img class="exp-art" :src="exposureIllustration" alt="" width="300" height="200" loading="lazy" decoding="async" />
            </div>
            <span class="exp-step">01 · 体验数据分析</span>
            <h3>载入单人或群体公开案例</h3>
            <p>一键填入合成示例或 20 人 NHANES 公开数据，体验指标口径核验、多维统计图表与风险条件估计。</p>
            <span class="exp-cta">进入数据接入 <el-icon aria-hidden="true"><ArrowRight /></el-icon></span>
          </NuxtLink>

          <NuxtLink to="/data-cleaning" class="exp-card">
            <div class="exp-art-frame">
              <img class="exp-art" :src="cleaningIllustration" alt="" width="300" height="200" loading="lazy" decoding="async" />
            </div>
            <span class="exp-step">02 · 整理一份表格</span>
            <h3>智能映射与规范格式转换</h3>
            <p>用 12 行合成示例体验字段映射、去除空白与重复行、前后对比预览，并导出标准 CSV 文件。</p>
            <span class="exp-cta">体验数据清洗 <el-icon aria-hidden="true"><ArrowRight /></el-icon></span>
          </NuxtLink>

          <NuxtLink to="/agent" class="exp-card">
            <div class="exp-art-frame">
              <img class="exp-art" :src="evidenceIllustration" alt="" width="300" height="200" loading="lazy" decoding="async" />
            </div>
            <span class="exp-step">03 · 查询医学知识</span>
            <h3>发起带原文溯源的循证追问</h3>
            <p>围绕重金属暴露机制、健康结局与职业防护标准直接提问，并逐条核查回答引用的权威资料。</p>
            <span class="exp-cta">开始知识问答 <el-icon aria-hidden="true"><ArrowRight /></el-icon></span>
          </NuxtLink>
        </div>

        <p id="experience-note" class="boundary-notice" role="note">
          <strong>公开体验与方法学说明：</strong>
          公开体验请使用公开或合成示例数据。所有模型输出均为横断面健康指标条件估计与队列内相对排序，分析与干预方案仅供职业卫生科研与风险筛查参考，不替代临床诊断或专业诊疗。
        </p>
      </section>
    </main>

    <!-- 5. Apple 极简页脚 -->
    <footer class="apple-footer">
      <div class="footer-inner">
        <div class="footer-brand-col">
          <div class="footer-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M12 2.5L3 7l9 4.5L21 7l-9-4.5zM3 16.5L12 21l9-4.5M3 11.75L12 16.25l9-4.5" />
            </svg>
            <span>{{ PRODUCT_SHORT_NAME }}</span>
          </div>
          <p>负责任地构建健康数据网络，为职业环境筑起科学防线。</p>
        </div>

        <div class="footer-columns">
          <div class="f-col">
            <h4>数据准备</h4>
            <NuxtLink to="/datainput">数据接入</NuxtLink>
            <NuxtLink to="/data-cleaning">数据清洗与格式转换</NuxtLink>
          </div>
          <div class="f-col">
            <h4>分析与方案</h4>
            <NuxtLink to="/risk?mode=individual">单人风险分析</NuxtLink>
            <NuxtLink to="/risk?mode=batch">群体风险分析</NuxtLink>
            <NuxtLink to="/plan">方案推荐</NuxtLink>
          </div>
          <div class="f-col">
            <h4>知识服务</h4>
            <NuxtLink to="/causal">因果知识推理</NuxtLink>
            <NuxtLink to="/agent">医学知识问答</NuxtLink>
          </div>
          <div class="f-col">
            <h4>使用帮助</h4>
            <a href="#capabilities" @click.prevent="scrollToSection('capabilities')">功能概览</a>
            <a href="#experience-guide" @click.prevent="scrollToSection('experience-guide')">体验指南</a>
            <a href="#experience-note" @click.prevent="scrollToSection('experience-note')">使用说明</a>
          </div>
        </div>
      </div>

      <div class="footer-legal">
        <span>© 2026 Occupational Health AI System. All rights reserved.</span>
        <span>{{ PRODUCT_NAME }}</span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ArrowRight } from '@element-plus/icons-vue'
import { PRODUCT_NAME, PRODUCT_SHORT_NAME } from '~/utils/product'
import exposureIllustration from '~/assets/illustrations/workflow/exposure-analysis.svg?no-inline'
import cleaningIllustration from '~/assets/illustrations/workflow/table-cleaning.svg?no-inline'
import evidenceIllustration from '~/assets/illustrations/workflow/medical-evidence.svg?no-inline'

useHead({ title: PRODUCT_NAME })

const heroSectionRef = ref<HTMLElement | null>(null)
const isScrolledPastHero = ref(false)
const particleMode = ref<'iconic' | 'orbit'>('iconic')
const particlePaused = ref(false)
const osReducedMotion = ref(false)
const heroPrompt = ref('')

const effectivelyPaused = computed(() => particlePaused.value || osReducedMotion.value)

const toggleParticleMotion = () => {
  particlePaused.value = !particlePaused.value
}

const goToWorkspace = () => navigateTo('/datainput')

const submitHeroPrompt = () => {
  const q = heroPrompt.value.trim()
  if (q) {
    navigateTo({ path: '/agent', query: { q } })
  } else {
    navigateTo('/agent')
  }
}

const scrollToSection = (id: string) => {
  if (typeof document === 'undefined') return
  const el = document.getElementById(id)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

// Bento 1 Interactive Metal Reference Preview
const previewMetals = [
  {
    symbol: 'Pb',
    short: '血铅',
    name: '全血铅 · Pb',
    matrix: '全血样本 · Whole Blood',
    value: '42.0',
    unit: 'μg/L',
    pct: 78,
    tone: 'is-elevated',
    reference: 'CDC / CSTE 成人参考界值：35.0 μg/L',
    badge: '120% 参考值',
  },
  {
    symbol: 'Cd',
    short: '血镉',
    name: '全血镉 · Cd',
    matrix: '全血样本 · Whole Blood',
    value: '3.20',
    unit: 'μg/L',
    pct: 42,
    tone: 'is-safe',
    reference: 'OSHA 职业血镉参考界值：5.0 μg/L',
    badge: '64% 参考值',
  },
  {
    symbol: 'Hg',
    short: '血汞',
    name: '全血汞 · Hg',
    matrix: '全血样本 · Whole Blood',
    value: '6.80',
    unit: 'μg/L',
    pct: 52,
    tone: 'is-moderate',
    reference: '常见成人生物监测参考：< 10.0 μg/L',
    badge: '68% 参考值',
  },
  {
    symbol: 'As',
    short: '尿砷',
    name: '尿形态砷 · As',
    matrix: '随机尿 · Speciated',
    value: '28.0',
    unit: 'μg/L',
    pct: 58,
    tone: 'is-moderate',
    reference: 'Mayo 毒性形态砷参考：< 35.0 μg/L',
    badge: '80% 参考值',
  },
] as const

const selectedMetal = ref<'Pb' | 'Cd' | 'Hg' | 'As'>('Pb')
const currentMetal = computed(
  () => previewMetals.find(item => item.symbol === selectedMetal.value) ?? previewMetals[0]
)

// Bento 2 Interactive Dose-Response Simulator
const simPb = ref(42)
const evalSbpForPb = (pb: number) => {
  // Smooth monotonic exploratory curve for illustrative UI simulation
  const t = (pb - 10) / 70
  return 118.4 + 10.6 * Math.pow(t, 0.88) + 1.4 * Math.sin(t * Math.PI * 0.7)
}
const simSbp = computed(() => evalSbpForPb(simPb.value))
const simDelta = computed(() => Math.max(0, simSbp.value - evalSbpForPb(10)))

const doseCurveCoords = computed(() => {
  const pts: Array<{ x: number; y: number }> = []
  for (let i = 0; i <= 28; i++) {
    const pb = 10 + (70 * i) / 28
    const sbp = evalSbpForPb(pb)
    const x = 20 + ((pb - 10) / 70) * 280
    const y = 96 - ((sbp - 117) / 14.5) * 76
    pts.push({ x, y })
  }
  return pts
})

const doseLinePath = computed(() =>
  doseCurveCoords.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
)

const doseAreaPath = computed(() => {
  const pts = doseCurveCoords.value
  const first = pts[0]!
  const last = pts[pts.length - 1]!
  return `${doseLinePath.value} L ${last.x.toFixed(1)} 100 L ${first.x.toFixed(1)} 100 Z`
})

const simPoint = computed(() => {
  const x = 20 + ((simPb.value - 10) / 70) * 280
  const y = 96 - ((simSbp.value - 117) / 14.5) * 76
  return { x, y }
})

// Apple Specular Spotlight pointer tracking on Bento cards
const trackSpotlight = (e: PointerEvent) => {
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`)
  el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`)
}

let gsapCtx: gsap.Context | null = null
const onScroll = () => {
  const heroHeight = heroSectionRef.value?.offsetHeight ?? 760
  isScrolledPastHero.value = window.scrollY > heroHeight - 80
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })

  if (heroSectionRef.value && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsapCtx = gsap.context(() => {
      gsap.from('.js-hero-item', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    }, heroSectionRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  gsapCtx?.revert()
})
</script>

<style scoped>
.keynote-home {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f7;
  color: #1d1d1f;
  font-family: var(--font-sans);
  overflow-x: clip;
}

.keynote-home *,
.keynote-home *::before,
.keynote-home *::after {
  box-sizing: border-box;
}

/* =========================================================
   1. Dynamic Adaptive Apple Liquid Glass Navbar
   ========================================================= */
.apple-nav {
  position: fixed;
  inset-block-start: 0;
  inset-inline: 0;
  z-index: 120;
  background: rgba(6, 10, 18, 0.56);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  transition: background-color 0.32s ease, border-color 0.32s ease, color 0.32s ease;
}

.apple-nav.is-light-mode {
  background: rgba(255, 255, 255, 0.82);
  border-bottom-color: rgba(15, 23, 42, 0.075);
}

.nav-inner {
  max-width: 1320px;
  height: 62px;
  margin-inline: auto;
  padding-inline: clamp(18px, 3vw, 36px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: #ffffff;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1rem;
  letter-spacing: -0.02em;
  transition: color 0.25s ease;
}

.apple-nav.is-light-mode .brand-link {
  color: #1d1d1f;
}

.brand-emblem {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: linear-gradient(135deg, #0071e3 0%, #6366f1 100%);
  color: #ffffff;
  display: grid;
  place-items: center;
  box-shadow: 0 4px 14px -3px rgba(0, 113, 227, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.brand-emblem svg {
  width: 17px;
  height: 17px;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-dropdown-wrap {
  position: relative;
}

.nav-top-link {
  display: inline-flex;
  align-items: center;
  padding: 7px 14px;
  border-radius: 999px;
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
  transition: color 0.18s ease, background-color 0.18s ease;
}

.nav-top-link:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.1);
}

.apple-nav.is-light-mode .nav-top-link {
  color: #424245;
}

.apple-nav.is-light-mode .nav-top-link:hover {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.08);
}

.glass-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%) translateY(6px);
  min-width: 186px;
  padding: 6px;
  border-radius: 16px;
  background: rgba(16, 21, 34, 0.92);
  backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 20px 44px -12px rgba(0, 0, 0, 0.48);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.22s var(--ease-standard), visibility 0.2s;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.apple-nav.is-light-mode .glass-dropdown {
  background: rgba(255, 255, 255, 0.94);
  border-color: rgba(15, 23, 42, 0.08);
  box-shadow: 0 18px 40px -12px rgba(15, 23, 42, 0.16);
}

.nav-dropdown-wrap:hover .glass-dropdown,
.nav-dropdown-wrap:focus-within .glass-dropdown {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateX(-50%) translateY(0);
}

.glass-dropdown a {
  padding: 9px 13px;
  border-radius: 10px;
  text-decoration: none;
  font-size: 0.83rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.86);
  white-space: nowrap;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.glass-dropdown a:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

.apple-nav.is-light-mode .glass-dropdown a {
  color: #424245;
}

.apple-nav.is-light-mode .glass-dropdown a:hover {
  background: rgba(0, 113, 227, 0.08);
  color: #0071e3;
}

.nav-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.nav-ghost {
  text-decoration: none;
  font-size: 0.84rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
  padding: 7px 14px;
  border-radius: 999px;
  transition: color 0.18s ease, background-color 0.18s ease;
}

.nav-ghost:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.1);
}

.apple-nav.is-light-mode .nav-ghost {
  color: #424245;
}

.apple-nav.is-light-mode .nav-ghost:hover {
  color: #0071e3;
  background: rgba(0, 113, 227, 0.08);
}

.nav-primary {
  appearance: none;
  border: 0;
  background: #ffffff;
  color: #0b0f19;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 650;
  padding: 8px 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: transform 0.2s var(--ease-standard), background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.nav-primary:hover {
  background: #e8f1ff;
  color: #0058b3;
}

.apple-nav.is-light-mode .nav-primary {
  background: #1d1d1f;
  color: #ffffff;
}

.apple-nav.is-light-mode .nav-primary:hover {
  background: #0071e3;
}

/* =========================================================
   2. ACT I — Celestial Stardust × Gemini Keynote Hero
   ========================================================= */
.celestial-hero-stage {
  position: relative;
  min-height: clamp(660px, 94vh, 920px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 108px clamp(18px, 4vw, 40px) 92px;
  overflow: hidden;
  color: #ffffff;
}

/* Soft bottom transition gradient bridging cosmic night into Apple Porcelain below */
.celestial-hero-stage::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
  height: 110px;
  background: linear-gradient(to bottom, rgba(3, 5, 10, 0) 0%, rgba(3, 5, 10, 0.88) 72%, #03050a 100%);
  pointer-events: none;
  z-index: 2;
}

.hero-content {
  position: relative;
  z-index: 4;
  max-width: 880px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.gemini-hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px 7px 12px;
  border-radius: 999px;
  background: rgba(15, 22, 38, 0.68);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  font-size: 0.8rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.88);
  margin-bottom: 26px;
}

.gemini-spark-svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.badge-dot-sep {
  color: rgba(255, 255, 255, 0.35);
}

.hero-title {
  margin: 0 0 22px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 5.1vw, 4.35rem);
  font-weight: 700;
  line-height: 1.14;
  letter-spacing: -0.036em;
}

.hero-line-white {
  color: #ffffff;
  text-shadow: 0 4px 36px rgba(0, 0, 0, 0.55);
}

.hero-line-spectrum {
  background: linear-gradient(108deg, #93d5ff 0%, #c4b5fd 38%, #fde68a 72%, #7dd3fc 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-subtitle {
  max-width: 640px;
  margin: 0 0 34px;
  font-size: clamp(0.98rem, 1.35vw, 1.12rem);
  line-height: 1.72;
  color: rgba(226, 232, 240, 0.8);
}

/* Gemini Interactive Floating Command Bar */
.gemini-command-bar {
  width: min(640px, 100%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 7px 7px 18px;
  border-radius: 999px;
  background: rgba(15, 21, 36, 0.72);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow:
    0 20px 50px -16px rgba(0, 0, 0, 0.65),
    0 0 0 1px rgba(126, 200, 255, 0.08) inset;
  margin-bottom: 24px;
  transition: border-color 0.22s ease, box-shadow 0.24s ease, background-color 0.22s ease;
}

.gemini-command-bar:focus-within {
  background: rgba(18, 26, 44, 0.86);
  border-color: rgba(143, 211, 255, 0.55);
  box-shadow:
    0 0 0 4px rgba(126, 200, 255, 0.16),
    0 22px 54px -14px rgba(0, 113, 227, 0.32);
}

.command-spark {
  width: 18px;
  height: 18px;
  color: #93d5ff;
  flex-shrink: 0;
  display: grid;
  place-items: center;
}

.command-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: #ffffff;
  font: inherit;
  font-size: 0.92rem;
}

.command-input::placeholder {
  color: rgba(203, 213, 225, 0.56);
}

.command-submit {
  appearance: none;
  border: 0;
  border-radius: 999px;
  padding: 10px 18px;
  background: linear-gradient(115deg, #2589ff 0%, #6366f1 100%);
  color: #ffffff;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 6px 18px -4px rgba(37, 137, 255, 0.55);
  transition: transform 0.2s var(--ease-standard), filter 0.2s ease;
}

.command-submit:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.hero-quick-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.hero-cta-solid {
  appearance: none;
  border: 0;
  border-radius: 999px;
  padding: 11px 22px;
  background: #ffffff;
  color: #0b0f19;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 650;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  box-shadow: 0 8px 24px -8px rgba(255, 255, 255, 0.35);
  transition: transform 0.22s var(--ease-standard), background-color 0.2s ease;
}

.hero-cta-solid:hover {
  transform: translateY(-1.5px);
  background: #edf5ff;
}

.hero-cta-glass {
  text-decoration: none;
  border-radius: 999px;
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(12px);
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.86rem;
  font-weight: 500;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s var(--ease-standard);
}

.hero-cta-glass:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.32);
  transform: translateY(-1.5px);
}

.stage-hint {
  position: absolute;
  inset-block-end: 26px;
  inset-inline-start: clamp(18px, 3vw, 36px);
  z-index: 6;
  margin: 0;
  font-size: 0.76rem;
  color: rgba(255, 255, 255, 0.44);
  pointer-events: none;
}

.stage-controls {
  position: absolute;
  inset-block-end: 20px;
  inset-inline-end: clamp(18px, 3vw, 36px);
  z-index: 6;
  display: flex;
  align-items: center;
  gap: 8px;
}

.mode-pills {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: rgba(14, 18, 28, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(14px);
}

.ctrl-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(226, 232, 240, 0.76);
  font: inherit;
  font-size: 0.76rem;
  font-weight: 550;
  min-height: 30px;
  padding: 5px 12px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.ctrl-btn:hover {
  color: #ffffff;
}

.ctrl-btn.is-active {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}

.ctrl-pause {
  background: rgba(14, 18, 28, 0.74);
  border-color: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(14px);
  min-height: 36px;
  padding-inline: 14px;
}

.ctrl-pause:hover {
  border-color: rgba(255, 255, 255, 0.3);
}

.pause-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #8fd3ff;
  box-shadow: 0 0 8px #8fd3ff;
}

.ctrl-pause.is-paused .pause-dot {
  background: #64748b;
  box-shadow: none;
}

/* =========================================================
   3. ACT II — Apple Porcelain Stage & Pro Bento Grid
   ========================================================= */
.porcelain-stage {
  position: relative;
  z-index: 3;
  max-width: 1280px;
  width: 100%;
  margin-inline: auto;
  padding: 44px clamp(18px, 3vw, 36px) 84px;
}

/* Four-stage Loop Ribbon */
.loop-ribbon-wrap {
  margin-bottom: clamp(44px, 6vw, 72px);
}

.loop-ribbon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 24px;
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.068);
  box-shadow: var(--shadow-card);
}

.loop-node {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 16px;
  text-decoration: none;
  color: #1d1d1f;
  transition: background-color 0.2s ease, transform 0.2s var(--ease-standard);
}

.loop-node:hover {
  background: #f5f5f7;
  transform: translateY(-1px);
}

.loop-num {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(0, 113, 227, 0.09);
  color: #0071e3;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.loop-node strong {
  display: block;
  font-size: 0.92rem;
  font-weight: 650;
}

.loop-node small {
  display: block;
  font-size: 0.76rem;
  color: #6e6e73;
}

.loop-connector {
  width: 24px;
  height: 1.5px;
  background: rgba(15, 23, 42, 0.12);
  flex-shrink: 0;
}

/* Section Headers */
.section-header {
  text-align: center;
  max-width: 640px;
  margin: 0 auto clamp(32px, 4.5vw, 48px);
}

.section-kicker {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 600;
  color: #0071e3;
  background: rgba(0, 113, 227, 0.085);
  padding: 5px 14px;
  border-radius: 999px;
  margin-bottom: 14px;
}

.section-header h2 {
  margin: 0 0 12px;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3.2vw, 2.55rem);
  font-weight: 700;
  letter-spacing: -0.032em;
  line-height: 1.18;
  color: #1d1d1f;
}

.section-header p {
  margin: 0;
  font-size: 0.98rem;
  color: #6e6e73;
  line-height: 1.68;
}

/* Asymmetric 12-Col Apple Pro Bento Grid */
.bento-section {
  margin-bottom: clamp(56px, 7vw, 96px);
}

.pro-bento-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 20px;
}

.pro-card {
  position: relative;
  overflow: hidden;
  border-radius: 28px;
  corner-shape: squircle;
  padding: clamp(24px, 2.8vw, 32px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
  transition: transform 0.34s var(--ease-standard), box-shadow 0.34s ease, border-color 0.25s ease;
}

/* Apple Specular Hover Spotlight */
.pro-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(380px circle at var(--mx, 50%) var(--my, 50%), rgba(0, 113, 227, 0.09), transparent 65%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
}

.pro-card:hover::before {
  opacity: 1;
}

.pro-card:hover {
  transform: translateY(-3px);
}

.pro-card.span-7 {
  grid-column: span 7;
}

.pro-card.span-5 {
  grid-column: span 5;
}

.pro-card.is-light {
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.068);
  box-shadow: var(--shadow-card);
}

.pro-card.is-light:hover {
  box-shadow: var(--shadow-card-hover);
  border-color: rgba(0, 113, 227, 0.18);
}

.pro-card.is-dark {
  background:
    radial-gradient(340px 260px at 88% 12%, rgba(99, 102, 241, 0.22), transparent 72%),
    radial-gradient(280px 220px at 14% 92%, rgba(56, 189, 248, 0.16), transparent 72%),
    #0a0e17;
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 22px 52px -18px rgba(4, 10, 24, 0.5);
}

.pro-card.is-dark::before {
  background: radial-gradient(380px circle at var(--mx, 50%) var(--my, 50%), rgba(126, 200, 255, 0.14), transparent 65%);
}

.pro-card.is-gemini-soft {
  background:
    radial-gradient(460px 280px at 94% 6%, rgba(66, 133, 244, 0.11), transparent 70%),
    radial-gradient(380px 240px at 8% 92%, rgba(139, 92, 246, 0.09), transparent 70%),
    #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.068);
  box-shadow: var(--shadow-card);
}

.card-top-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.card-eyebrow {
  display: inline-block;
  font-size: 0.76rem;
  font-weight: 600;
  color: #0071e3;
  margin-bottom: 5px;
}

.card-eyebrow.is-dark-eyebrow {
  color: #8fd3ff;
}

.card-top-bar h3 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.18rem, 1.8vw, 1.42rem);
  font-weight: 700;
  letter-spacing: -0.024em;
  line-height: 1.25;
}

.pro-card.is-dark .card-top-bar h3 {
  color: #ffffff;
}

.dual-links {
  display: inline-flex;
  gap: 12px;
  flex-shrink: 0;
}

.card-arrow-link {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  text-decoration: none;
  font-size: 0.82rem;
  font-weight: 600;
  color: #0071e3;
  white-space: nowrap;
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(0, 113, 227, 0.08);
  transition: background-color 0.18s ease, transform 0.18s var(--ease-standard);
}

.card-arrow-link:hover {
  background: rgba(0, 113, 227, 0.14);
  transform: translateX(2px);
}

.card-arrow-link.is-dark-link {
  color: #93d5ff;
  background: rgba(147, 213, 255, 0.12);
}

.card-arrow-link.is-dark-link:hover {
  background: rgba(147, 213, 255, 0.22);
}

.card-summary {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.68;
  color: #6e6e73;
}

/* Bento 1: Interactive Metal Lab */
.metal-lab-box {
  background: #f5f5f7;
  border-radius: 20px;
  padding: 16px;
  border: 1px solid rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.metal-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  padding: 4px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.05);
}

.metal-tab {
  appearance: none;
  border: 0;
  background: transparent;
  border-radius: 10px;
  padding: 8px 6px;
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  color: #6e6e73;
  font: inherit;
  transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
}

.metal-tab strong {
  font-family: var(--font-mono);
  font-size: 0.84rem;
}

.metal-tab span {
  font-size: 0.76rem;
}

.metal-tab.is-selected {
  background: #ffffff;
  color: #1d1d1f;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.07);
}

.metal-readout-panel {
  background: #ffffff;
  border-radius: 16px;
  padding: 18px 20px;
  border: 1px solid rgba(15, 23, 42, 0.055);
  box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.08);
}

.metal-readout-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.metal-title {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  color: #1d1d1f;
}

.metal-matrix {
  font-size: 0.76rem;
  color: #86868b;
}

.metal-value-wrap {
  font-variant-numeric: tabular-nums;
}

.metal-num {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: #1d1d1f;
}

.metal-unit {
  font-size: 0.8rem;
  color: #6e6e73;
  margin-left: 4px;
}

.apple-meter {
  position: relative;
  height: 9px;
  border-radius: 999px;
  background: #eceff4;
  margin-bottom: 12px;
}

.apple-meter-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.45s var(--ease-out-expo);
}

.apple-meter-fill.is-elevated { background: linear-gradient(90deg, #f59e0b 0%, #ef4444 100%); }
.apple-meter-fill.is-safe { background: linear-gradient(90deg, #14b8a6 0%, #0d9488 100%); }
.apple-meter-fill.is-moderate { background: linear-gradient(90deg, #0071e3 0%, #6366f1 100%); }

.apple-meter-threshold {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 2px;
  border-radius: 999px;
  background: #1d1d1f;
  opacity: 0.5;
}

.metal-readout-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.78rem;
  color: #6e6e73;
}

.status-pill {
  font-weight: 650;
  font-size: 0.74rem;
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
}

.status-pill.is-elevated { color: #d92d20; background: #fef3f2; }
.status-pill.is-safe { color: #0d9488; background: #eefbf7; }
.status-pill.is-moderate { color: #0071e3; background: rgba(0, 113, 227, 0.09); }

/* Bento 2: Dark Pro Interactive Dose Lab */
.dose-lab {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dose-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.dose-metric {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 10px 12px;
}

.dose-metric span {
  display: block;
  font-size: 0.68rem;
  color: rgba(203, 213, 225, 0.72);
  margin-bottom: 4px;
}

.dose-metric strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
}

.dose-metric small {
  font-size: 0.68rem;
  font-weight: 500;
  color: rgba(203, 213, 225, 0.7);
}

.delta-accent {
  color: #fde68a !important;
}

.dark-curve-svg {
  display: block;
  width: 100%;
  height: auto;
}

.d-grid { stroke: rgba(255, 255, 255, 0.08); stroke-dasharray: 3 3; }
.d-axis { stroke: rgba(255, 255, 255, 0.22); }
.d-guide { stroke: rgba(147, 213, 255, 0.5); stroke-dasharray: 3 3; }
.d-halo { fill: rgba(147, 213, 255, 0.24); }
.d-dot { fill: #ffffff; stroke: #38bdf8; stroke-width: 2.5; }
.d-tick { font-family: var(--font-mono); font-size: 9.5px; fill: rgba(203, 213, 225, 0.72); }

.dose-slider-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.09);
  font-size: 0.78rem;
  color: rgba(226, 232, 240, 0.86);
}

.dose-slider-row input[type='range'] {
  flex: 1;
  accent-color: #60a5fa;
  cursor: pointer;
}

/* Bento 3: Mini Orbital Causal Atlas */
.mini-atlas {
  position: relative;
  height: 184px;
  border-radius: 20px;
  background:
    radial-gradient(circle at 50% 50%, rgba(0, 113, 227, 0.08) 0%, transparent 62%),
    #f5f5f7;
  border: 1px solid rgba(15, 23, 42, 0.05);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 14px 12px;
  gap: 8px;
}

.mini-atlas-wires {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.m-wire { fill: none; stroke: rgba(15, 23, 42, 0.14); stroke-width: 1.4; }
.m-pulse { fill: none; stroke: #0071e3; stroke-width: 2; stroke-linecap: round; stroke-dasharray: 14 96; opacity: 0.8; }

@media (prefers-reduced-motion: no-preference) {
  .m-pulse { animation: miniFlow 3.2s linear infinite; }
  .m-delay-1 { animation-delay: -1.1s; }
  .m-delay-2 { animation-delay: -2.2s; }
}

@keyframes miniFlow {
  from { stroke-dashoffset: 110; }
  to { stroke-dashoffset: 0; }
}

.atlas-col-left,
.atlas-col-right {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}

.atlas-chip {
  background: #ffffff;
  border-radius: 12px;
  padding: 8px 10px;
  border: 1px solid rgba(15, 23, 42, 0.07);
  box-shadow: 0 4px 12px -6px rgba(15, 23, 42, 0.08);
}

.atlas-chip strong { display: block; font-size: 0.78rem; color: #1d1d1f; }
.atlas-chip small { display: block; font-size: 0.68rem; color: #6e6e73; }
.atlas-chip.is-mech { border-color: rgba(94, 92, 230, 0.22); }
.atlas-chip.is-health { border-color: rgba(13, 148, 136, 0.24); }
.atlas-chip.is-ctrl { border-color: rgba(0, 113, 227, 0.22); }

.atlas-medallion {
  position: relative;
  z-index: 2;
  width: 74px;
  height: 74px;
  border-radius: 50%;
  background: linear-gradient(145deg, #1d1d1f 0%, #0071e3 58%, #6366f1 100%);
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 12px 26px -8px rgba(0, 113, 227, 0.48),
    0 0 0 6px rgba(0, 113, 227, 0.08),
    inset 0 1px 2px rgba(255, 255, 255, 0.42);
}

.medallion-num { font-family: var(--font-mono); font-size: 0.62rem; opacity: 0.8; line-height: 1; }
.atlas-medallion strong { font-family: var(--font-display); font-size: 1.55rem; line-height: 1.05; letter-spacing: -0.04em; }
.medallion-zh { font-size: 0.64rem; opacity: 0.92; }

/* Bento 4: Gemini QA Preview */
.gemini-preview-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.g-user-pill {
  align-self: flex-end;
  padding: 10px 16px;
  border-radius: 18px 18px 6px 18px;
  background: rgba(0, 113, 227, 0.1);
  color: #1d1d1f;
  font-size: 0.86rem;
  font-weight: 550;
}

.g-assistant-card {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(15, 23, 42, 0.068);
  border-radius: 18px;
  padding: 16px 18px;
  box-shadow: 0 6px 20px -10px rgba(15, 23, 42, 0.08);
}

.g-assistant-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 0.82rem;
  color: #1d1d1f;
}

.g-spark-badge {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--gemini-spectrum);
  color: #ffffff;
  font-size: 0.72rem;
  display: grid;
  place-items: center;
}

.g-assistant-card p {
  margin: 0 0 14px;
  font-size: 0.86rem;
  line-height: 1.72;
  color: #424245;
}

.g-cite {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(0, 113, 227, 0.12);
  color: #0071e3;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  vertical-align: 1px;
}

.tier-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tier-pill {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
}

.tier-pill.is-t1 { color: #0071e3; background: rgba(0, 113, 227, 0.09); }
.tier-pill.is-t2 { color: #5e5ce6; background: rgba(94, 92, 230, 0.09); }
.tier-pill.is-t3 { color: #0d9488; background: rgba(13, 148, 136, 0.1); }

/* =========================================================
   4. Quick Start Experience Guide
   ========================================================= */
.guide-cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.exp-card {
  text-decoration: none;
  background: #ffffff;
  border-radius: 24px;
  corner-shape: squircle;
  border: 1px solid rgba(15, 23, 42, 0.068);
  box-shadow: var(--shadow-card);
  padding: 22px;
  display: flex;
  flex-direction: column;
  transition: transform 0.28s var(--ease-standard), box-shadow 0.28s ease, border-color 0.22s ease;
}

.exp-card:hover {
  transform: translateY(-4px);
  border-color: rgba(0, 113, 227, 0.2);
  box-shadow: var(--shadow-card-hover);
}

.exp-art-frame {
  height: 150px;
  border-radius: 16px;
  background: #f5f5f7;
  padding: 14px;
  display: grid;
  place-items: center;
  margin-bottom: 18px;
}

.exp-art {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
}

.exp-step {
  font-size: 0.76rem;
  font-weight: 650;
  color: #0071e3;
  margin-bottom: 6px;
}

.exp-card h3 {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 1.12rem;
  font-weight: 700;
  color: #1d1d1f;
}

.exp-card p {
  margin: 0 0 18px;
  font-size: 0.86rem;
  line-height: 1.66;
  color: #6e6e73;
  flex: 1;
}

.exp-cta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #0071e3;
}

.boundary-notice {
  margin: 0;
  padding: 18px 22px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(15, 23, 42, 0.068);
  font-size: 0.84rem;
  line-height: 1.72;
  color: #6e6e73;
}

.boundary-notice strong {
  color: #1d1d1f;
}

/* =========================================================
   5. Apple Minimal Footer
   ========================================================= */
.apple-footer {
  border-top: 1px solid rgba(15, 23, 42, 0.075);
  background: #ffffff;
}

.footer-inner {
  max-width: 1280px;
  margin-inline: auto;
  padding: 44px clamp(18px, 3vw, 36px) 32px;
  display: grid;
  grid-template-columns: minmax(220px, 1.2fr) minmax(0, 2fr);
  gap: 36px;
}

.footer-logo {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1rem;
  color: #1d1d1f;
  margin-bottom: 10px;
}

.footer-logo svg {
  width: 22px;
  height: 22px;
  color: #0071e3;
}

.footer-brand-col p {
  margin: 0;
  font-size: 0.84rem;
  color: #6e6e73;
  max-width: 280px;
  line-height: 1.65;
}

.footer-columns {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.f-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.f-col h4 {
  margin: 0 0 4px;
  font-size: 0.82rem;
  font-weight: 650;
  color: #1d1d1f;
}

.f-col a {
  text-decoration: none;
  font-size: 0.82rem;
  color: #6e6e73;
  transition: color 0.16s ease;
}

.f-col a:hover {
  color: #0071e3;
}

.footer-legal {
  max-width: 1280px;
  margin-inline: auto;
  padding: 16px clamp(18px, 3vw, 36px) 24px;
  border-top: 1px solid rgba(15, 23, 42, 0.06);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.76rem;
  color: #86868b;
}

/* Responsive */
@media (max-width: 1024px) {
  .pro-card.span-7,
  .pro-card.span-5 {
    grid-column: span 12;
  }
  .guide-cards-grid {
    grid-template-columns: 1fr;
  }
  .loop-ribbon {
    flex-wrap: wrap;
  }
  .loop-connector {
    display: none;
  }
  .footer-inner {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 780px) {
  .nav-links,
  .nav-ghost,
  .stage-hint {
    display: none;
  }
  .celestial-hero-stage {
    min-height: 620px;
    padding-bottom: 96px;
  }
  .gemini-command-bar {
    padding-left: 14px;
  }
  .stage-controls {
    inset-inline: 14px;
    justify-content: space-between;
  }
  .footer-columns {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
