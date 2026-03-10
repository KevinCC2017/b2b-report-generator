# Project TODO

- [x] Database schema: reports table, report_sections table
- [x] Backend: Prompt templates (17 prompts with domestic/overseas branching)
- [x] Backend: Report CRUD (create, list, get, delete, duplicate)
- [x] Backend: Section generation via LLM (sequential execution with correct order)
- [x] Backend: Single section regeneration
- [x] Backend: Quality check logic
- [x] Backend: Report export (Markdown full/brief)
- [x] Frontend: Report creation form (variables input with validation)
- [x] Frontend: Generation progress page (real-time chapter progress, ETA)
- [x] Frontend: Report preview with Markdown rendering
- [x] Frontend: Section editing and regeneration
- [x] Frontend: Report list / history management
- [x] Frontend: Report export UI (Markdown full/brief)
- [x] Frontend: Quality check results display
- [x] Frontend: Duplicate report variables for quick creation
- [x] Design: Clean professional dashboard layout
- [x] Tests: Backend API tests (18 tests passing)
- [x] UI redesign: Professional dark theme with blue-purple gradient
- [x] UI redesign: Glass card effects and gradient buttons
- [x] UI redesign: Inter + JetBrains Mono typography
- [x] UI redesign: Improved spacing, shadows, and visual hierarchy
- [x] UI redesign: Better form layout and card designs
- [x] UI redesign: Enhanced report detail page visual quality
- [x] UI redesign: Polished sidebar with gradient text and icons
- [x] Backend: User API key storage (encrypted in DB)
- [x] Backend: Gemini API integration (BYOK only, no system fallback)
- [x] Backend: API key validation and test endpoint
- [x] Frontend: API Key settings page with save/test/remove
- [x] UI: Redesign color scheme based on ceaimi.com reference (warm dark theme, gold/amber accents)
- [x] UI: Update all pages to match new ceaimi-inspired color scheme
- [x] UX: Add Google AI Studio direct link button with shortest-path onboarding guide
- [x] Backend: Add public (no-auth) report generation endpoint using built-in invokeLLM (Manus credits)
- [x] Backend: Limit free trial to 1 generation per browser/IP
- [x] Frontend: Allow unauthenticated users to access form and generate 1 report
- [x] Frontend: Show trial banner and guide users to register after trial
- [x] Frontend: Persist trial state in localStorage
- [x] DB: Add guestReports table for IP-based guest trial tracking
- [x] Backend: Add public guest report creation + generation routes (using invokeLLM)
- [x] Frontend: Guest trial flow on landing page (no login required, 1 free report)
- [x] Frontend: Post-generation CTA to login and save report
- [x] Backend: PDF generation API (Markdown to styled HTML for browser print-to-PDF)
- [x] Backend: PDF export endpoint for both authenticated and guest reports
- [x] Frontend: Add PDF export button in ReportDetail page
- [x] Frontend: Add PDF export button in GuestReportDetail page
- [x] Frontend: Add developer credit "Kevin Zhu" in sidebar footer
- [x] Frontend: Add version release history dropdown in top-right corner
- [x] Tests: PDF generation and features tests (33 tests passing)
- [x] Perf: 优化报告生成速度，目标3分钟内完成17章节
- [x] Perf: 实现章节并行生成（分批并发）
- [x] Perf: 缩短prompt模板长度，减少不必要的指令
- [x] Perf: 降低maxTokens限制，减少单章节生成时间
- [x] Perf: 减少上下文传递量，避免每章节携带全部历史
- [x] Feature: 新增"简版"报告模式（精简章节，1分钟内完成）
- [x] Feature: 简版章节选择（5-6个核心章节，并行生成）
- [x] Feature: 完整版优化（分批并行生成，缩短上下文）
- [x] Feature: 前端表单增加"简版/完整版"模式选择
- [x] Feature: 前端进度页适配简版模式
- [x] Feature: 数据库schema支持reportMode字段
- [x] Tests: 并行生成引擎测试（46个测试全部通过）
- [x] Feature: 生成4个不同行业的报告样本数据（工业阀门/新能源储能/医疗器械/数控机床）
- [x] Feature: 创建Showcase展示页面（报告样本预览）
- [x] Feature: 首页添加Showcase入口（查看报告样本按鈕）
- [x] Feature: Showcase报告详情页（只读预览模式）
- [x] Tests: Showcase相关测试（46个测试全部通过）
- [ ] Feature: 通知系统 - 数据库表设计（notifications表）
- [ ] Feature: 通知系统 - 后端tRPC路由（获取/标记已读/发送通知）
- [ ] Feature: 通知系统 - 报告生成完成自动通知Owner
- [ ] Feature: 通知系统 - 新用户注册自动通知Owner
- [ ] Feature: 通知系统 - 前端通知铃铛+下拉列表
- [ ] Feature: 通知系统 - 管理员自定义推送通知面板
- [ ] Tests: 通知系统测试
- [ ] Feature: Credits额度系统 - 数据库表（userCredits, creditTransactions）
- [ ] Feature: Credits额度系统 - 消耗/充值/查询tRPC路由
- [ ] Feature: Credits额度系统 - 报告生成时扣除额度
- [ ] Feature: Showcase投稿 - 投稿申请流程（用户提交 + 管理员审核）
- [ ] Feature: Showcase投稿 - 投稿成功奖励1次免费生成额度
- [ ] Feature: Showcase投稿 - Showcase展示页面（公开可访问）
- [ ] Feature: Showcase投稿 - 管理员审核面板
- [ ] Feature: 推荐注册 - 生成专属邀请链接
- [ ] Feature: 推荐注册 - 被推荐人注册后双方各获1次额度
- [ ] Feature: 推荐注册 - 邀请记录和奖励历史页面
- [ ] Feature: 通知系统 - 站内通知（铃铛+下拉列表）
- [ ] Feature: 通知系统 - 管理员自定义推送通知
- [ ] Feature: 通知系统 - 报告完成/新用户注册自动通知Owner
- [x] Feature: PPT内测预告 - 数据库waitlist表
- [x] Feature: PPT内测预告 - 后端tRPC接口（提交邮筱/查询人数）
- [x] Feature: PPT内测预告 - 首页展示区（预告Banner/卡片）
- [x] Feature: PPT内测预告 - 邮筱提交表单+成功状态
- [x] Feature: PPT内测预告 - 管理员查看waitlist名单
- [x] UI: 首页Landing Page底部footer添加 "Developer: Kevin Zhu" 署名
- [x] Feature: 推荐注册 - 数据库schema（referrals表 + users.credits字段）
- [x] Feature: 推荐注册 - 后端生成专属邀请码/链接
- [x] Feature: 推荐注册 - 注册时处理邀请码，双方各奖励1次Credits
- [x] Feature: 推荐注册 - Credits查询和消耗tRPC路由
- [x] Feature: 推荐注册 - 前端邀请链接生成页面（含复制按鈕）
- [x] Feature: 推荐注册 - 侧边栏实时显示剩余Credits
- [x] Feature: 推荐注册 - 邀请记录历史页面
- [x] Tests: 推荐注册系统测试（55个测试全部通过）
- [x] Feature: 多平台API支持 - 扩展支持DeepSeek/Kimi/MiniMax/豆包
- [x] Feature: 多平台API支持 - 更新DB schema存储provider字段
- [x] Feature: 多平台API支持 - 后端统一API调用适配层
- [x] Feature: 多平台API支持 - 前端API Key设置页面支持多提供商切换
- [x] Feature: 多平台API支持 - 每个提供商配置教程（获取步骤+链接）
- [x] Feature: 用户反馈 - 数据库feedback表
- [x] Feature: 用户反馈 - 后端tRPC接口（提交/查询）
- [x] Feature: 用户反馈 - 前端反馈按鈕+弹窗表单
- [x] Feature: 用户反馈 - 提交后自动通知Owner
- [x] Tests: 多平台API支持和反馈系统测试（69个测试全部通过）
- [x] Feature: Token消耗显示 - 设计消耗量计算模式（简版vs完整版）
- [x] Feature: Token消耗显示 - 后端tRPC接口计算预计消耗
- [x] Feature: Token消耗显示 - 前端表单显示预计消耗量
- [x] Feature: Token消耗显示 - 简版预计消耗 5,000 tokens、完整版 15,000 tokens
- [x] Tests: Token消耗显示相关测试（76个测试全部通过）

## v1.9.0 - 代理切换功能（仅所有者可用）

- [ ] Feature: 后端 tRPC 接口 - 获取当前代理信息
- [ ] Feature: 后端 tRPC 接口 - 切换代理（仅所有者）
- [ ] Feature: 设置页面 - 添加代理切换区域
- [ ] Feature: 权限检查 - 前端检查用户是否为所有者
- [ ] Feature: UI 限制 - 非所有者用户隐藏代理切换选项
- [ ] Feature: 代理切换 - 支持 Manus 1.6 代理选择
- [ ] Tests: 代理切换功能测试
- [ ] Docs: 项目转移指南

## 项目转移到用户账户

- [ ] 指导: 如何在 Manus UI 中转移项目所有权

## v1.10.0 - 报告排版设计（基于 PPT 风格）

- [x] Design: 分析 PPT 封面/封底的设计元素（渐变背景、出海物流主题、蓝色调）
- [x] Design: 确定内容页的色彩方案（蓝色渐变、白色背景、强调色）
- [x] Design: 设计内容页的排版规范（标题、正文、列表、表格、图片）
- [x] Feature: 创建 HTML/CSS 排版模板（支持章节标题、段落、列表、表格）
- [x] Feature: 集成排版模板到 PDF 导出功能
- [x] Feature: 支持自定义页眉页脚（公司名称、日期、页码）
- [x] Feature: 优化表格和代码块的排版样式
- [x] Tests: 排版效果验证测试（23个新测试全部通过，总计99个测试通过）

## v1.11.0 - 报告内容逻辑优化

- [x] Fix: 移除内向表述（"致研究院决策层"）
- [x] Fix: 使用准确数据替代预估（避免使用"2022年全年预估"）
- [x] Fix: 完善免责条款和数据来源说明
- [x] Feature: Prompt 0 - 强调面向外部客户的专业表述
- [x] Feature: Prompt 2 - 使用实际历史数据，明确标注预测值
- [x] Feature: Prompt 16 - 添加完善的免责声明和数据来源列表
- [x] Tests: 所有测试通过（99个测试全部通过）

## v1.12.0 - API 替换（免费试用 → KIMI CODE）

- [ ] Audit: 识别所有免费试用 API 调用
- [ ] Config: 配置 KIMI CODE API 密钥和端点
- [ ] Feature: 替换 LLM 调用为 KIMI CODE API
- [ ] Feature: 替换其他免费试用 API 为 KIMI CODE
- [ ] Tests: 验证 API 替换效果

## v1.13.0 - PPT 封面封底集成

- [x] 从 PPT 提取封面和封底图片（2001×1125px 高清）
- [x] 上传封面封底图片到 CDN
- [x] 修改 PDF 生成器：使用真实 PPT 图片替代渐变背景封面
- [x] 封面覆盖层：动态显示报告标题、类型、区域、日期、公司名
- [x] 添加封底页（PPT 封底图片）
- [x] 更新测试：100 个测试全部通过

## v1.14.0 - 产品审查修复

- [x] P0: 修复 LaTeX 语法裸露（Prompt 明确禁止 LaTeX，改用纯 Markdown 表格）
- [x] P0: 邀请链接已使用 window.location.origin，生产环境自动正确
- [x] P1: 导出按鈕移至报告顶部操作栏（同时保留底部）
- [x] P1: 历史报告卡片增加简版/完整版标识和章节数
- [x] P1: 侧边栏添加 Showcase 入口
- [x] P2: HS编码字段添加说明文字和查询链接
- [x] P2: 报告出品方字段添加用途说明
- [x] P3: 版本号同步更新至 v1.14.0
- [x] P3: 快速填充模板扩充至 6 个行业（新增医疗器械、储能电池、工业自动化）
- [x] Tests: 100 个测试全部通过
