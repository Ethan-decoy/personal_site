export type Locale = "zh" | "en";

export type DictKey = keyof typeof dict;

export const dict = {
	// NavBar
	"nav.home": { zh: "首页", en: "Home" },
	"nav.about": { zh: "关于", en: "About" },
	"nav.projects": { zh: "项目", en: "Projects" },
	"nav.notes": { zh: "笔记", en: "Notes" },
	"nav.notesHome": { zh: "笔记首页", en: "Notes home" },
	"nav.contact": { zh: "联系", en: "Contact" },
	"nav.menu": { zh: "主导航", en: "Main navigation" },
	"nav.toDark": { zh: "切换到深色模式", en: "Switch to dark mode" },
	"nav.toLight": { zh: "切换到浅色模式", en: "Switch to light mode" },
	"nav.switchLanguage": { zh: "切换到英文", en: "Switch to Chinese" },
	"page.loading": { zh: "正在加载页面", en: "Loading page" },
	"page.loadFailed": { zh: "这个页面暂时无法打开", en: "This page couldn’t be opened" },
	"page.reload": { zh: "重新加载页面", en: "Reload page" },

	// Home
	"home.status": { zh: "", en: "" },
	"home.name": { zh: "Ethan C.", en: "Ethan C." },
	"home.role": { zh: "R&D", en: "R&D" },
	"home.focusLabel": { zh: "方向", en: "FOCUS" },
	"home.focus": {
		zh: "工业视觉 · 三维测量",
		en: "Industrial Vision · 3D Measurement",
	},
	"home.nowLabel": { zh: "近况", en: "NOW" },

	// About - view switcher
	"about.view.work": { zh: "工作", en: "Work" },
	"about.view.personal": { zh: "生活", en: "Personal" },
	"about.switchToWork": { zh: "切换到工作", en: "Switch to Work" },
	"about.switchToPersonal": { zh: "切换到生活", en: "Switch to Personal" },
	"about.title": { zh: "关于", en: "About" },

	// About - personal
	"about.personal.index": { zh: "生活索引", en: "Life index" },
	"about.personal.tab.beliefs": { zh: "相信", en: "Beliefs" },
	"about.personal.tab.recent": { zh: "近来", en: "Lately" },
	"about.personal.tab.entertainment": { zh: "娱乐", en: "Leisure" },
	"about.personal.entertainment.index": {
		zh: "娱乐索引",
		en: "Leisure index",
	},
	"about.personal.tab.playing": { zh: "在玩", en: "Playing" },
	"about.playing.carousel": { zh: "游戏海报轮播", en: "Game artwork carousel" },
	"about.personal.tab.watching": { zh: "在看", en: "Watching" },
	"about.personal.tab.listening": { zh: "在听", en: "Listening" },
	"about.personal.back": { zh: "返回", en: "Back" },
	"about.personal.recent.label": { zh: "近来记录", en: "Recent notes" },
	"about.personal.recent.wish": {
		zh: "已经到了该认真看待这些愿望的年纪。",
		en: "I have reached the age when these wishes deserve to be taken seriously.",
	},
	"about.personal.recent.cat": { zh: "爱猫", en: "Beloved cat" },
	"about.personal.recent.cat.alt": {
		zh: "一只灰猫端坐着望向镜头，画面底部露出红色椅背",
		en: "A grey cat sits facing the camera, with the top of a red chair visible below.",
	},
	"about.personal.principle.commonGoal": {
		zh: "我们可以完全不同，但必须真正朝着共同目标前进。",
		en: "We can be completely different, but we must genuinely move toward a shared goal.",
	},
	"about.personal.principle.reliability": {
		zh: "可靠比耀眼更重要。",
		en: "Reliability matters more than standing out.",
	},
	"about.personal.principle.responsibility": {
		zh: "接受一个位置，也就承担与之相应的责任。",
		en: "Accepting a position means taking on the responsibilities that come with it.",
	},
	"about.personal.principle.excellence": {
		zh: "他人的优秀，值得欣赏、学习，也能成为更高水平的参照。",
		en: "The excellence of others is worth appreciating and learning from; it can also serve as a higher benchmark.",
	},
	"about.personal.principle.legacy": {
		zh: "人活着应当创造价值、承担责任、留下影响。",
		en: "To live is to create value, shoulder responsibility, and leave an impact.",
	},
	"about.personal.principle.support": {
		zh: "独立不等于拒绝帮助；接受帮助也不等于交出责任。",
		en: "Independence does not mean refusing help; accepting help does not mean giving up responsibility.",
	},
	"about.personal.principle.effort": {
		zh: "尽力意味着对行动负责，但不意味着结果必然如愿。",
		en: "Doing our best means taking responsibility for our actions; it does not mean the outcome will necessarily go our way.",
	},
	"about.personal.principle.pause": {
		zh: "暂时停下，不等于放弃方向。",
		en: "A temporary pause is not the same as abandoning the path forward.",
	},
	"about.personal.group.together": {
		zh: "与人同行",
		en: "Working with others",
	},
	"about.personal.group.contribution": {
		zh: "承担与贡献",
		en: "Responsibility & contribution",
	},
	"about.personal.group.growth": {
		zh: "边界与成长",
		en: "Limits & growth",
	},
	"about.personal.inspiration.caption": {
		zh: "为人民服务",
		en: "为人民服务",
	},
	"about.favorites.series": { zh: "剧集", en: "Series" },
	"about.favorites.anime": { zh: "动漫", en: "Anime" },
	"about.watching.now": { zh: "现在", en: "Now" },
	"about.watching.earlier": { zh: "此前", en: "Earlier" },
	"about.favorites.music": { zh: "音乐", en: "Music" },
	"about.favorites.game.rainbowSixSiege": {
		zh: "《彩虹六号：围攻》主视觉，五名干员在破碎墙体两侧协同推进",
		en: "Rainbow Six Siege key art with five operators advancing on either side of a breached wall",
	},
	"about.favorites.series.rickAndMorty": {
		zh: "《Rick and Morty》官方主视觉，瑞克的巨大头像连着线缆，家人站在火焰包围的沙发上",
		en: "Official Rick and Morty key art with a giant wired Rick head above the family on a sofa surrounded by flames",
	},
	"about.favorites.series.justBecause": {
		zh: "《Just Because!》官方主视觉，五位主角站在两列电车之间的站台上",
		en: "Official Just Because! visual, with the five main characters on a platform between two trains",
	},
	"about.favorites.series.modernFamily": {
		zh: "《Modern Family》海报，穿白衣的家庭成员错落坐在阶梯上",
		en: "Modern Family poster with the family dressed in white and arranged across staggered steps",
	},
	"about.favorites.song.homeToMama": {
		zh: "Justin Bieber 与 Cody Simpson《Home to Mama》歌曲封面",
		en: "Cover for Home to Mama by Justin Bieber and Cody Simpson",
	},
	"about.favorites.song.homeToMama.title": {
		zh: "Home to Mama",
		en: "Home to Mama",
	},
	"about.favorites.song.homeToMama.artist": {
		zh: "Justin Bieber · Cody Simpson",
		en: "Justin Bieber · Cody Simpson",
	},
	// About - work
	"about.work.kicker": {
		zh: "3D 视觉研发",
		en: "3D Vision R&D",
	},
	"about.work.positioning": {
		zh: "从数学推导、算法实现到实机验证与产品集成，专注于将三维视觉方法转化为稳定、可落地的工程系统。",
		en: "Working from mathematical derivation and algorithm implementation through machine validation and product integration, focused on turning 3D vision methods into stable, production-ready engineering systems.",
	},
	"about.work.quickView": { zh: "履历索引", en: "Profile sections" },
	"about.work.scopeNote": {
		zh: "部分项目受保密约束，页面仅描述本人职责与可公开的技术范围。",
		en: "Some projects are confidential; this page only describes my responsibilities and publicly shareable technical scope.",
	},

	"about.exp": { zh: "工程经历", en: "Experience" },
	"about.exp.role": { zh: "图像算法工程师", en: "Image Algorithm Engineer" },
	"about.exp.company": {
		zh: "VCTA",
		en: "VCTA",
	},
	"about.exp.period": { zh: "2025 — 至今", en: "2025 — Present" },
	"about.exp.projectTitle": {
		zh: "工业 AOI 结构光测高研发",
		en: "Structured-Light Height Measurement R&D for Industrial AOI",
	},
	"about.exp.projectTiming": {
		zh: "2026 年 4 月启动 · 实际研发用时约 6 个月",
		en: "Started April 2026 · About 6 months of active R&D",
	},
	"about.exp.measurement": {
		zh: "独立完成宽量程测高的标定与三维重建方案设计、代码实现和实机验证。平面样件对照测试中，受测高度段的测高均方根误差（RMSE）由原方案的 45.29 μm 降至 3.51 μm，",
		en: "Independently designed and implemented calibration and 3D reconstruction for wide-range height measurement, and validated the solution on actual AOI equipment. In comparative tests on planar samples, the root mean square error (RMSE) for height measurement over the tested range fell from 45.29 μm with the original solution to 3.51 μm, ",
	},
	"about.exp.rmseReduction": {
		zh: "降幅约 92%。",
		en: "about a 92% reduction.",
	},
	"about.exp.integration": {
		zh: "验证 CPU/GPU 重建输出的一致性，推进 C++/CUDA 重建模块与现场问题离线复现功能接入现有 AOI 系统。",
		en: "Verified consistency between CPU and GPU reconstruction outputs and drove the integration of the C++/CUDA reconstruction module and offline issue reproduction into the existing AOI system.",
	},
	"about.skills": { zh: "技术能力", en: "Technical Skills" },
	"about.skills.measurement": { zh: "三维测量", en: "3D Measurement" },
	"about.skills.heightMeasurement": {
		zh: "结构光测高",
		en: "Structured-Light Height Measurement",
	},
	"about.skills.profilometry": {
		zh: "相位测量轮廓术",
		en: "Phase Measurement Profilometry",
	},
	"about.skills.calibration": { zh: "标定", en: "Calibration" },
	"about.skills.reconstruction": {
		zh: "点云重建",
		en: "Point Cloud Reconstruction",
	},
	"about.skills.implementation": { zh: "工程实现", en: "Implementation" },
	"about.skills.research": { zh: "研究思维", en: "Research Approach" },
	"about.skills.hypotheticoDeductiveMethod": {
		zh: "假设演绎",
		en: "Hypothetico-Deductive Method",
	},
	"about.skills.controlledExperiments": {
		zh: "对照试验",
		en: "Controlled Experiments",
	},
	"about.skills.differentialTesting": {
		zh: "差分测试",
		en: "Differential Testing",
	},
	"about.skills.metamorphicTesting": {
		zh: "蜕变测试",
		en: "Metamorphic Testing",
	},
	// Projects
	"projects.title": { zh: "项目", en: "Projects" },
	"projects.activity.eyebrow": { zh: "GitHub 活动", en: "GitHub activity" },
	"projects.activity.contribution": { zh: "次贡献", en: "contribution" },
	"projects.activity.contributions": { zh: "次贡献", en: "contributions" },
	"projects.activity.none": { zh: "无贡献", en: "No contributions" },
	"projects.activity.daily": { zh: "每日贡献", en: "Daily contributions" },
	"projects.activity.open": { zh: "查看 GitHub", en: "View GitHub" },
	"projects.activity.scrollHint": {
		zh: "左右滑动查看全年",
		en: "Scroll horizontally to explore the year",
	},
	"projects.tools.title": { zh: "工具", en: "Tools" },
	"projects.contributor.label": { zh: "贡献者", en: "Contributor" },
	"projects.contributor.sourceLabel": {
		zh: "贡献者 · 查看 Ethan-decoy 的已合并 PR",
		en: "Contributor · View merged pull requests by Ethan-decoy",
	},
	"projects.questBranch.description": {
		zh: "用研究图谱组织问题，沿不同分支与 AI 深入探索。",
		en: "Map out research questions and explore each branch with AI.",
	},
	"projects.questBranch.sourceLabel": {
		zh: "在 GitHub 查看 QuestBranch",
		en: "View QuestBranch on GitHub",
	},
	"projects.questBranch.standalone.label": {
		zh: "独立工作台",
		en: "Standalone workspace",
	},
	"projects.questBranch.standalone.sourceLabel": {
		zh: "在 GitHub 查看 QuestBranch 独立应用",
		en: "View the QuestBranch standalone app on GitHub",
	},
	"projects.questBranch.dsh.sourceLabel": {
		zh: "在 GitHub 查看 QuestBranch 的 DeepSeek Harness 扩展",
		en: "View QuestBranch for DeepSeek Harness on GitHub",
	},
	"projects.sessionWeave.description": {
		zh: "为大模型应用保存和恢复会话、压缩上下文，支持回查原始消息。",
		en: "Save and resume LLM sessions, compress context, and retrieve original messages.",
	},
	"projects.sessionWeave.sourceLabel": {
		zh: "在 GitHub 查看 SessionWeave",
		en: "View SessionWeave on GitHub",
	},
	"projects.engineeringSkills.description": {
		zh: "帮助智能体初始化仓库、编写工程规范、排查故障并改进代码结构。",
		en: "Help AI agents set up repositories, write guidelines, debug software, and improve code structure.",
	},
	"projects.engineeringSkills.sourceLabel": {
		zh: "在 GitHub 查看 Engineering Skills",
		en: "View Engineering Skills on GitHub",
	},
	"projects.designSkills.description": {
		zh: "帮助智能体设计界面与图表、改进交互，并评估视觉效果和易用性。",
		en: "Help AI agents design interfaces and charts, refine interactions, and assess usability.",
	},
	"projects.designSkills.sourceLabel": {
		zh: "在 GitHub 查看 Design Skills",
		en: "View Design Skills on GitHub",
	},
	"projects.telegramMediaRecovery.description": {
		zh: "从 Telegram Desktop 与 64Gram 的本地缓存中恢复媒体文件。",
		en: "Recover media files from the local cache of Telegram Desktop or 64Gram.",
	},
	"projects.telegramMediaRecovery.sourceLabel": {
		zh: "在 GitHub 查看 TelegramMediaRecovery 原项目",
		en: "View the original TelegramMediaRecovery project on GitHub",
	},
	"projects.toys.title": { zh: "玩具", en: "Toys" },
	"projects.try.description": {
		zh: "桌面闪卡定时出题，根据答题情况安排间隔复习。",
		en: "Practice with desktop flashcards that schedule reviews based on your answers.",
	},
	"projects.try.sourceLabel": {
		zh: "在 GitHub 查看 Try 源码",
		en: "View the Try source on GitHub",
	},
	"projects.mathInput.description": {
		zh: "原生公式编辑组件，可直接修改排版后的公式，也可导入和导出常用 LaTeX 表达式。",
		en: "A native editor for typeset math with LaTeX import and export for common expressions.",
	},
	"projects.mathInput.sourceLabel": {
		zh: "在 GitHub 查看 slint-math-input 源码",
		en: "View the slint-math-input source on GitHub",
	},

	// Notes
	"notes.catalog": { zh: "本书目录", en: "Chapters in this book" },
	"notes.sectionOutline": { zh: "本节提纲", en: "Section outline" },
	"notes.sectionTools": { zh: "本节导航", en: "Section navigation" },
	"notes.readingTop": { zh: "回到节首", en: "Back to section start" },
	"notes.readingNavigation": { zh: "阅读导航", en: "Reading navigation" },
	"notes.readingHome": { zh: "返回笔记首页", en: "Back to notes home" },
	"notes.readingBack": { zh: "回撤", en: "Go back" },
	"notes.readingBackToOutline": { zh: "返回总纲", en: "Back to book outline" },
	"notes.readingForward": { zh: "前进", en: "Go forward" },
	"notes.adjacentSections": {
		zh: "本书相邻篇目",
		en: "Adjacent sections in this book",
	},
	"notes.previousSection": { zh: "上一节", en: "Previous section" },
	"notes.nextSection": { zh: "下一节", en: "Next section" },
	"notes.illustrationScroll": {
		zh: "横向滚动可查看完整图示。",
		en: "Scroll horizontally to see the full diagram.",
	},
	"notes.loading": { zh: "正在加载笔记", en: "Loading notes" },
	"notes.loadFailed": { zh: "这篇笔记暂时无法打开", en: "Couldn’t open this note" },
	"notes.searchFailed": {
		zh: "暂时无法读取全文索引",
		en: "The full-text index is unavailable",
	},
	"notes.retry": { zh: "重试", en: "Retry" },

	// Contact
	"contact.title": { zh: "联系", en: "Contact" },
	"contact.desc": {
		zh: "技术交流、合作想法，或只是简单打个招呼，都欢迎来信。",
		en: "Technical conversations, collaboration ideas, or simply saying hello are all welcome.",
	},
	"contact.email": { zh: "邮箱", en: "Email" },
	"contact.github": { zh: "GitHub", en: "GitHub" },

	// Footer
	"footer.contact": { zh: "联系", en: "Contact" },
	"footer.fontNotice": {
		zh: "本站使用 HarmonyOS Sans SC 字体",
		en: "This site uses HarmonyOS Sans SC",
	},
};
