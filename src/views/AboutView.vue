<template>
  <div class="paper-search-analysis">
    <!-- 顶部导航 (统一风格) -->
    <el-header class="main-header" height="64px">
      <div class="header-content">
        <div class="logo-wrapper" @click="$router.push('/')">
          <i class="el-icon-cpu logo-icon"></i>
          <span class="logo-text">AI 智材</span>
        </div>
        <div class="nav-wrapper">
          <el-menu default-active="paper-search" mode="horizontal" class="custom-menu" @select="handleMenuSelect">
            <el-menu-item index="overview">平台总览</el-menu-item>
            <el-menu-item index="design">AI设计</el-menu-item>
            <el-menu-item index="compute">计算模拟</el-menu-item>
            <el-menu-item index="validate">智能验证</el-menu-item>
            <el-menu-item index="paper-search">论文智库</el-menu-item>
          </el-menu>
        </div>
        <div class="user-actions">
          <!-- 版本切换演示 -->
          <el-dropdown trigger="click" @command="handleVersionCommand" style="margin-right: 20px; cursor: pointer;">
            <span class="el-dropdown-link" style="color: #fff;">
              <i class="el-icon-s-operation"></i> {{ currentVersionLabel }} <i class="el-icon-arrow-down el-icon--right"></i>
            </span>
            <el-dropdown-menu slot="dropdown">
              <el-dropdown-item command="basic">基础版 (Basic)</el-dropdown-item>
              <el-dropdown-item command="pro">专业版 (Pro)</el-dropdown-item>
              <el-dropdown-item command="enterprise">企业版 (Enterprise)</el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>

          <el-badge is-dot class="notification-badge">
            <i class="el-icon-bell action-icon"></i>
          </el-badge>
          <div class="user-profile">
            <el-avatar size="small" icon="el-icon-user-solid" class="user-avatar"></el-avatar>
            <span class="user-name">Researcher</span>
          </div>
        </div>
      </div>
    </el-header>

    <div v-if="!hasPaperSearch" class="permission-denied-container">
      <div class="permission-content">
        <i class="el-icon-lock permission-icon"></i>
        <h2>需要企业版权限</h2>
        <p>论文搜索与数据抓取模块仅面向企业版用户开放。</p>
        <p>升级至企业版解锁海量文献检索、自动数据抓取与AI深度分析功能。</p>
        <el-button type="primary" round class="upgrade-btn">立即升级</el-button>
      </div>
    </div>

    <template v-else>
    <!-- 搜索栏区域 (增强视觉) -->
    <div class="search-header-section" v-if="!selectedPaper">
      <div class="search-bg-pattern"></div>
      <div class="search-container">
        <div class="search-box-card">
          <div class="search-tabs">
            <span :class="{active: searchScope==='all'}" @click="searchScope='all'">全部文献</span>
            <span :class="{active: searchScope==='paper'}" @click="searchScope='paper'">期刊论文</span>
            <span :class="{active: searchScope==='patent'}" @click="searchScope='patent'">发明专利</span>
          </div>
          <div class="input-wrapper">
            <div class="search-bar-group">
              <el-input
                v-model="searchKeyword"
                placeholder="输入关键词、DOI、作者或机构..."
                class="main-search-input-custom"
                @keyup.enter.native="handleSearch"
              >
              </el-input>
              <el-button type="primary" icon="el-icon-search" class="search-btn-custom" @click="handleSearch">学术检索</el-button>
            </div>
            <span class="adv-search-link"><i class="el-icon-finished"></i> 高级检索</span>
          </div>
          
          <!-- 热门搜索词 -->
          <div class="hot-searches">
            <span class="hot-label">热门：</span>
            <span class="hot-tag" @click="searchKeyword='高熵合金';handleSearch()">高熵合金</span>
            <span class="hot-tag" @click="searchKeyword='3D打印';handleSearch()">3D打印</span>
            <span class="hot-tag" @click="searchKeyword='腐蚀防护';handleSearch()">腐蚀防护</span>
            <span class="hot-tag" @click="searchKeyword='机器学习';handleSearch()">机器学习</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="main-content-wrapper">
      <!-- 详情页视图 -->
      <div v-if="selectedPaper" class="paper-detail-view animate-fade-in">
        <div class="detail-container">
          <div class="back-nav">
            <el-page-header @back="selectedPaper = null" content="文献详情" title="返回列表"></el-page-header>
          </div>
          
          <div class="detail-layout">
            <!-- 左侧详情内容 -->
            <div class="detail-main">
              <div class="detail-card">
                <div class="detail-header">
                  <div class="detail-badges">
                    <el-tag size="small" effect="dark" type="primary">{{ selectedPaper.database }}</el-tag>
                    <el-tag size="small" effect="plain" type="danger" v-if="selectedPaper.isOnlineFirst">Online First</el-tag>
                    <span class="doi-text" v-if="selectedPaper.doi">DOI: {{ selectedPaper.doi }}</span>
                  </div>
                  <h1 class="detail-title" v-html="selectedPaper.title"></h1>
                  <div class="detail-authors">
                    <span v-for="(author, idx) in selectedPaper.authors" :key="idx" class="author-item">
                      <i class="el-icon-user"></i> {{ author }}
                    </span>
                  </div>
                  <div class="detail-affiliations" v-if="selectedPaper.affiliations">
                     <div v-for="(aff, idx) in selectedPaper.affiliations" :key="idx" class="aff-item">
                       {{ aff }}
                     </div>
                  </div>
                  <div class="detail-journal-info">
                    <span class="journal-name">{{ selectedPaper.journal }}</span>
                    <span class="separator">•</span>
                    <span class="publish-date">{{ selectedPaper.publishTime }}</span>
                    <span class="separator">•</span>
                    <span class="impact-factor">IF: {{ selectedPaper.impactFactor || '4.5' }}</span>
                  </div>
                </div>

                <div class="action-bar">
                  <el-button type="primary" icon="el-icon-download">下载全文 (PDF)</el-button>
                  <el-button icon="el-icon-star-off">收藏</el-button>
                  <el-button icon="el-icon-share">引用</el-button>
                  <el-button type="text" class="ai-btn-text" @click="generateSummary(selectedPaper.id)">
                    <i class="el-icon-magic-stick"></i> 生成 AI 解读报告
                  </el-button>
                </div>

                <el-divider></el-divider>

                <div class="detail-body">
                  <div class="section-block">
                    <div class="section-title">摘要</div>
                    <p class="abstract-text">{{ selectedPaper.abstract }}</p>
                    
                    <div class="keywords-row" v-if="selectedPaper.keywords && selectedPaper.keywords.length">
                      <span class="kw-label">关键词：</span>
                      <el-tag size="small" type="info" class="kw-tag" v-for="(kw, k) in selectedPaper.keywords" :key="k">{{ kw }}</el-tag>
                    </div>

                    <div class="meta-info-row" v-if="selectedPaper.funding">
                       <span class="meta-label">基金项目：</span>
                       <span class="meta-value">{{ selectedPaper.funding }}</span>
                    </div>

                    <div class="meta-info-row" v-if="selectedPaper.classification">
                       <span class="meta-label">中图分类号：</span>
                       <span class="meta-value">{{ selectedPaper.classification }}</span>
                    </div>
                  </div>

                  <div class="ai-summary-section">
                    <div class="ai-header">
                      <span class="ai-title"><i class="el-icon-cpu"></i> AI 深度智能解析</span>
                      <div class="ai-status">
                         <span class="confidence-dot"></span> 可信度高
                      </div>
                    </div>
                    
                    <div v-if="selectedPaper.aiSummary" class="ai-content">
                      <el-row :gutter="20">
                        <el-col :span="8">
                          <div class="ai-card chemical">
                            <div class="ai-card-icon"><i class="el-icon-s-operation"></i></div>
                            <div class="ai-card-title">化学成分</div>
                            <ul>
                              <li v-for="(item, i) in selectedPaper.aiSummary.chemicalComposition" :key="i">{{ item }}</li>
                            </ul>
                          </div>
                        </el-col>
                        <el-col :span="8">
                          <div class="ai-card process">
                            <div class="ai-card-icon"><i class="el-icon-s-tools"></i></div>
                            <div class="ai-card-title">工艺方法</div>
                            <ul>
                              <li v-for="(item, i) in selectedPaper.aiSummary.processingMethod" :key="i">{{ item }}</li>
                            </ul>
                          </div>
                        </el-col>
                        <el-col :span="8">
                          <div class="ai-card property">
                            <div class="ai-card-icon"><i class="el-icon-s-data"></i></div>
                            <div class="ai-card-title">关键性能</div>
                            <ul>
                              <li v-for="(item, i) in selectedPaper.aiSummary.intrinsicProperties" :key="i">{{ item }}</li>
                            </ul>
                          </div>
                        </el-col>
                      </el-row>
                    </div>
                    <div v-else class="ai-loading">
                      <div class="ai-placeholder-text">点击上方按钮，AI 助手将为您自动提取文献核心参数</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- 右侧推荐 (详情页) -->
            <div class="detail-sidebar">
              <div class="sidebar-widget related-widget">
                <div class="widget-header">
                  <div class="widget-title"><i class="el-icon-collection-tag"></i> 相关推荐</div>
                  <el-button type="text" size="mini" class="refresh-btn"><i class="el-icon-refresh"></i> 换一批</el-button>
                </div>
                <div class="related-list">
                  <div class="related-item" v-for="paper in relatedPapers" :key="paper.id" @click="viewPaperDetail(paper)">
                    <div class="rel-title">{{ paper.title }}</div>
                    <div class="rel-info">
                        <span class="rel-author">{{ paper.authors[0] }} 等</span>
                        <span class="rel-meta">{{ paper.journal }} · {{ paper.year }}</span>
                    </div>
                    <div class="rel-stat" v-if="paper.citations > 0">
                        <i class="el-icon-data-analysis"></i> 被引 {{ paper.citations }}
                    </div>
                  </div>
                </div>
              </div>
              
              <!-- 研究热度趋势 -->
               <div class="sidebar-widget chart-widget">
                <div class="widget-header">
                  <div class="widget-title"><i class="el-icon-s-marketing"></i> 研究热度趋势</div>
                </div>
                <div class="mini-chart-placeholder">
                    <div class="chart-bar-row">
                        <span>2020</span>
                        <div class="bar-bg"><div class="bar-fill" style="width: 40%"></div></div>
                    </div>
                    <div class="chart-bar-row">
                        <span>2021</span>
                        <div class="bar-bg"><div class="bar-fill" style="width: 60%"></div></div>
                    </div>
                    <div class="chart-bar-row">
                        <span>2022</span>
                        <div class="bar-bg"><div class="bar-fill" style="width: 50%"></div></div>
                    </div>
                    <div class="chart-bar-row">
                        <span>2023</span>
                        <div class="bar-bg"><div class="bar-fill" style="width: 85%"></div></div>
                    </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 检索列表视图 (CNKI Style) -->
      <div v-else class="search-result-view">
        <div class="layout-container">
          <!-- 左侧筛选栏 -->
          <div class="sidebar-filter-cnki">
            <div class="filter-header">
              <span>主题</span>
              <i class="el-icon-s-data"></i>
            </div>
            
            <div class="filter-scroll-area">
              <div v-for="(dim, index) in filterDimensions" :key="index" class="filter-group-cnki">
                <div class="group-title" @click="toggleFilter(index)">
                  <span class="title-text">{{ dim.title }}</span>
                  <i :class="dim.isOpen ? 'el-icon-arrow-up' : 'el-icon-arrow-down'"></i>
                </div>
                <el-collapse-transition>
                  <div v-show="dim.isOpen" class="group-items">
                    <el-checkbox-group v-model="dim.selected">
                      <div v-for="item in dim.items" :key="item.label" class="filter-item-row">
                        <el-checkbox :label="item.label">
                          <span class="cb-label">{{ item.label }}</span>
                        </el-checkbox>
                        <span class="cb-count">({{ item.count }})</span>
                      </div>
                    </el-checkbox-group>
                  </div>
                </el-collapse-transition>
              </div>
            </div>
          </div>

          <!-- 右侧结果列表 -->
          <div class="result-list-area">
            <!-- CNKI 风格工具栏 -->
            <div class="cnki-toolbar">
              <div class="toolbar-left">
                <el-checkbox v-model="isAllSelected" @change="toggleSelectAll" :indeterminate="isIndeterminate">全选</el-checkbox>
                <span class="selected-info" v-if="selectedCount > 0">已选 {{ selectedCount }}</span>
                <span class="selected-info" v-else>清除</span>
                <el-dropdown trigger="click" size="small">
                  <el-button size="mini" plain class="batch-btn">
                    批量操作 <i class="el-icon-arrow-down el-icon--right"></i>
                  </el-button>
                  <el-dropdown-menu slot="dropdown">
                    <el-dropdown-item>批量下载</el-dropdown-item>
                    <el-dropdown-item>导出引文</el-dropdown-item>
                    <el-dropdown-item>AI 分析</el-dropdown-item>
                  </el-dropdown-menu>
                </el-dropdown>
                <el-button size="mini" plain class="batch-btn">导出与分析 <i class="el-icon-arrow-down el-icon--right"></i></el-button>
              </div>
              
              <div class="toolbar-right">
                <span class="sort-label">排序：</span>
                <span class="sort-item" :class="{active: sortOrder === 'relevant'}" @click="handleSort('relevant')">相关度</span>
                <span class="sort-item" :class="{active: sortOrder === 'date'}" @click="handleSort('date')">发表时间 <i class="el-icon-arrow-down"></i></span>
                <span class="sort-item" :class="{active: sortOrder === 'citations'}" @click="handleSort('citations')">被引</span>
                <span class="sort-item" :class="{active: sortOrder === 'downloads'}" @click="handleSort('downloads')">下载</span>
                <span class="total-count">共找到 <span class="num">{{ totalResults }}</span> 条结果</span>
                <div class="view-switch">
                   <i class="el-icon-s-grid"></i>
                   <i class="el-icon-menu active"></i>
                </div>
              </div>
            </div>

            <!-- 表头 -->
            <div class="cnki-table-header">
               <div class="col-check"></div>
               <div class="col-title">题名</div>
               <div class="col-author">作者</div>
               <div class="col-source">来源</div>
               <div class="col-date">发表时间</div>
               <div class="col-db">数据库</div>
               <div class="col-stat">被引</div>
               <div class="col-stat">下载</div>
               <div class="col-ops">操作</div>
            </div>

            <!-- 列表内容 (CNKI Table Row Style) -->
            <div class="paper-list-cnki">
              <div v-for="(paper, index) in paginatedPapers" :key="paper.id" 
                   class="cnki-row animate-up" 
                   :class="{selected: paper.selected}"
                   :style="{ animationDelay: index * 0.03 + 's' }">
                
                <div class="col-check">
                   <el-checkbox v-model="paper.selected" @change="handleSelectionChange"></el-checkbox>
                   <span class="row-index">{{ (currentPage - 1) * pageSize + index + 1 }}</span>
                </div>

                <div class="col-title">
                   <a class="title-link" @click="viewPaperDetail(paper)" v-html="highlightKeyword(paper.title)"></a>
                   <el-tag v-if="paper.isOnlineFirst" size="mini" type="warning" effect="plain" class="net-tag">网络首发</el-tag>
                </div>

                <div class="col-author" :title="paper.authors.join(';')">
                   {{ paper.authors.join(';').substring(0, 15) }}{{ paper.authors.join(';').length > 15 ? '...' : '' }}
                </div>

                <div class="col-source" :title="paper.journal">
                   {{ paper.journal }}
                </div>

                <div class="col-date">
                   {{ paper.publishTime.split(' ')[0] }}
                </div>

                <div class="col-db">
                   <el-tag size="mini" :type="getDbType(paper.database)" effect="light" class="db-tag">
                     {{ paper.database }}
                   </el-tag>
                </div>

                <div class="col-stat">
                   <span v-if="paper.citations > 0" class="stat-num highlight">{{ paper.citations }}</span>
                   <span v-else class="stat-num">-</span>
                </div>

                <div class="col-stat">
                   <span v-if="paper.downloads > 0" class="stat-num">{{ paper.downloads }}</span>
                   <span v-else class="stat-num">-</span>
                </div>

                <div class="col-ops">
                   <el-tooltip content="下载全文" placement="top">
                     <i class="el-icon-download op-icon icon-download"></i>
                   </el-tooltip>
                   <el-tooltip content="收藏文献" placement="top">
                     <i class="el-icon-star-off op-icon icon-star"></i>
                   </el-tooltip>
                   <el-tooltip content="引用格式" placement="top">
                     <i class="el-icon-share op-icon icon-share"></i>
                   </el-tooltip>
                   <el-tag size="mini" type="primary" effect="dark" class="ai-tag">AI解读</el-tag>
                </div>
              </div>
            </div>

            <!-- 分页 -->
            <div class="pagination-wrapper">
              <el-pagination
                background
                layout="total, prev, pager, next, jumper"
                :total="totalResults"
                :page-size="pageSize"
                :current-page.sync="currentPage"
                @current-change="handleCurrentChange"
              >
              </el-pagination>
            </div>
          </div>
        </div>
      </div>
    </div>
    </template>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: "PaperSearchAndAnalysis",
  data() {
    return {
      searchKeyword: "",
      searchScope: "all",
      pageSize: 20, // CNKI default is often 20 or 50
      currentPage: 1,
      sortOrder: "date", // Default often date
      isAllSelected: false,
      isIndeterminate: false,
      selectedCount: 0,
      
      // 相关推荐 Mock 数据
      relatedPapers: [
        {
          id: "r001",
          title: "超高强度马氏体时效钢的析出行为研究",
          authors: ["王晓明", "李华"],
          journal: "金属学报",
          year: "2023",
          citations: 12
        },
        {
          id: "r002",
          title: "基于机器学习的高强钢力学性能预测",
          authors: ["张伟", "刘洋"],
          journal: "钢铁",
          year: "2022",
          citations: 8
        },
        {
          id: "r003",
          title: "热处理工艺对中锰钢组织性能的影响",
          authors: ["陈强", "赵敏"],
          journal: "材料工程",
          year: "2023",
          citations: 5
        },
        {
            id: "r004",
            title: "汽车轻量化用先进高强钢的研究进展",
            authors: ["孙丽", "周杰"],
            journal: "机械工程学报",
            year: "2021",
            citations: 24
        }
      ],

      // 筛选维度配置
      filterDimensions: [
        {
          title: "研究主题",
          isOpen: true,
          selected: [],
          items: [
            { label: "高熵合金", count: "1.70万" },
            { label: "增材制造 (3D打印)", count: 6799 },
            { label: "腐蚀防护", count: 4617 },
            { label: "材料基因组", count: 3510 },
            { label: "相图计算", count: 3477 },
            { label: "第一性原理", count: 3042 },
            { label: "机器学习势函数", count: 2923 },
            { label: "蠕变行为", count: 2902 },
            { label: "晶格畸变", count: 2745 },
            { label: "分子动力学", count: 2695 },
          ],
        },
        {
          title: "材料分类",
          isOpen: true,
          selected: [],
          items: [
            { label: "特种钢", count: "5.2万" },
            { label: "高温合金", count: "3.1万" },
            { label: "铝/镁/钛轻合金", count: "2.8万" },
            { label: "非晶合金", count: "1.2万" },
            { label: "复合材料", count: "9800" },
          ],
        },
        {
          title: "来源类别",
          isOpen: true,
          selected: [],
          items: [
            { label: "SCI", count: "10.67万" },
            { label: "EI", count: "4.34万" },
            { label: "北大核心", count: "2.13万" },
            { label: "CSCD", count: "2.07万" },
            { label: "WJCI", count: 1629 },
          ]
        },
        {
          title: "学科分布",
          isOpen: false,
          selected: [],
          items: [
            { label: "材料科学与工程", count: "15.4万" },
            { label: "冶金工程", count: "5.2万" },
            { label: "凝聚态物理", count: "3.1万" },
            { label: "计算机应用", count: "1.8万" },
          ],
        },
        {
          title: "发表年度",
          isOpen: false,
          selected: [],
          items: [
             { label: "2025", count: "120" },
             { label: "2024", count: "5600" },
             { label: "2023", count: "8900" },
             { label: "2022", count: "8500" },
          ],
        }
      ],

      // 模拟论文数据
      allPapers: [],
      filteredPapers: [],
      selectedPaper: null,
      isSummarizing: false,
    };
  },
  computed: {
    ...mapGetters(['hasPaperSearch', 'currentVersion']),
    currentVersionLabel() {
      const map = { basic: '基础版', pro: '专业版', enterprise: '企业版' };
      return map[this.currentVersion] || '版本切换';
    },
    totalResults() {
      // return this.filteredPapers.length;
      return 12847;
    },
    paginatedPapers() {
      const start = (this.currentPage - 1) * this.pageSize;
      const end = start + this.pageSize;
      return this.filteredPapers.slice(start, end);
    },
    activeFilters() {
      let filters = [];
      this.filterDimensions.forEach(dim => {
        dim.selected.forEach(item => {
          filters.push({ type: dim.title, label: item });
        });
      });
      return filters;
    },
    currentSortLabel() {
       // Not used in new layout but kept for compatibility
       return 'Sort';
    }
  },
  created() {
    const kw = this.$route.query.keyword;
    if (kw) {
      this.searchKeyword = kw;
    }
    this.fetchPapers();
  },
  mounted() {
    if (this.searchKeyword) {
      this.handleSearch();
    }
  },
  methods: {
    handleMenuSelect(key) {
      if (key === 'overview') this.$router.push('/');
      if (key === 'paper-search') this.selectedPaper = null;
    },
    async fetchPapers() {
      // 模拟后端返回数据 (Matches screenshot style data)
      const mockPapers = [
        {
          id: "p001",
          title: "回火温度对1000MPa级高强高韧<b>钢</b>显微组织和力学性能的影响",
          authors: ["赵强", "刘文月", "赵宁", "曹忠华", "何燕霖"],
          affiliations: ["上海大学材料科学与工程学院", "鞍钢集团北京研究院有限公司"],
          keywords: ["高强高韧钢", "回火温度", "位错密度", "M23C6碳化物", "低温冲击韧性"],
          funding: "国家重点研发计划(2017YFB0304402)",
          classification: "TG142.1;TG156.5",
          journal: "上海金属",
          publishTime: "2023-03-27",
          database: "北大核心",
          impactFactor: 1.2,
          citations: 5,
          downloads: 320,
          isOnlineFirst: false,
          selected: false,
          abstract: "对含0.13%C、0.15%Si、1.06%Mn、0.84%Cu、3.09%Ni、0.51%Cr、0.61%Mo、0.02%Nb、0.05%V (质量分数) 的高强高韧钢进行了860℃水淬，随后460~580℃回火。检测了钢的显微组织和力学性能，并采用Modified Williamson-Hall (MWH) 方法计算了钢中位错密度。结果表明：随着回火温度的升高，钢中马氏体发生分解和回复，位错密度降低，从而室温抗拉强度降低、塑性提高；纳米富铜相和NbC的析出导致回火后钢的屈服强度高于淬火态；460和500℃回火的钢中M23C6碳化物的析出导致晶界断裂强度和低温冲击韧性降低，而更高温度回火的钢中分布于马氏体板条界的条状M23C6碳化物减少，由于组织回复造成的软化作用其低温冲击韧性明显改善；580℃回火的钢具有良好的力学性能，其屈服强度为1 066.5 MPa,断后伸长率为18.8%,-40℃纵向冲击吸收能量为105 J。",
          doi: "10.19947/j.issn.1001-7208.2023.02.002",
          aiSummary: { chemicalComposition: ["0.13%C", "1.06%Mn"], processingMethod: ["860℃水淬", "回火"], intrinsicProperties: ["屈服强度1066.5 MPa"], confidence: 0.95 }
        },
        {
          id: "p002",
          title: "高强高韧<b>钢</b>Q960E的生产工艺",
          authors: ["李灿明"],
          affiliations: ["莱芜钢铁集团有限公司板带厂"],
          keywords: ["Q960E钢", "高强钢", "高韧钢"],
          funding: "",
          classification: "TG142.1",
          journal: "山东冶金",
          publishTime: "2021-07-30",
          database: "北大核心",
          impactFactor: 0.8,
          citations: 3,
          downloads: 210,
          isOnlineFirst: false,
          selected: false,
          abstract: "采用中低碳微量添加Nb、V、Cr、Mo、Cu、Ni等合金元素成分设计思路,通过对Q960E钢板相变点、静态CCT曲线测定,详细研究钢板淬火后经过不同回火工艺的微观组织和力学性能。结果表明:当冷速为0.1~1℃/s时,组织主要为铁素体+粒状贝氏体,随冷却速度增加,铁素体转变受到抑制,逐渐向贝氏体和马氏体转变,当冷速大于10℃/s时,组织全部为马氏体。淬火钢板经150、180、210℃回火后,随回火温度升高,强度不断下降,塑性增加,韧性呈先升后降,180℃回火时综合性能最佳匹配,屈服强度1050 MPa、抗拉强度1140 MPa、断后伸长率11.0%、-40℃CKV2单值60 J以上。",
          doi: "10.13251/j.issn.0254-6051.2021.07.035",
          aiSummary: null,
        },
        {
          id: "p003",
          title: "超高强高韧化<b>钢</b>的研究进展和展望",
          authors: ["罗海文", "沈国慧"],
          affiliations: ["北京科技大学钢铁冶金新技术国家重点实验室"],
          keywords: ["超高强钢", "韧性", "析出强化", "马氏体", "残余奥氏体"],
          funding: "国家自然科学基金(51874032)",
          classification: "TG142.1",
          journal: "钢铁",
          publishTime: "2020-04-10",
          database: "EI",
          impactFactor: 2.5,
          citations: 45,
          downloads: 1250,
          isOnlineFirst: false,
          selected: false,
          abstract: "超高强韧钢同时拥有超高强度和优良韧性,因而在国防和民用工程机械领域中广泛应用。本文首先综述了各类型传统超高强韧合金钢的典型钢种、成分、性能及应用和发展历程,并重点阐述了各典型钢种的组织和强韧化机理;然后介绍了近年所研发的具有代表性的新型超高强韧钢的成分、组织、强韧化机理及力学性能;接着梳理了我国近年来由于快速发展的经济需求和地理、资源等特点,出现了对现役超高强韧钢进行升级换代的迫切需求,包括新型轻质装甲防护钢、大型球磨机用钢、高山隧道挖掘的盾构机刃具用钢以及石油工程机械中的高压压裂泵用钢等;最后介绍了作者团队近期在超高强韧钢的一些最新研究成果,并据此提出超高强韧钢未来发展的思路。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p004",
          title: "热处理对建筑用高强韧<b>钢</b>板组织与力学性能的影响",
          authors: ["程旭洋", "辛宇", "孙芳", "童伟"],
          affiliations: ["安徽工业大学冶金工程学院"],
          keywords: ["钢板", "回火工艺", "屈强比", "力学性能", "显微组织"],
          funding: "安徽省高校自然科学研究重大项目(KJ2018ZD008)",
          classification: "TG156.5",
          journal: "热加工工艺",
          publishTime: "2018-12-08",
          database: "北大核心",
          impactFactor: 1.1,
          citations: 8,
          downloads: 450,
          isOnlineFirst: false,
          selected: false,
          abstract: "为了获得具有高强韧性以及低屈强比的建筑抗震钢板,研究了回火热处理对热轧态钢板组织与性能的影响。结果表明,随着回火温度的升高,建筑钢板的抗拉强度整体呈现逐渐降低的趋势,而屈服强度基本不变或者略有降低,断后伸长率逐渐升高;当回火温度为300~450℃时,0℃和-20℃冲击功基本保持不变,但回火温度达到500℃及以上时,冲击功有明显降低;随着回火温度的升高,建筑钢板的屈强比呈现逐渐上升的趋势,回火温度在450℃及以下时才符合建筑抗震钢板屈强比≤0.85的要求;随着回火温度的升高,建筑钢板中板条贝氏体逐渐合并长大而形成块状组织,链条状和块状的M/A组织逐渐分解,位错密度下降,但是当回火温度为500℃和600℃时会析出起弥散强化作用的纳米级ε-Cu相。",
          doi: "10.14158/j.cnki.1001-3814.2018.22.052",
          aiSummary: null,
        },
        {
          id: "p005",
          title: "新型高强韧Cr-Ni-Mo-V<b>钢</b>的显微组织结构与强韧化机理",
          authors: ["胡士廉", "吕彦", "黄建文", "高永亮", "李登仁", "胡俊", "田雨江"],
          affiliations: ["中国兵器科学研究院宁波分院"],
          keywords: ["Cr-Ni-Mo-V钢", "氧化物夹杂", "氧含量", "纳米显微组织", "强韧化机理", "位错增殖"],
          funding: "国防基础科研计划项目(J1320150036)",
          classification: "TG142.1",
          journal: "兵器材料科学与工程",
          publishTime: "2018-11-07",
          database: "北大核心",
          impactFactor: 1.3,
          citations: 12,
          downloads: 560,
          isOnlineFirst: false,
          selected: false,
          abstract: "新型高强韧Cr-Ni-Mo-V钢以新的设计思想为指导,采用\"减法合金\"和氧化物控制理论,减少易氧化元素、提高主元素,从而有效提高钢的强韧性。对新型高强韧钢在不同氧含量下钢中夹杂物以及显微组织结构进行分析,研究该高强韧钢的强韧化机理。结果表明:采用减法合金和氧化物设计方法,可以提高新型钢的纯净度,增强钢的韧性;新型高强韧钢中存在纳米级M2C、VC等碳化物析出,大量位错在晶界、马氏体板条间增值和堆积,使钢兼具高强度和韧性。",
          doi: "10.14024/j.cnki.1004-244x.20181105.002",
          aiSummary: null,
        },
        {
          id: "p006",
          title: "硅、锰含量对Cr-Ni-Mo-V<b>钢</b>强韧性的影响",
          authors: ["胡士廉", "吕彦", "黄建文", "李登仁", "胡俊", "李经纬"],
          affiliations: ["中国兵器科学研究院宁波分院"],
          keywords: ["高强韧钢", "硅", "锰", "屈服强度", "低温冲击功"],
          funding: "",
          classification: "TG142.1",
          journal: "兵器材料科学与工程",
          publishTime: "2018-08-29",
          database: "北大核心",
          impactFactor: 0.9,
          citations: 6,
          downloads: 240,
          isOnlineFirst: false,
          selected: false,
          abstract: "在Cr-Ni-Mo-V高强韧钢的传统生产中均保留一定量的硅和锰,对钢的力学性能造成影响,针对这一情况,研究不同Si、Mn含量对Cr-Ni-Mo-V高强韧钢屈服强度、低温冲击功的影响。结果表明:Si和Mn对屈服强度没有明显贡献;提高Mn含量显著增加钢性能的分散度,提高Si含量则显著降低钢的低温冲击功。",
          doi: "10.14024/j.cnki.1004-244x.20180828.003",
          aiSummary: null,
        },
        {
          id: "p007",
          title: "QLT热处理工艺对低碳高强韧<b>钢</b>组织和性能的影响研究",
          authors: ["唐文川", "郭星宇", "康永林"],
          affiliations: ["北京科技大学材料科学与工程学院"],
          keywords: ["热处理", "中厚板", "二次淬火", "贝氏体"],
          funding: "",
          classification: "TG142.1;TG161",
          journal: "第十一届中国钢铁年会论文集",
          publishTime: "2017-11-21",
          database: "会议",
          impactFactor: 0.0,
          citations: 2,
          downloads: 150,
          isOnlineFirst: false,
          selected: false,
          abstract: "对热轧高强韧中厚板进行860℃淬火+临界区二次淬火+不同温度回火(QLT)的热处理,通过调整二次淬火温度及回火温度得到强度和韧性俱佳的热轧高强韧钢。探究了不同二次淬火热处理工艺下的力学性能趋势与显微组织变化,并分析二者之间的关系,总结强韧化机理,对后续更高性能产品的研发起着重要的指导作用。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p008",
          title: "新型汽车用<b>钢</b>——低密度高强韧<b>钢</b>的研究进展",
          authors: ["张磊峰", "宋仁伯", "赵超", "杨富强", "秦帅", "徐杨"],
          affiliations: ["北京科技大学材料科学与工程学院"],
          keywords: ["轻量化", "汽车用钢", "高强韧钢", "变形机制", "Fe-Mn-Al", "Fe-Al", "中锰钢", "K系碳化物"],
          funding: "",
          classification: "U465.11",
          journal: "工程科学学报",
          publishTime: "2014-12-16",
          database: "北大核心",
          impactFactor: 1.8,
          citations: 35,
          downloads: 890,
          isOnlineFirst: false,
          selected: false,
          abstract: "轻量化已经成为汽车用钢的发展方向,近年来对低密度高强韧钢的开发顺应了这一趋势。Al元素的添加,降低钢的密度,同时提高层错能,影响变形机制。从成分设计与制备、变形机制、组织性能及工业化应用等方面,总结Fe-Mn-Al系、Fe-Al系和中锰系低密度高强韧钢的研究成果,并阐述了低密度高强韧汽车用钢的发展趋势。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p009",
          title: "回火温度对9NiCrMo<b>钢</b>性能和组织的影响",
          authors: ["田景云", "洪波", "沈俊旭"],
          affiliations: ["日照钢铁有限公司", "唐钢中厚板材有限公司", "钢铁研究总院结构材料研究所"],
          keywords: ["高强韧钢", "9NiCrMo", "回火温度", "二次马氏体", "逆转变奥氏体", "M2C析出"],
          funding: "",
          classification: "TG156.5",
          journal: "金属热处理",
          publishTime: "2014-04-14",
          database: "北大核心",
          impactFactor: 1.1,
          citations: 15,
          downloads: 420,
          isOnlineFirst: false,
          selected: false,
          abstract: "通过对9NiCrMo钢在不同回火温度下常规力学性能的测试、扫描电镜、透射电镜观察和XRD分析,研究了回火温度对其力学性能和微观组织的影响。结果表明:该钢具有较高的强度和良好的低温韧性;随着回火温度的升高,屈服强度和抗拉强度分别在550℃附近和570℃附近出现高峰,峰时效状态细小的M2C型碳化物弥散析出起到了重要的强化作用。二次马氏体的析出也是导致强度增加的因素。其良好的低温韧性主要归因于极细小的二次马氏体板条束、铁素体、适量的逆转变奥氏体的出现。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p010",
          title: "强烈淬火工艺制备超高强韧<b>钢</b>的应用展望",
          authors: ["明章生", "赵杰", "栗克建", "曹鹏军", "朱斌", "冯毅"],
          affiliations: ["重庆科技学院冶金与材料工程学院", "宝武特冶航研科技有限公司", "中国汽车工程研究院股份有限公司"],
          keywords: ["强烈淬火", "超高强韧钢", "组织", "性能"],
          funding: "重庆科技学院研究生科技创新项目(YKJCX2220229)",
          classification: "TG142;TG156.3",
          journal: "材料热处理学报",
          publishTime: "2023-10-09",
          database: "北大核心",
          impactFactor: 1.5,
          citations: 1,
          downloads: 80,
          isOnlineFirst: false,
          selected: false,
          abstract: "强烈淬火工艺具有能耗低、无污染及对材料的“超强化”作用等特点，近年来受到国内外学者的广泛关注。介绍了强烈淬火工艺国内发展的发展现状，亟待建立强烈淬火工艺参数数据库；由于强烈淬火工艺处理后的微观组织性能特点与特种装备用超高强韧钢的性能要求非常契合，提出了将强烈淬火工艺应用于超高强韧钢开发的展望。",
          doi: "10.13251/j.issn.0254-6051.2023.09.013",
          aiSummary: null,
        },
        {
          id: "p011",
          title: "合金元素Ni/Al对45Si2MnCr2Mo超高强韧<b>钢</b>冲击磨料磨损行为的影响",
          authors: ["杨明", "陈晓华", "王自东", "王艳林", "左玲立"],
          affiliations: ["北京科技大学材料科学与工程学院", "北京机科国创轻量化科学研究院有限公司"],
          keywords: ["超高强韧钢", "冲击磨料磨损", "磨损行为", "冲击硬化"],
          funding: "国家重点研发计划(2017YFB0305100)",
          classification: "TG142.1",
          journal: "材料导报",
          publishTime: "2022-03-25",
          database: "北大核心",
          impactFactor: 1.6,
          citations: 3,
          downloads: 120,
          isOnlineFirst: false,
          selected: false,
          abstract: "针对不同Ni/Al含量的强塑韧性良好的45Si2MnCr2Mo超高强韧钢,利用MLD-10冲击磨料磨损实验机对其进行了三体磨料磨损实验,系统研究了不同Ni/Al含量对超高强韧钢的磨损失重、硬化层深度以及磨损后表层及亚表层微观形貌的影响,并探讨了磨损机理。结果表明:Ni含量为3%时超高强韧钢的耐磨性最好,磨损百分比最低,为0.391%。当加入0.5%的Al后超高强韧钢的耐磨性降低了1.48,磨损百分比增加到0.42%。添加Ni元素能提高超高强韧钢的磨损性能,但当Al和Ni同时添加时反而不利于改善磨损性能。质量失重是由磨料的嵌入及剥落共同体现的。实验钢经冲击磨料磨损实验后表面和次表面区域通过加工硬化得到强化,Ni含量为3%时超高强韧钢拥有最佳的综合磨损后表面硬度、硬化百分比和有效硬化层深度,磨损过程更均匀。超高强韧钢的磨损形式主要为犁沟、剥落、裂纹、嵌入磨粒、犁沟浪花和挤压堆积。",
          doi: "10.11896/cldb.22030042",
          aiSummary: null,
        },
        {
          id: "p012",
          title: "回火温度对Ti-V-Mo复合微合金<b>钢</b>组织及硬度的影响",
          authors: ["王茹玉", "赵时雨", "张可", "裴英豪", "李景辉", "张明亚"],
          affiliations: ["钢铁研究总院工程用钢研究所", "河南科技大学材料科学与工程学院"],
          keywords: ["Ti-V-Mo微合金钢", "回火温度", "显微组织", "沉淀强化", "二次硬化"],
          funding: "国家自然科学基金(51874003)",
          classification: "TG156.5",
          journal: "钢铁研究学报",
          publishTime: "2020-12-15",
          database: "北大核心",
          impactFactor: 1.2,
          citations: 8,
          downloads: 210,
          isOnlineFirst: false,
          selected: false,
          abstract: "研究了回火温度对Ti-V-Mo复合微合金钢组织及硬度的影响。结果表明，随着回火温度的升高，试验钢的硬度呈现先上升后下降的趋势，在600℃时达到峰值。微观组织观察发现，回火过程中析出了细小弥散的(Ti,V,Mo)C复合碳化物，这些纳米级析出相的沉淀强化是产生二次硬化的主要原因。当回火温度超过600℃后，析出相开始粗化，导致硬度降低。",
          doi: "10.13228/j.boyuan.issn1001-0963.20200056",
          aiSummary: null,
        },
        {
          id: "p013",
          title: "回火温度对700 MPa级大梁<b>钢</b>组织和性能的影响",
          authors: ["周强", "曹燕光", "杨庚蔚", "李昭东", "万国喜", "王文军"],
          affiliations: ["武汉科技大学省部共建耐火材料与冶金国家重点实验室", "钢铁研究总院有限公司工程用钢研究院"],
          keywords: ["汽车大梁钢", "Nb-Ti微合金化", "回火温度", "力学性能", "强化机理"],
          funding: "国家重点研发计划(2017YFB0304500)",
          classification: "TG142.1",
          journal: "钢铁",
          publishTime: "2023-10-15",
          database: "北大核心",
          impactFactor: 1.4,
          citations: 2,
          downloads: 95,
          isOnlineFirst: false,
          selected: false,
          abstract: "热轧带钢中微合金元素未完全析出的情况普遍存在。当钢中存在过饱和固溶的微合金元素时,回火处理能使其在基体中析出,并对力学性能产生影响。以Nb-Ti微合金化热轧700 MPa级汽车大梁钢为研究对象,采用SEM、EBSD、TEM和拉伸试验等手段,研究了不同回火温度对其组织和性能的影响。结果表明,与热轧态相比,试验钢在450~600 ℃范围内回火时,基体组织变化不明显,主要为准多边形铁素体,尺寸略微增大。当回火温度升高至700 ℃时,其组织向多边形铁素体转变,晶粒尺寸迅速增大,晶界密度降低,发生部分再结晶。回火过程中,热轧阶段过饱和固溶的Ti和Nb将以(Ti,Nb)C的形式析出,且回火温度越高,(Ti,Nb)C的析出孕育期越短,析出量越大,平均粒径则呈现出先减小后增大的变化规律。当回火温度为600 ℃时,(Ti,Nb)C的平均粒径最小,仅为5.47 nm。试验钢在450~600 ℃范围内回火时,其抗拉强度、屈服强度和断后伸长率均随着温度的升高而增大。当回火温度升高至700 ℃时,试验钢抗拉强度和屈服强度显著减小,断后伸长率增大。当回火温度为600 ℃时,试验钢力学性能最优。其抗拉强度、屈服强度以及断后伸长率分别达到803 MPa、755 MPa和24.6%。强化机制分析表明,试验钢屈服强度提升主要是由微合金元素Ti、Nb在回火过程中大量析出带来的沉淀强化所致。",
          doi: "10.13228/j.boyuan.issn0449-749x.20230090",
          aiSummary: null,
        },
        {
          id: "p014",
          title: "轧制温度对超高强热轧TRIP<b>钢</b>组织和性能的影响研究",
          authors: ["李龙", "丁桦", "宋仁伯"],
          affiliations: ["东北大学材料科学与工程学院"],
          keywords: ["超高强钢", "TRIP效应", "轧制温度", "显微组织", "力学性能"],
          funding: "国家自然科学基金(51574068)",
          classification: "TG142.1",
          journal: "东北大学学报(自然科学版)",
          publishTime: "2019-06-20",
          database: "EI",
          impactFactor: 1.0,
          citations: 5,
          downloads: 180,
          isOnlineFirst: false,
          selected: false,
          abstract: "采用热模拟试验机和轧制实验，研究了不同终轧温度(780~880℃)对含Nb-Ti超高强热轧TRIP钢显微组织和力学性能的影响。结果表明，随着终轧温度的降低，铁素体晶粒尺寸减小，残余奥氏体体积分数先增加后减少。在840℃终轧时，试验钢获得了最佳的强塑积，显微组织由铁素体、贝氏体和约12%的残余奥氏体组成。此时，残余奥氏体的机械稳定性最好，TRIP效应最显著，抗拉强度达到980 MPa，延伸率为24%。",
          doi: "10.13228/j.neu.2019.06.012",
          aiSummary: null,
        },
        {
          id: "p015",
          title: "1800MPa级超高强度冷成形马氏体<b>钢</b>的研制开发与组织性能研究",
          authors: ["唐远寿"],
          affiliations: ["重庆科技学院"],
          keywords: ["冷成形", "热处理", "热轧工艺", "马氏体", "超高强度"],
          funding: "",
          classification: "TG142.24",
          journal: "重庆科技学院硕士学位论文",
          publishTime: "2023-06-01",
          database: "CNKI",
          impactFactor: 0.0,
          citations: 0,
          downloads: 45,
          isOnlineFirst: false,
          selected: false,
          abstract: "节能、减排、低成本、安全性能的硬性要求使得汽车用钢不断朝着轻量化、超高强度的方向发展。当前国产汽车应用于A柱的1700 MPa冷成形马氏体钢主要依赖进口,为了代替进口,亟待开发出高强韧性的冷成形马氏体钢。本文开展了1800 MPa级超高强度冷成形马氏体钢的研制开发与组织性能研究工作。根据文献调研和热力学软件模拟计算,基于国内外1500 ~ 1700 MPa冷成形马氏体钢合金成分,优化设计了C、Mn及Nb-V等不同含量的7种合金成分,设定了不同热轧工艺,并根据CCT曲线计算和热膨胀实验,制定了不同的热处理工艺。研究了热处理工艺和轧制工艺对试验钢强韧性的影响,重点分析了不同Mn、Nb-V复合添加对淬火马氏体钢力学性能和显微组织的影响规律及热轧工艺对热轧组织和淬火马氏体钢原始奥氏体晶粒(PAG)的影响规律,并揭示了目标冷成形钢的强化机理。研究获得了强度为1949 MPa,延伸率为4%,具有良好抗氢脆性的冷成形马氏体钢的最优成分、最佳轧制和热处理工艺,为高强韧性冷成形钢的开发提供理论支撑,对轻量化汽车车身安全性和产业升级具有重要意义。主要研究结论如下:(1)采用全自动热膨胀仪测定了不同Nb-V含量的试验钢的相变点,绘制了连续冷却转变(CCT)曲线,确定了试验钢的临界冷却速度。(2)通过热模拟实验研究了试验钢在不同变形条件下的动态再结晶行为,建立了动态再结晶动力学模型。(3)结合工业生产实际,制定了合理的控轧控冷工艺和热处理工艺,成功开发出了1800 MPa级超高强度冷成形马氏体钢。",
          doi: "10.27854/d.cnki.gcqkj.2023.000004",
          aiSummary: null,
        },
        {
          id: "p016",
          title: "回火温度对700 MPa级大梁<b>钢</b>组织和性能的影响",
          authors: ["周强", "曹燕光", "杨庚蔚", "李昭东", "万国喜", "王文军"],
          affiliations: ["武汉科技大学省部共建耐火材料与冶金国家重点实验室", "钢铁研究总院有限公司工程用钢研究院"],
          keywords: ["汽车大梁钢", "Nb-Ti微合金化", "回火温度", "力学性能", "强化机理"],
          funding: "国家重点研发计划(2017YFB0304500)",
          classification: "TG142.1",
          journal: "钢铁",
          publishTime: "2023-10-15",
          database: "北大核心",
          impactFactor: 1.4,
          citations: 2,
          downloads: 95,
          isOnlineFirst: false,
          selected: false,
          abstract: "热轧带钢中微合金元素未完全析出的情况普遍存在。当钢中存在过饱和固溶的微合金元素时,回火处理能使其在基体中析出,并对力学性能产生影响。以Nb-Ti微合金化热轧700 MPa级汽车大梁钢为研究对象,采用SEM、EBSD、TEM和拉伸试验等手段,研究了不同回火温度对其组织和性能的影响。结果表明,与热轧态相比,试验钢在450~600 ℃范围内回火时,基体组织变化不明显,主要为准多边形铁素体,尺寸略微增大。当回火温度升高至700 ℃时,其组织向多边形铁素体转变,晶粒尺寸迅速增大,晶界密度降低,发生部分再结晶。回火过程中,热轧阶段过饱和固溶的Ti和Nb将以(Ti,Nb)C的形式析出,且回火温度越高,(Ti,Nb)C的析出孕育期越短,析出量越大,平均粒径则呈现出先减小后增大的变化规律。当回火温度为600 ℃时,(Ti,Nb)C的平均粒径最小,仅为5.47 nm。试验钢在450~600 ℃范围内回火时,其抗拉强度、屈服强度和断后伸长率均随着温度的升高而增大。当回火温度升高至700 ℃时,试验钢抗拉强度和屈服强度显著减小,断后伸长率增大。当回火温度为600 ℃时,试验钢力学性能最优。其抗拉强度、屈服强度以及断后伸长率分别达到803 MPa、755 MPa和24.6%。强化机制分析表明,试验钢屈服强度提升主要是由微合金元素Ti、Nb在回火过程中大量析出带来的沉淀强化所致。",
          doi: "10.13228/j.boyuan.issn0449-749x.20230090",
          aiSummary: null,
        },
        {
          id: "p017",
          title: "轧制工艺对800 MPa级高强度调质<b>钢</b>组织性能的影响",
          authors: ["李娜", "孙斌", "徐博", "张青龙"],
          affiliations: ["安阳钢铁集团有限责任公司"],
          keywords: ["高强度调质钢", "轧制工艺", "组织", "性能"],
          funding: "",
          classification: "TG335;TG142.1",
          journal: "金属热处理",
          publishTime: "2022-04-15",
          database: "CNKI",
          impactFactor: 1.1,
          citations: 0,
          downloads: 88,
          isOnlineFirst: false,
          selected: false,
          abstract: "以开发800MPa级高强度调质钢为目的，采用不同的轧制工艺并进行相同的淬火和回火处理，研究了轧制工艺对高强度调质钢组织性能的影响规律。结果表明，试验钢经控制轧制后空冷至室温得到粒状贝氏体及M-A组织，经高温大压下连续轧制后空冷至室温，得到粒状贝氏体和板条贝氏体组织。钢板热处理后均得到高温回火索氏体组织，且两种工艺对钢板的强度影响作用不明显，主要影响其塑韧性。将控制轧制运用到生产实践中，钢板的强塑性得到良好的匹配，各项指标均达到了标准要求。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p018",
          title: "基于机器学习的热轧含Ti高强<b>钢</b>性能预测",
          authors: ["赵江涛", "周正军", "刘斌", "邹航"],
          affiliations: ["武汉钢铁有限公司技术中心", "武汉钢铁有限公司设备管理部"],
          keywords: ["含Ti钢", "性能预测", "机器学习", "屈服强度"],
          funding: "",
          classification: "TG142.1;TP181;TG335.11",
          journal: "塑性工程学报",
          publishTime: "2025-03-28",
          database: "北大核心",
          impactFactor: 1.3,
          citations: 0,
          downloads: 50,
          isOnlineFirst: true,
          selected: false,
          abstract: "通过材料成分和工艺参数对钢的性能进行预测可有效降低生产成本、提高产品质量，因此该方法受到广泛关注。针对含Ti高强钢在生产过程中体现出的性能波动大、生产不稳定问题，基于简单循环单元(simple recurrent unit, SRU)模型，根据真实生产数据，使用机器学习模型预测含Ti高强钢的屈服强度、抗拉强度和延伸率。结果显示SRU模型具有较高的精度：抗拉强度预测值和实际值相对误差在±5%以内的命中率为88.63%,相对误差在±10%以内命中率达到97.80%;屈服强度预测值和实际值相对误差在±5%以内的命中率为94.17%,相对误差在±10%以内的命中率达到99.52%;延伸率预测值和实际值相对误差在±5%以内的命中率为74.50%,相对误差在±10%以内的命中率达到95.15%。该模型可以有效降低含Ti高强钢生产成本，缩短开发周期。该研究为热轧带钢产品力学性能预测等需要考虑多维度及时间序列的问题提供了新的方法。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p019",
          title: "融合物理冶金学与机器学习的组织性能预测及热轧工艺优化",
          authors: ["李鑫", "周晓光", "曹光明", "崔春圆", "吴思炜", "刘振宇"],
          affiliations: ["东北大学轧制技术及连轧自动化国家重点实验室"],
          keywords: ["数字孪生", "机器学习", "数学模型", "组织性能预测", "热轧工艺优化"],
          funding: "国家重点研发计划项目(2021YFB3702404)",
          classification: "TG335.11;TF01;TP181",
          journal: "钢铁",
          publishTime: "2023-03-15",
          database: "北大核心",
          impactFactor: 1.5,
          citations: 1,
          downloads: 130,
          isOnlineFirst: false,
          selected: false,
          abstract: "传统的钢材组织性能预测和工艺优化技术(物理冶金模型和神经网络模型)无法兼顾钢材性能预测的高精度和物理冶金学基本规律，因此，对钢材生产的实际指导作用有限。基于对工业大数据的关联、清洗等处理，将数字孪生技术应用于钢铁材料组织性能预测及热轧工艺优化中。通过对有效工业数据的机器学习，在保证物理冶金学数学模型规律的条件下，实现了力学性能的高精度预测。以轧制力预测为例，介绍了融合物理冶金学与机器学习的预测方法。利用人工智能算法，对生产工艺进行针对性设计，实现了智能化热轧，主要体现在热轧钢材的定制化生产、减量化合金设计、钢种归并、性能稳定性控制等。最后，对组织性能预测及热轧工艺优化领域的成果进行了介绍。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p021",
          title: "板带热轧过程耦合机器学习及生产过程多目标优化",
          authors: ["刘振宇", "周晓光", "曹光明", "吴思炜", "王国栋"],
          affiliations: ["东北大学轧制技术及连轧自动化国家重点实验室"],
          keywords: ["板带", "热轧过程", "耦合机器学习", "工艺逆向优化", "综合质量"],
          funding: "国家十四五重点研发计划项目 (2021YFB3702404); 国家自然科学基金项目 (52104370); 中国博士后科学基金项目 (2022T150205)",
          classification: "TP181;TG335.11",
          journal: "钢铁",
          publishTime: "2023-01-16",
          database: "北大核心",
          impactFactor: 1.5,
          citations: 2,
          downloads: 150,
          isOnlineFirst: false,
          selected: false,
          abstract: "针对板带热轧过程集成化程度极高、工序较多且材料与力学现象强耦合的特点，按常规自动控制方法只能关注局部优化，时常以降低其他性能为代价，成为阻碍热轧板带综合质量提升的主要瓶颈。为解决这一难题，采用人工智能理论的机器学习方法，将物理冶金学理论模型与数据(热轧生产大数据+冶金与材料科学实验数据)有机结合，开发了综合反映热轧板带全流程组织演变、表面氧化及力学性能变化的数字孪生系统。以此为基础，采用多目标智能优化理论和算法，开发出热轧工艺参数全局寻优的逆向优化系统并在实际生产中得到应用，实现了板带热轧过程中氧化铁皮厚度与结构演变、显微组织演变及道次轧制力的在线软测量。结合多目标优化，在提升热轧板带表面质量及其性能稳定性方面在工业生产中效果明显，为综合、全面解决热轧板带组织性能优化、表面质量提升及板形与尺寸精确控制方面存在的关键难题提供了新的技术方案。",
          doi: "10.13228/j.boyuan.issn1003-9996.20220603",
          aiSummary: null,
        },
        {
          id: "p022",
          title: "基于机器学习的热轧带钢力学性能预测模型及应用",
          authors: ["王晓东", "安瑞东"],
          affiliations: ["首钢京唐钢铁联合有限责任公司技术中心", "首钢京唐钢铁联合有限责任公司热轧部"],
          keywords: ["热轧带钢", "力学性能", "预测模型", "机器学习", "随机森林算法"],
          funding: "国家重点研发专项(2017YFB0304100)",
          classification: "TG335.56",
          journal: "塑性工程学报",
          publishTime: "2021-10-25",
          database: "北大核心",
          impactFactor: 1.2,
          citations: 5,
          downloads: 200,
          isOnlineFirst: false,
          selected: false,
          abstract: "以所收集380CL和SPA-H两个钢种的热连轧工业生产大数据为样本,采用多元线性回归、BP神经网络、随机森林与XGBoost这4种机器学习算法建立带钢力学性能预测模型,并对预测结果的偏差进行了比较。结果表明,随机森林算法的预测精度高于其它算法,屈服强度、抗拉强度和伸长率的预测偏差的标准差分别为15 MPa、12 MPa和2.3%。以样本性能均值为基数,满足±3σ标准要求的预测相对误差分别可以达到15%、7%和22%。该算法可以应用于热轧带钢在线性能预测模型中,作为监控、分析带钢力学性能及优化工艺的有效工具。基于随机森林算法开发的热轧带钢力学性能在线预测模型已经在首钢京唐钢铁联合有限责任公司2250热轧生产线上得到实际应用。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p023",
          title: "基于机器学习的热轧轧制力预测",
          authors: ["刘明华", "张强", "刘英华", "王文礼"],
          affiliations: ["西安建筑科技大学冶金工程学院"],
          keywords: ["支持向量回归", "改进的粒子群算法", "主成分分析", "轧制力模型", "机器学习"],
          funding: "",
          classification: "TG335.11",
          journal: "自动化仪表",
          publishTime: "2021-10-21",
          database: "北大核心",
          impactFactor: 0.9,
          citations: 3,
          downloads: 110,
          isOnlineFirst: false,
          selected: false,
          abstract: "针对传统轧制力数学模型预测精度差的问题,基于板带轧制数据和支持向量回归(SVR)模型对轧制力进行预测。采用主成分分析(PCA)技术来降低输入变量的维数,同时提出了改进粒子群优化(IPSO)算法调节惯性权值和加速因子,并采用IPSO算法对SVR模型中的惩罚因子c、核函数参数g和不敏感损失参数ε进行优化,最终建立PCA-IPSO-SVR轧制力预测模型。与PCA-PSO-SVR、PSO-SVR和Grid-SVR模型相比,PCA-IPSO-SVR模型的3种误差指标处于最低水平,且平均绝对百分比误差(MAPE)为4.8153%。仿真结果表明:与常规PSO算法相比,IPSO算法可以避免陷入局部极小值,从而获得模型最优参数和提高模型预测精度;与其他3种模型相比,PCA-IPSO-SVR模型具有较高的预测精度和较好的泛化性能。",
          doi: "10.13330/j.issn.1000-3940.2021.10.036",
          aiSummary: null,
        },
        {
          id: "p024",
          title: "低合金高强度钢低屈强比调控研究进展",
          authors: ["高博", "田齐擎", "朱露", "周世同", "王鑫", "曹燕光", "李昭东"],
          affiliations: ["钢铁研究总院有限公司工程用钢研究院"],
          keywords: ["低合金高强度钢", "屈强比", "多相显微组织", "轧制", "热处理", "机器学习"],
          funding: "国家重点研发计划资助项目 (2022YFB3706401)",
          classification: "TG142.33",
          journal: "轧钢",
          publishTime: "2025-11-28",
          database: "北大核心",
          impactFactor: 1.1,
          citations: 0,
          downloads: 30,
          isOnlineFirst: true,
          selected: false,
          abstract: "低合金高强度钢以其优异的综合性能和成本优势等广泛应用于建筑桥梁、油气输送管线、船舶及海洋平台等领域。屈强比是低合金高强度钢开发应用过程中的关键指标。首先，概述了铁素体钢、珠光体钢、马氏体钢等单相组织钢及含铁素体/奥氏体复相组织钢不同强度水平下的屈强比；不同显微组织钢的屈服强度较高时，屈强比也较高，钢中铁素体或奥氏体相的引入利于其屈强比的降低。随后，讨论了高强度低屈强比钢多相显微组织设计及轧制与热处理工艺控制研究现状。最后，介绍了机器学习和人工智能辅助研究低合金高强度钢力学性能的进展。实现低屈强比、高韧性及高塑性的优异匹配，是低合金高强度钢的重要发展趋势，构建多相、亚稳、多尺度及多形态的显微组织为高强韧低屈强比钢开发提供了有效手段，物理冶金学与数据科学融合正成为实现该类钢显微组织设计的关键路径。",
          doi: "10.13228/j.boyuan.issn1006-9356.20250532",
          aiSummary: null,
        },
        {
          id: "p025",
          title: "基于特征工程与机器学习的8620钢淬透性高效预测",
          authors: ["王斌斌", "朱德鑫", "武森", "李福勇", "黄胜永", "吴宏辉"],
          affiliations: ["北京科技大学碳中和研究院", "河钢集团石家庄钢铁有限责任公司"],
          keywords: ["8620钢", "淬透性", "机器学习", "特征工程", "SHAP分析"],
          funding: "国家自然科学基金资助项目(52474397); 河钢集团重点科技项目计划 (HG2023235)",
          classification: "TG142.1;TP181",
          journal: "工程科学学报",
          publishTime: "2025-10-27",
          database: "北大核心",
          impactFactor: 1.6,
          citations: 0,
          downloads: 60,
          isOnlineFirst: true,
          selected: false,
          abstract: "8620钢是重要的机械用钢，常用于传递较大动力、承受较大载荷的齿轮，应用于运输、起重、机车牵引及风力发电等重要领域。淬透性是衡量钢铁材料在热处理过程中硬度分布均匀性的重要指标，直接影响材料的力学性能和使用寿命，在齿轮钢的生产和应用中尤为重要，传统的淬透性评估方法主要依赖于Jominy端淬试验，由于试验流程复杂、耗时，存在工作量大、成本高等问题。本研究基于8620钢产线数据，结合机器学习与特征工程技术，采用SHAP方法以及最优子集法筛选关键特征变量，使用7种不同的机器学习算法构建淬透性预测模型，结合十折交叉验证方法系统评估模型性能。对比分析发现，XGBoost模型在原始特征集上的表现最佳(决定系数R²=0.894，均方根误差RMSE=0.820 HRC，±2 HRC内的命中率为94.19%)，经特征筛选后RF模型仍保持较高精度(R²=0.866，RMSE=0.928 HRC，±2 HRC内的命中率为93.66%)，同时计算效率提高33%，实现8620钢Jominy端淬试样淬火端7.9 mm处硬度值（J7.9值）的低维高精度预测，为8620钢淬透性预测提供了新的方法。",
          doi: "",
          aiSummary: null,
        },
        {
          id: "p026",
          title: "Many-objective optimization of hot-rolling process of steel: A hybrid approach",
          authors: ["P. Mittal", "I. Mohanty", "A. Malik", "K. Mitra"],
          affiliations: ["Tata Steel Research & Development", "Indian Institute of Technology"],
          keywords: ["Many-objective optimization", "Hot-rolling process", "Hybrid approach", "MOEA/DD", "Normalized Normal Constraint (NNC)", "Mechanical properties"],
          funding: "",
          classification: "TG335.11",
          journal: "Materials and Manufacturing Processes",
          publishTime: "2020-01-01",
          database: "SCI",
          impactFactor: 4.5,
          citations: 15,
          downloads: 350,
          isOnlineFirst: false,
          selected: false,
          abstract: "In this study, many-objective optimization is carried out in search of combinations of process and chemistry parameters that can lead to simultaneous maximization of three conflicting mechanical properties of hot-rolled steel process. A novel approach combining evolutionary (MOEA/DD) and classical (Normalized Normal Constraint, NNC) algorithms has been proposed to perform the optimization. Through this hybrid approach, the known ability of evolutionary optimizers to escape a locally optimal basin is amalgamated with the strong local search ability of classical optimizers to quickly find better solutions. The efficacy of the proposed approach has been demonstrated using realistic industrial case studies as compared to the optimizers considered alone. Further, mechanical properties and the processing parameters corresponding to multiple Pareto optimal solutions have been correlated for identifying operators’ rules to run the plant in near optimal fashion.",
          doi: "10.1080/10426914.2019.1655157",
          aiSummary: null,
        },
        {
          id: "p027",
          title: "Explainable machine learning for predicting mechanical properties of hot-rolled steel pipe",
          authors: ["Jing-dong Li", "You-zhao Sun", "Xiao-chen Wang", "Quan Yang", "Hao-tang Qie"],
          affiliations: ["National Engineering Research Center of Flat Rolling Equipment", "University of Science and Technology Beijing", "Chengde Jianlong Special Steel Co., Ltd."],
          keywords: ["Hot-rolled steel pipe", "Mechanical properties", "Adaptive bandwidth kernel density estimation (ABKDE)", "Long short-term memory (LSTM)", "Shapley additive explanations (SHAP)"],
          funding: "",
          classification: "TG335.7",
          journal: "Journal of Iron and Steel Research International",
          publishTime: "2025-01-01",
          database: "SCI",
          impactFactor: 2.5,
          citations: 2,
          downloads: 80,
          isOnlineFirst: true,
          selected: false,
          abstract: "Mechanical properties are critical to the quality of hot-rolled steel pipe products. Accurately understanding the relationship between rolling parameters and mechanical properties is crucial for effective prediction and control. To address this, an industrial big data platform was developed to collect and process multi-source heterogeneous data from the entire production process, providing a complete dataset for mechanical property prediction. The adaptive bandwidth kernel density estimation (ABKDE) method was proposed to adjust bandwidth dynamically based on data density. Combining long short-term memory neural networks with ABKDE offers robust prediction interval capabilities for mechanical properties. The proposed method was deployed in a large-scale steel plant, which demonstrated superior prediction interval performance compared to lower upper bound estimation, mean variance estimation, and extreme learning machine-adaptive bandwidth kernel density estimation, achieving a prediction interval normalized average width of 0.37, a prediction interval coverage probability of 0.94, and the lowest coverage width-based criterion of 1.35. Notably, shapley additive explanations-based explanations significantly improved the proposed model’s credibility by providing a clear analysis of feature impacts.",
          doi: "10.1007/s42243-024-01431-y",
          aiSummary: null,
        },
        {
          id: "p028",
          title: "Prediction Model of Yield Strength of V–N Steel Hot-rolled Plate Based on Machine Learning Algorithm",
          authors: ["Z. Shi", "L. Du", "X. He", "X. Gao", "H. Wu", "Y. Liu"],
          affiliations: ["Northeastern University", "The State Key Laboratory of Rolling and Automation"],
          keywords: ["V–N steel hot-rolled plate", "Mechanical properties prediction", "Machine learning", "Bayesian optimization", "XGBoost", "Yield strength"],
          funding: "",
          classification: "TG335.5",
          journal: "JOM",
          publishTime: "2023-05-01",
          database: "SCI",
          impactFactor: 2.6,
          citations: 8,
          downloads: 120,
          isOnlineFirst: false,
          selected: false,
          abstract: "Mechanical properties are an essential standard for V–N steel hot-rolled plates used in steel structures such as ship hulls, paint pipelines and offshore platforms. To solve the problems of low production efficiency and low applicability of the traditional physical metallurgy (PM) model, this study proposed an adequate model, namely eXtreme Gradient Boosting based on Bayesian optimization (BO-XGBoost). First, composition-process-yield strength data of V–N steel hot-rolled plate with steel grade Q550D were collected, and K nearest neighbor (KNN), support vector machine (SVR), multi-layer perception (MLP), random forest regression (RFR), gradient boosting regression (GBR) and XGBoost machine learning (ML) models were established using preprocessed data sets. Then, the Bayesian optimization method was used to optimize the hyperparameters of the RFR and XGBoost models with better performance. Therefore, the mechanical properties prediction model was established, and the impact of feature processing and PM parameters on the model was discussed. The results show that the BO-XGBoost model can effectively predict the mechanical properties of high-dimensional industrial big data and has excellent generalization ability (testing set Er = 93.52%, MAE = 13.56 MPa, RMSE = 20.19 MPa), which is suitable for large-scale and industrial production of V–N steel hot-rolled plate.",
          doi: "10.1007/s11837-023-05773-y",
          aiSummary: null,
        },
        {
          id: "p029",
          title: "Prediction and analysis of mechanical properties of hot-rolled strip steel based on an interpretable machine learning",
          authors: ["X. Wang", "X. Li", "H. Yuan", "N. Zhou", "H. Wang", "W. Zhang", "Y. Ji"],
          affiliations: ["University of Science and Technology Beijing"],
          keywords: ["Mechanical properties", "Hot-rolled strip steel", "Feature engineering", "Machine learning", "Improved seagull optimization algorithm", "XGBoost", "SHAP"],
          funding: "",
          classification: "TG335.5",
          journal: "Materials Today Communications",
          publishTime: "2024-06-01",
          database: "SCI",
          impactFactor: 3.8,
          citations: 1,
          downloads: 45,
          isOnlineFirst: false,
          selected: false,
          abstract: "Establishing a low-cost, high-precision predictive model for mechanical properties is crucial for enhancing the properties of steel. Due to the complexity of the steel production process, traditional mechanistic models struggle to efficiently and accurately describe the relationships among alloy elements, processes, and properties. In response to this, the paper introduces a high-precision framework for predicting and optimizing mechanical properties through feature engineering and machine learning models. Firstly, an effective dimension reduction of features is achieved through a weighted fusion heterogeneous feature selection strategy, thereby identifying the optimal model input features. Subsequently, an improved seagull optimization algorithm is utilized to optimize the hyperparameters of Extreme Gradient Boosting, further enhancing the predictive accuracy of the model. Moreover, based on the Shapley Additive Explanation method, a quantitative analysis of the model's predictive outcomes is conducted, elucidating the impacts of alloy elements and processes on mechanical properties, consistent with established principles of physical metallurgy. The proposed framework not only enables precise prediction of mechanical properties in steel but also provides theoretical guidance and technical support for process optimization design and the development of new steel grades.",
          doi: "10.1016/j.mtcomm.2024.109997",
          aiSummary: null,
        },
        {
          id: "p030",
          title: "Industrial big data-driven mechanical performance prediction for hot-rolling steel using lower upper bound estimation method",
          authors: ["Gongzhuang Peng", "Yinliang Cheng", "Yufei Zhang"],
          affiliations: ["Central South University"],
          keywords: ["Industrial big data", "Mechanical performance prediction", "Lower upper bound estimation (LUBE)", "Broad learning system (BLS)", "SLISEMAP"],
          funding: "",
          classification: "TG335.11",
          journal: "Journal of Manufacturing Systems",
          publishTime: "2022-10-01",
          database: "SCI",
          impactFactor: 8.6,
          citations: 25,
          downloads: 500,
          isOnlineFirst: false,
          selected: false,
          abstract: "Industrial big data technology has become one of the important driving forces to intelligent manufacturing in the steel industry. In this study, the characteristics of data in steel production are analyzed and an industrial big data platform for steeling process is developed to extract the quality-related parameters. A data-driven approach to construct prediction intervals (PIs) of mechanical performances for hot-rolling strips is proposed to represent the uncertainty and reliability of the prediction results. The proposed method employs a new manifold visualization method, SLISEMAP, to reduce the feature dimensions with interpretability, utilizes lower upper bound estimation (LUBE) method to obtain the PIs, in which the broad learning system (BLS) is used as the basic training network model and the artificial bee colony (ABC) algorithm is applied to optimize the weighting parameters of BLS under the LUBE framework. A hot-rolling steel coil dataset consisting of 39 variables and 1335 coil samples is used to validate the proposed method. Two Delta-based approaches, namely back propagation neural network (BPNN) and extreme learning machine (ELM); and three LUBE-based approaches, namely ABC-BPNN, ABC-ELM, and ABC-support vector regression (SVR) are compared with the proposed method. Results show that the proposed ABC-BLS in LUBE is effective and efficient in constructing the PIs with a higher coverage probability and a narrower interval width.",
          doi: "10.1016/j.jmsy.2022.08.014",
          aiSummary: null,
        },
        {
          id: "p031",
          title: "Prediction model of mechanical properties of hot-rolled strip based on improved feature selection method",
          authors: ["Xiaochen Wang", "Jingdong Li", "Fengxia Li"],
          affiliations: ["University of Science and Technology Beijing"],
          keywords: ["Heterogeneous feature selection", "Seagull optimization algorithm", "XGBoost", "SHAP", "Mechanical properties"],
          funding: "",
          classification: "TG335.11",
          journal: "Materials Today Communications",
          publishTime: "2024-08-01",
          database: "SCI",
          impactFactor: 3.8,
          citations: 12,
          downloads: 210,
          isOnlineFirst: false,
          selected: false,
          abstract: "Establishing a low-cost, high-precision predictive model for mechanical properties is crucial for enhancing the properties of steel. Due to the complexity of the steel production process, traditional mechanistic models struggle to efficiently and accurately describe the relationships among alloy elements, processes, and properties. In response to this, the paper introduces a high-precision framework for predicting and optimizing mechanical properties through feature engineering and machine learning models. Firstly, an effective dimension reduction of features is achieved through a weighted fusion heterogeneous feature selection strategy, thereby identifying the optimal model input features. Subsequently, an improved seagull optimization algorithm is utilized to optimize the hyperparameters of Extreme Gradient Boosting, further enhancing the predictive accuracy of the model. Moreover, based on the Shapley Additive Explanation method, a quantitative analysis of the model's predictive outcomes is conducted, elucidating the impacts of alloy elements and processes on mechanical properties, consistent with established principles of physical metallurgy. The proposed framework not only enables precise prediction of mechanical properties in steel but also provides theoretical guidance and technical support for process optimization design and the development of new steel grades.",
          doi: "10.1016/j.mtcomm.2024.109997",
          aiSummary: null,
        },
        {
          id: "p032",
          title: "Interpretable machine learning modeling of alloy composition-process-property relationships based on industrial big data in hot strip rolling",
          authors: ["Jingdong Li", "Xiaochen Wang", "Fengxia Li", "Yamin Sun", "Youzhao Sun"],
          affiliations: ["University of Science and Technology Beijing"],
          keywords: ["Interpretable machine learning", "Industrial big data", "Hot strip rolling", "Composition-process-property relationship", "Light gradient boosting machine"],
          funding: "",
          classification: "TG335.11",
          journal: "Journal of Manufacturing Processes",
          publishTime: "2024-06-01",
          database: "SCI",
          impactFactor: 6.2,
          citations: 18,
          downloads: 320,
          isOnlineFirst: false,
          selected: false,
          abstract: "Accurate mapping of the composition, process, and property relationship is essential for online predicting and controlling mechanical properties in hot-rolled alloy steel. However, this remains a challenge due to persistent data silos in hot strip rolling (HSR) and the limited interpretability of “black box” machine learning (ML) models in capturing complex multivariable interactions. This study developed a four-layer industrial digital twin platform to integrate multisource heterogeneous data into a unified dataset, including composition, process parameters and properties. A dataset reconstruction strategy was introduced to address the challenges posed by large-scale, nonlinear, and noise-prone data. Based on the reconstructed inputs, interpretable ML models were established to characterize the underlying composition-process-property relationships accurately. The light gradient boosting machine (LGBM) model, optimized using particle swarm optimization, achieved superior performance with an R2 of 0.80 and a mean absolute error of 10.02 MPa on the test set. Shapley additive explanations and partial dependence plot analyses further revealed the combined effects of alloying elements, rolling temperature, and deformation on mechanical behavior. The proposed framework was successfully implemented on a 1422 mm HSR production line, providing real-time guidance for alloy design and reducing reliance on manual sampling.",
          doi: "10.1016/j.jmapro.2024.100101",
          aiSummary: null,
        },
        {
          id: "p033",
          title: "Composition design and optimization of Fe–C–Mn–Al steel based on machine learning",
          authors: ["Feng Zhao", "W. Liang"],
          affiliations: ["Chengdu University"],
          keywords: ["Machine learning", "Fe-C-Mn-Al steel", "Composition design", "Random forest regression", "Mechanical properties", "Ultimate tensile strength"],
          funding: "",
          classification: "TG142.1",
          journal: "Physical Chemistry Chemical Physics",
          publishTime: "2024-02-15",
          database: "SCI",
          impactFactor: 3.3,
          citations: 8,
          downloads: 150,
          isOnlineFirst: false,
          selected: false,
          abstract: "The purpose of this study is to explore the composition space of Fe–C–Mn–Al steel using machine learning in order to identify materials with high-strength mechanical properties. A dataset of 580 steel samples was collected from the literature, each containing information on elemental composition, heat treatment processes, specimen dimensions, and mechanical properties (ultimate tensile strength and total elongation). Eight common machine learning models were constructed to predict the ultimate tensile strength (UTS) and total elongation (TE) of the steel. It was observed that the random forest regression (RFR) model, when trained, demonstrated superior overall performance in predicting UTS, with an average absolute error of approximately 90 MPa, and TE, with an average absolute error of about 7.9%. Validation of the model using eight sets of data that were not part of the dataset revealed that the predictions were in close agreement with experimental results, indicating the strong predictive capability of the RFR model. Subsequently, the trained RFR model was used to explore the composition space of Fe–C–Mn–Al steel, identifying the top fifty combinations of elemental compositions and heat treatment parameters, all of which manifest high ultimate tensile strength (UTS).",
          doi: "10.1039/D3CP05453E",
          aiSummary: null,
        },
        {
          id: "p034",
          title: "Design of high strength medium-Mn steel using machine learning",
          authors: ["J-Y Lee", "M. Kim", "Y-K Lee"],
          affiliations: ["Yonsei University"],
          keywords: ["Medium-Mn steel", "Machine learning", "Boosted decision tree regression", "High strength", "Composition design"],
          funding: "",
          classification: "TG142.1",
          journal: "Materials Science and Engineering: A",
          publishTime: "2022-03-01",
          database: "SCI",
          impactFactor: 5.2,
          citations: 45,
          downloads: 600,
          isOnlineFirst: false,
          selected: false,
          abstract: "Based on collected datasets of tensile properties of medium-Mn steels, the boosted decision tree regression (BD) model showed the best accuracy for predicting both UTS and TE with no over-fitting issue. After hyper-parameter tuning, the mean absolute errors (MAE) of the UTS and TE prediction models were only ∼16 MPa and ∼4.9%, respectively. Optimal chemical composition and manufacturing process for medium-Mn steel were designed for high UTS by adjusting the features exhibiting the high PFI. The candidate steels were fabricated according to chemical compositions and fabrication process conditions designed by the ML model, and their tensile properties were experimentally measured and compared to those of predicted counterparts. A total of 1075 datasets on the tensile properties of medium-Mn steels were collected from 523 research papers published from January of 2012 to July of 2021. Each dataset contains information (i.e., features) on 1) chemical composition; Fe, Mn, C, Al, Si, Cr, Ti, Ni, Mo, Nb, B, V, P, S, and N, 2) manufacturing process conditions, and 3) tensile test conditions; gauge length, gauge width, thickness, and strain rate.",
          doi: "10.1016/j.msea.2022.142856",
          aiSummary: null,
        },
        {
          id: "p035",
          title: "Tensile property prediction by feature engineering guided machine learning in reduced activation ferritic/martensitic steels",
          authors: ["C. Wang", "C. Shen", "Q. Cui", "C. Zhang", "W. Xu"],
          affiliations: ["Chinese Academy of Sciences"],
          keywords: ["Reduced activation ferritic/martensitic steels", "Machine learning", "Tensile property prediction", "Feature engineering", "Random forests"],
          funding: "",
          classification: "TG142.2",
          journal: "Journal of Nuclear Materials",
          publishTime: "2019-09-01",
          database: "SCI",
          impactFactor: 2.8,
          citations: 30,
          downloads: 400,
          isOnlineFirst: false,
          selected: false,
          abstract: "Reduced activation ferritic/martensitic (RAFM) steels for fusion reactor structural applications have been focused and developed for several decades because of their inherently excellent properties, such as strength, thermal conductivity, and irradiation resistance, compared with those of austenitic stainless steels. As a structural metal material, tensile properties are also the basic factors, which have high priority during the design and service evaluation process for RAFM steels. In this paper, a machine learning modeling framework, which included the database, feature engineering, model selection and training, was established and applied to predict the tensile properties of RAFM steels. Based on the database, feature engineering guided random forests regressors were trained and used to predict the tensile properties of RAFM steels, including yield strength and total elongation. The main points of this paper were as follows: A machine learning modeling framework, which included the database, feature engineering, model selection and training, was established and used to predict the tensile properties of RAFM steels.",
          doi: "10.1016/j.jnucmat.2019.06.035",
          aiSummary: null,
        },
        {
          id: "p036",
          title: "Online prediction of mechanical properties of hot rolled steel plate using machine learning",
          authors: ["Qian Xie", "Manu Suvarna", "Jiali Li", "Xinzhe Zhu", "Jiajia Cai", "Xiaonan Wang"],
          affiliations: ["National University of Singapore"],
          keywords: ["Machine learning", "Deep neural network", "Mechanical properties", "Hot rolled steel plate", "Online prediction", "Physical metallurgy"],
          funding: "",
          classification: "TG335.5",
          journal: "Materials & Design",
          publishTime: "2021-01-01",
          database: "SCI",
          impactFactor: 7.9,
          citations: 45,
          downloads: 600,
          isOnlineFirst: false,
          selected: false,
          abstract: "In industrial steel plate production, process parameters and steel grade composition significantly influence the microstructure and mechanical properties of the steel produced. But determining the exact relationship between process parameters and mechanical properties is a challenging process. This work aimed to devise a deep learning model, to predict mechanical properties of industrial steel plate including yield strength (YS), ultimate tensile strength (UTS), elongation (EL), and impact energy (Akv); based on the process parameters as well as composition of raw steel, and apply it online to a real steel manufacturing plant. An optimal deep neural network (DNN) model was formulated with 27 inputs parameters, 2 hidden layers each having 200 nodes and 4 output parameters (27 × 200 × 200 × 4) with an initial learning rate 0.0001, using Adam optimizer and subjected to Z pre-processing method, to yield an accurate model with R2 = 0.907. The tuned DNN model, had a root mean square error of 21.06 MPa, 16.67 MPa, 2.36%, and 39.33 J, and root mean square percentage error of 4.7%, 2.9%, 7.7%, and 16.2%, for YS, UTS, EL and Akv respectively. Through comparative analysis, it was found that the accuracy of DNN model was higher than other classic machine learning algorithms. To interpret the model assumptions and findings, several local linear models were devised and analyzed to establish the link between process parameters and mechanical properties. Finally the tuned DNN model was deployed in the real-steel plant for online monitoring and control of steel mechanical properties, and to guide the production of targeted steel plates with tailored mechanical properties.",
          doi: "10.1016/j.matdes.2020.109201",
          aiSummary: null,
        },
      ];

      this.allPapers = mockPapers;
      this.filteredPapers = mockPapers;
    },
    handleSearch() {
      if (!this.searchKeyword) {
        this.filteredPapers = this.allPapers;
        return;
      }
      const keyword = this.searchKeyword.replace(/<[^>]+>/g, "");
      this.filteredPapers = this.allPapers.filter((p) =>
        p.title.includes(keyword)
      );
    },
    handleSort(type) {
      this.sortOrder = type;
      // 模拟排序
      if (type === 'citations') {
        this.filteredPapers.sort((a, b) => b.citations - a.citations);
      } else if (type === 'downloads') {
        this.filteredPapers.sort((a, b) => b.downloads - a.downloads);
      } else if (type === 'date') {
        this.filteredPapers.sort((a, b) => new Date(b.publishTime) - new Date(a.publishTime));
      } else {
        this.filteredPapers.sort((a, b) => a.id.localeCompare(b.id));
      }
    },
    toggleFilter(index) {
      this.filterDimensions[index].isOpen = !this.filterDimensions[index].isOpen;
    },
    resetFilters() {
      this.filterDimensions.forEach((dim) => (dim.selected = []));
      this.handleSearch();
    },
    removeFilter(tag) {
      const dim = this.filterDimensions.find(d => d.title === tag.type);
      if (dim) {
        dim.selected = dim.selected.filter(item => item !== tag.label);
      }
    },
    handleSelectionChange(val) {
      const selected = this.paginatedPapers.filter(p => p.selected);
      this.selectedCount = selected.length;
      this.isAllSelected = selected.length === this.paginatedPapers.length && selected.length > 0;
      this.isIndeterminate = selected.length > 0 && selected.length < this.paginatedPapers.length;
    },
    toggleSelectAll(val) {
      this.paginatedPapers.forEach(p => p.selected = val);
      this.selectedCount = val ? this.paginatedPapers.length : 0;
      this.isIndeterminate = false;
    },
    handleCurrentChange(val) {
      this.currentPage = val;
      this.isAllSelected = false;
      this.selectedCount = 0;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    viewPaperDetail(paper) {
      this.selectedPaper = paper;
    },
    generateSummary(id) {
      this.isSummarizing = true;
      setTimeout(() => {
        this.isSummarizing = false;
        if (this.selectedPaper) {
          this.$set(this.selectedPaper, "aiSummary", {
            chemicalComposition: ["Fe-C-Mn-Si", "微量 Nb, V"],
            processingMethod: ["控轧控冷", "两阶段热处理"],
            intrinsicProperties: ["高强韧性匹配", "良好的焊接性"],
            confidence: 0.88,
          });
        }
      }, 1500);
    },
    highlightKeyword(text) {
      // In a real app, we would replace the searchKeyword with <b style="color:red">keyword</b>
      // Here we trust the mock data already has <b> tags for "钢" or similar
      return text.replace(/<b>/g, '<b style="color:#cc0000">');
    },
    truncateAbstract(text) {
      return text.length > 140 ? text.substring(0, 140) + "..." : text;
    },
    getDbType(db) {
      if (db === 'SCI') return 'danger';
      if (db === 'EI') return 'success';
      if (db === 'CSCD') return 'warning';
      if (db === '北大核心') return 'primary';
      return 'info';
    },
    ...mapActions(['setVersion']),
    handleVersionCommand(command) {
      this.setVersion(command);
      this.$message.success(`已切换至：${this.currentVersionLabel}`);
    }
  },
};
</script>

<style scoped>
.paper-search-analysis {
  min-height: 100vh;
  background-color: #f5f6f8; /* CNKI gray background */
  font-family: "Arial", "Microsoft YaHei", sans-serif;
  color: #333;
  display: flex;
  flex-direction: column;
}

.permission-denied-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f2f5;
  min-height: calc(100vh - 64px);
}
.permission-content {
  text-align: center;
  background: white;
  padding: 40px 60px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  max-width: 500px;
}
.permission-icon {
  font-size: 64px;
  color: #faad14;
  margin-bottom: 24px;
}
.permission-content h2 {
  font-size: 24px;
  margin-bottom: 16px;
  color: #333;
}
.permission-content p {
  color: #666;
  margin-bottom: 12px;
  line-height: 1.6;
}
.upgrade-btn {
  margin-top: 24px;
  padding: 12px 36px;
  font-size: 16px;
}

/* Header */
.main-header {
  background: linear-gradient(90deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%); /* Deep blue-black */
  border-bottom: 1px solid rgba(56, 189, 248, 0.3); /* Subtle cyan border */
  position: sticky;
  top: 0;
  z-index: 1000;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}
.header-content {
  max-width: 1800px;
  margin: 0 auto;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}
.logo-wrapper {
  display: flex;
  align-items: center;
  cursor: pointer;
}
.logo-icon {
  font-size: 28px;
  color: #00e5ff; /* Cyan accent */
  margin-right: 12px;
  text-shadow: 0 0 10px rgba(0, 229, 255, 0.5);
}
.logo-text {
  font-size: 22px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 1px;
}
.custom-menu.el-menu {
  border: none;
  background: transparent;
}
.custom-menu .el-menu-item {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.75);
  height: 64px;
  line-height: 64px;
  font-weight: 500;
  transition: all 0.3s;
}
.custom-menu .el-menu-item:hover {
  color: #ffffff !important;
  background-color: rgba(255, 255, 255, 0.1) !important;
}
.custom-menu .el-menu-item.is-active {
  color: #ffffff !important;
  font-weight: 700;
  border-bottom: 3px solid #00e5ff !important;
  background: rgba(255, 255, 255, 0.05);
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}
.user-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}
.action-icon {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  transition: color 0.2s;
}
.action-icon:hover {
  color: #ffffff;
}
.user-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 12px;
  border-radius: 20px;
  transition: background 0.2s;
}
.user-profile:hover {
  background: rgba(255, 255, 255, 0.1);
}
.user-name {
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
}
.user-avatar {
  border: 2px solid rgba(255, 255, 255, 0.3);
}

/* Search Header Section */
.search-header-section {
  position: relative;
  padding: 30px 0 20px;
  margin-bottom: 20px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}
.search-bg-pattern {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: radial-gradient(#e2e8f0 1px, transparent 1px);
  background-size: 20px 20px;
  opacity: 0.5;
  z-index: 0;
}
.search-container {
  max-width: 1800px;
  margin: 0;
  padding: 0 5px;
  position: relative;
  z-index: 1;
}
.search-box-card {
  /* background: rgba(255, 255, 255, 0.9); */
  /* backdrop-filter: blur(4px); */
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.search-tabs {
  display: flex;
  gap: 40px;
  margin-bottom: 20px;
  width: 100%;
  max-width: 800px;
  justify-content: center;
}
.input-wrapper {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  justify-content: center;
}
.search-bar-group {
  display: flex;
  align-items: center;
  width: 100%;
  max-width: 800px;
}
/* Custom Input Styles */
.main-search-input-custom {
  flex: 1;
}
.main-search-input-custom ::v-deep .el-input__inner {
  height: 50px; /* Slightly taller for grandeur */
  line-height: 50px;
  border-radius: 4px 0 0 4px; /* Rounded left */
  border: 2px solid #1e50a2;
  border-right: none; /* Merge with button */
  font-size: 16px;
  box-shadow: 0 4px 12px rgba(30, 80, 162, 0.1);
  transition: all 0.3s;
}
.main-search-input-custom ::v-deep .el-input__inner:focus {
  box-shadow: 0 4px 16px rgba(30, 80, 162, 0.2);
  z-index: 1;
}

/* Custom Button Styles */
.search-btn-custom {
  height: 50px;
  padding: 0 32px;
  background: linear-gradient(90deg, #1e50a2 0%, #2563eb 100%);
  color: #fff;
  font-size: 16px;
  font-weight: bold;
  border: none;
  border-radius: 0 4px 4px 0; /* Rounded right */
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(30, 80, 162, 0.2);
  transition: all 0.3s;
}
.search-btn-custom:hover {
  background: linear-gradient(90deg, #164085 0%, #1d4ed8 100%);
  box-shadow: 0 6px 16px rgba(30, 80, 162, 0.3);
  transform: translateY(-1px);
}
.search-btn-custom i {
  margin-right: 6px;
}
.adv-search-link {
  color: #1e50a2;
  font-size: 14px;
  cursor: pointer;
  font-weight: 500;
  transition: color 0.2s;
  white-space: nowrap;
}
.adv-search-link:hover {
  color: #2563eb;
  text-decoration: underline;
}
.search-tabs span {
  font-size: 16px;
  color: #64748b;
  cursor: pointer;
  font-weight: 600;
  padding-bottom: 8px;
  border-bottom: 3px solid transparent;
  transition: all 0.3s ease;
}
.search-tabs span:hover {
  color: #1e50a2;
}
.search-tabs span.active {
  color: #1e50a2; /* CNKI Blue */
  border-bottom-color: #00e5ff; /* Cyan accent to match header */
}
.hot-searches {
  margin-top: 12px;
  font-size: 13px;
  color: #666;
  width: 100%;
  max-width: 800px;
  display: flex;
  justify-content: center;
  align-items: center;
}
.hot-tag {
  margin-left: 12px;
  cursor: pointer;
  color: #666;
}
.hot-tag:hover {
  color: #1e50a2;
  text-decoration: underline;
}

/* Main Layout */
.main-content-wrapper {
  flex: 1;
  max-width: 1800px;
  margin: 0;
  width: 100%;
  padding: 0 5px 40px;
}
.layout-container {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

/* Sidebar Filter (CNKI Style) */
.sidebar-filter-cnki {
  width: 240px;
  flex-shrink: 0;
  background: #fff;
  border: none;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  overflow: hidden;
}
.sidebar-filter-cnki .filter-header {
  background: linear-gradient(135deg, #1e50a2 0%, #3b82f6 100%);
  padding: 15px 20px;
  font-weight: 600;
  font-size: 16px;
  border-bottom: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #fff;
}
.sidebar-filter-cnki .filter-header i {
  color: #fff;
}
.filter-group-cnki {
  border-bottom: 1px solid #f0f2f5;
}
.filter-group-cnki .group-title {
  padding: 12px 20px;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  transition: all 0.3s;
}
.filter-group-cnki .group-title:hover {
  background: #f8fafc;
  color: #1e50a2;
}
.filter-group-cnki .title-text {
  border-left: 4px solid #1e50a2;
  padding-left: 10px;
}
.filter-item-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0;
  padding: 8px 20px;
  cursor: pointer;
  transition: background 0.2s;
}
.filter-item-row:hover {
  background-color: #f0f7ff;
}
.filter-item-row:last-child {
  margin-bottom: 5px;
}
.cb-label {
  font-size: 13px;
  color: #4b5563;
}
.cb-count {
  font-size: 12px;
  color: #64748b;
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
}

/* Result List Area */
.result-list-area {
  flex: 1;
  background: #fff;
  padding: 0;
  border: 1px solid #e0e0e0;
}

/* CNKI Toolbar */
.cnki-toolbar {
  padding: 10px 20px;
  background: #f8f9fa;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 15px;
  font-size: 13px;
}
.selected-info {
  color: #666;
}
.batch-btn {
  padding: 5px 10px;
}
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 15px;
  font-size: 13px;
}
.sort-label {
  color: #666;
}
.sort-item {
  cursor: pointer;
  color: #333;
}
.sort-item.active {
  color: #1e50a2;
  font-weight: bold;
}
.total-count {
  margin-left: 10px;
  color: #666;
}
.total-count .num {
  color: #1e50a2;
  font-weight: bold;
}
.view-switch i {
  font-size: 16px;
  margin-left: 5px;
  color: #999;
  cursor: pointer;
}
.view-switch i.active {
  color: #1e50a2;
}

/* CNKI Table Header */
.cnki-table-header {
  display: flex;
  background: #f0f2f5;
  padding: 10px 20px;
  font-size: 13px;
  font-weight: bold;
  color: #666;
  border-bottom: 1px solid #e0e0e0;
}

/* CNKI Row Style */
.cnki-row {
  display: flex;
  padding: 12px 20px;
  border-bottom: 1px solid #f0f0f0;
  align-items: center;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  background: #fff;
}
.cnki-row:hover {
  background: #f0f7ff; /* Light blue hover */
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  z-index: 1;
  position: relative;
}
.cnki-row.selected {
  background: #e6f7ff;
}
.db-tag {
  font-weight: bold;
  border: none;
  min-width: 45px;
  text-align: center;
}
.op-icon {
  font-size: 16px;
  color: #909399;
  cursor: pointer;
  transition: color 0.2s, transform 0.2s;
  padding: 4px;
  border-radius: 4px;
}
.op-icon:hover {
  background-color: rgba(0,0,0,0.05);
  transform: scale(1.1);
}
.icon-download:hover { color: #1e50a2; }
.icon-star:hover { color: #f59e0b; }
.icon-share:hover { color: #10b981; }

.ai-tag {
  cursor: pointer;
  transition: all 0.2s;
  background: linear-gradient(135deg, #1e50a2 0%, #3b82f6 100%);
  border: none;
}
.ai-tag:hover {
  opacity: 0.9;
  transform: scale(1.05);
  box-shadow: 0 2px 5px rgba(30, 80, 162, 0.3);
}
.stat-num {
  font-family: 'Roboto', sans-serif;
  color: #606266;
}
.stat-num.highlight {
  color: #1e50a2;
  font-weight: bold;
}
.search-btn {
  background: linear-gradient(to right, #1e50a2, #2563eb) !important; /* Gradient button */
  color: #fff !important;
  border-radius: 0 !important;
  height: 42px;
  padding: 0 24px !important;
  font-size: 15px;
  font-weight: bold;
  border: none !important;
  box-shadow: 0 2px 4px rgba(30, 80, 162, 0.2);
  transition: all 0.3s;
}
.search-btn:hover {
  box-shadow: 0 4px 8px rgba(30, 80, 162, 0.4);
  transform: translateY(-1px);
}

/* Column Widths */
.col-check { width: 60px; display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.col-title { flex: 1; min-width: 0; padding-right: 20px; display: flex; align-items: center; gap: 8px; }
.col-author { width: 150px; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #666; }
.col-source { width: 120px; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #666; }
.col-date { width: 100px; flex-shrink: 0; color: #666; text-align: center; }
.col-db { width: 80px; flex-shrink: 0; color: #666; text-align: center; }
.col-stat { width: 60px; flex-shrink: 0; color: #666; text-align: center; }
.col-ops { width: 120px; flex-shrink: 0; display: flex; gap: 8px; justify-content: center; }

.row-index {
  color: #999;
}
.title-link {
  color: #333;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
  max-width: 100%;
}
.title-link:hover {
  color: #1e50a2;
  text-decoration: underline;
}
.net-tag {
  background: #fff0e6;
  color: #f07c00;
  border-color: #ffcd99;
  height: 20px;
  line-height: 18px;
  padding: 0 4px;
  font-size: 12px;
}
.op-icon {
  font-size: 16px;
  color: #1e50a2;
  cursor: pointer;
  opacity: 0.7;
}
.op-icon:hover {
  opacity: 1;
}
.ai-tag {
  cursor: pointer;
  background: #e6f0ff;
  border-color: #b3d1ff;
  color: #1e50a2;
}

/* Pagination */
.pagination-wrapper {
  margin-top: 20px;
  margin-bottom: 20px;
  display: flex;
  justify-content: flex-end;
  padding-right: 20px;
}

/* Paper Detail overrides */
.paper-detail-view {
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  padding: 32px;
  min-height: 800px;
}
.back-nav {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f1f5f9;
}
.detail-layout {
  display: flex;
  gap: 40px;
}
.detail-main {
  flex: 1;
}
.detail-sidebar {
  width: 280px;
  flex-shrink: 0;
}
.detail-header {
  margin-bottom: 24px;
}
.detail-badges {
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.doi-text {
  font-size: 13px;
  color: #94a3b8;
  font-family: monospace;
}
.detail-title {
  font-size: 26px;
  line-height: 1.4;
  margin-bottom: 16px;
  color: #0f172a;
}
.detail-authors {
  margin-bottom: 12px;
}
.author-item {
  font-size: 15px;
  color: #0f172a;
  margin-right: 16px;
  font-weight: 500;
}
.author-sup {
  color: #94a3b8;
  margin-left: 2px;
}
.detail-journal-info {
  font-size: 14px;
  color: #64748b;
  display: flex;
  align-items: center;
}
.journal-name {
  font-weight: 600;
  color: #334155;
  font-style: italic;
}
.separator {
  margin: 0 8px;
  color: #cbd5e1;
}
.action-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  align-items: center;
}
.ai-btn-text {
  margin-left: auto;
  font-size: 14px;
  color: #8b5cf6;
}
.ai-btn-text:hover {
  color: #7c3aed;
  text-decoration: underline;
}

.section-block {
  margin-bottom: 32px;
}
.section-title {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
}
.section-title::before {
  content: '';
  display: block;
  width: 4px;
  height: 18px;
  background: #0ea5e9;
  margin-right: 8px;
  border-radius: 2px;
}
.abstract-text {
  font-size: 16px;
  line-height: 1.8;
  color: #334155;
  text-align: justify;
  margin-bottom: 16px;
}
.keywords-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.kw-label {
  font-size: 14px;
  color: #64748b;
  font-weight: 600;
}
.kw-tag {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #475569;
}

/* AI Summary in Detail */
.ai-summary-section {
  background: linear-gradient(to bottom, #f8fafc, #ffffff);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  position: relative;
  overflow: hidden;
}
.ai-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.ai-title {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ai-title i {
  color: #8b5cf6;
  font-size: 20px;
}
.ai-status {
  font-size: 12px;
  color: #10b981;
  display: flex;
  align-items: center;
  gap: 6px;
  background: #ecfdf5;
  padding: 2px 8px;
  border-radius: 12px;
}
.confidence-dot {
  width: 6px;
  height: 6px;
  background: #10b981;
  border-radius: 50%;
}
.ai-card {
  background: #fff;
  padding: 16px;
  border-radius: 8px;
  height: 100%;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  border: 1px solid #f1f5f9;
  transition: all 0.3s;
}
.ai-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0,0,0,0.05);
}
.ai-card.chemical { border-top: 3px solid #f59e0b; }
.ai-card.process { border-top: 3px solid #3b82f6; }
.ai-card.property { border-top: 3px solid #10b981; }
.ai-card-icon {
  font-size: 24px;
  margin-bottom: 12px;
  color: #cbd5e1;
}
.ai-card-title {
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 12px;
  color: #1e293b;
}
.ai-card ul {
  padding-left: 20px;
  margin: 0;
  font-size: 13px;
  color: #475569;
}
.ai-card li {
  margin-bottom: 6px;
}
.ai-loading {
  text-align: center;
  padding: 40px 0;
  color: #94a3b8;
}

.detail-affiliations {
  margin-bottom: 12px;
  font-size: 14px;
  color: #64748b;
}
.aff-item {
  margin-bottom: 4px;
}
.meta-info-row {
  display: flex;
  margin-top: 12px;
  font-size: 14px;
}
.meta-label {
  color: #64748b;
  font-weight: 600;
  min-width: 90px;
}
.meta-value {
  color: #334155;
}

/* 侧边栏优化样式 */
.detail-sidebar {
  width: 320px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.sidebar-widget {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  padding: 20px;
  border: 1px solid #e2e8f0;
}
.widget-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #f1f5f9;
}
.widget-title {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
  display: flex;
  align-items: center;
  gap: 8px;
}
.widget-title i {
    color: #3b82f6;
}
.refresh-btn {
    color: #64748b;
}
.refresh-btn:hover {
    color: #3b82f6;
}
.related-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.related-item {
    padding: 12px;
    border-radius: 6px;
    background: #f8fafc;
    border: 1px solid transparent;
    cursor: pointer;
    transition: all 0.2s;
}
.related-item:hover {
    background: #fff;
    border-color: #bfdbfe;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
}
.rel-title {
    font-size: 14px;
    font-weight: 600;
    color: #334155;
    margin-bottom: 8px;
    line-height: 1.4;
    display: -webkit-box;
    
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
.related-item:hover .rel-title {
    color: #2563eb;
}
.rel-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: #64748b;
    margin-bottom: 6px;
}
.rel-meta {
    background: #e2e8f0;
    padding: 2px 6px;
    border-radius: 4px;
    color: #475569;
}
.rel-stat {
    font-size: 12px;
    color: #94a3b8;
    display: flex;
    align-items: center;
    gap: 4px;
}

/* Chart Widget */
.chart-bar-row {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    font-size: 12px;
    color: #64748b;
}
.chart-bar-row span {
    width: 40px;
}
.bar-bg {
    flex: 1;
    height: 8px;
    background: #f1f5f9;
    border-radius: 4px;
    overflow: hidden;
}
.bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #60a5fa, #3b82f6);
    border-radius: 4px;
}
</style>
