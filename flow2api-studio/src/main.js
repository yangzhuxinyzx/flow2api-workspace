const app = document.querySelector("#app");

const STORAGE_KEY = "flow2api-studio-state-v2";
const isDemoMode = new URL(window.location.href).searchParams.has("demo");

const modeOptions = [
  {
    id: "text",
    label: "文生视频",
    helper: "只用提示词生成一个新镜头",
    placeholder: "描述一个镜头：主体、动作、环境、光线、镜头运动和风格。",
  },
  {
    id: "frames",
    label: "首尾帧成片",
    helper: "用参考帧控制开头或结尾",
    placeholder: "说明参考帧之间如何运动、转场或变化。",
  },
  {
    id: "ingredients",
    label: "素材成片",
    helper: "把人物、道具、场景组合成视频",
    placeholder: "说明每个素材在画面中的角色，以及整体动作。",
  },
  {
    id: "extend",
    label: "视频延展",
    helper: "沿着上一段继续生成",
    placeholder: "说明上一段之后要继续发生什么，保持主体、光线和运动连续。",
  },
  {
    id: "edit",
    label: "视频精修",
    helper: "选取一段视频，用自然语言继续修改",
    placeholder: "描述要改什么：动作、画面、镜头、表情、速度或风格。",
  },
];

const flowVideoTypeOptions = [
  {
    id: "text",
    mode: "text",
    label: "文生视频",
    title: "文生视频",
    icon: "notes",
    helper: "像 Google Flow 标准提示框一样，只用文字描述镜头。",
  },
  {
    id: "ingredients",
    mode: "ingredients",
    label: "素材成片",
    title: "素材成片",
    icon: "category",
    helper: "拖入人物、物品或场景参考，再说明它们如何出现在片段里。",
  },
  {
    id: "frames",
    mode: "frames",
    label: "首尾帧",
    title: "首尾帧",
    icon: "compare",
    helper: "添加开始帧或结束帧，生成中间动作和转场。",
  },
  {
    id: "voice",
    mode: "ingredients",
    label: "声音引用",
    title: "声音引用",
    icon: "graphic_eq",
    helper: "Omni Flash + 素材成片下使用 @Voice 维持角色声音。",
  },
];

const voiceOptions = [
  { id: "none", label: "不使用声音", prompt: "", helper: "只根据画面和提示词生成视频。" },
  { id: "andrew", label: "Andrew", prompt: "@Voice: Andrew", helper: "稳重、清晰的男声参考。" },
  { id: "mira", label: "Mira", prompt: "@Voice: Mira", helper: "自然、有亲和力的女声参考。" },
  { id: "narrator", label: "Narrator", prompt: "@Voice: Narrator", helper: "适合旁白和广告短片。" },
];

const modelOptions = [
  { id: "omni", label: "Gemini Omni Flash", cost: "推荐", note: "Flow 默认视频模型，适合中文日常创作" },
  { id: "fast", label: "Veo 3.1 Fast", cost: "快速", note: "默认视频生成档位，适合日常创作" },
  { id: "quality", label: "Veo 3.1 Quality", cost: "高质量", note: "更稳的画面质量，生成会更慢" },
  { id: "lite", label: "Veo 3.1 Lite", cost: "轻量", note: "快速草稿和灵感探索" },
];

const VERIFIED_VIDEO_MODEL = "omni";
const MAX_VIDEO_EDIT_SEGMENT_SECONDS = 10;
const videoEditTurnLimit = 3;

const cameraMotionOptions = [
  { id: "dolly-in", label: "推近", flowLabel: "Dolly in", icon: "video_camera_front", prompt: "slow dolly forward, stable cinematic camera", helper: "镜头缓慢靠近主体" },
  { id: "dolly-out", label: "拉远", flowLabel: "Dolly out", icon: "video_camera_back", prompt: "slow dolly backward, revealing the full scene", helper: "从主体向外揭示环境" },
  { id: "jib-down", label: "下降", flowLabel: "Jib down", icon: "vertical_align_bottom", prompt: "smooth jib down camera move, controlled vertical descent", helper: "从高处下落到主体" },
  { id: "jib-up", label: "升起", flowLabel: "Jib up", icon: "vertical_align_top", prompt: "slow crane rise with a gentle reveal", helper: "镜头向上升起揭示空间" },
  { id: "orbit-left", label: "左环绕", flowLabel: "Orbit left", icon: "360", prompt: "smooth orbiting camera move around the subject to the left", helper: "围绕主体向左运动" },
  { id: "orbit-right", label: "右环绕", flowLabel: "Orbit right", icon: "screen_rotation", prompt: "smooth orbiting camera move around the subject to the right", helper: "围绕主体向右运动" },
  { id: "pan-left", label: "左摇", flowLabel: "Pan left", icon: "keyboard_double_arrow_left", prompt: "controlled pan left across the scene", helper: "水平向左扫过画面" },
  { id: "pan-right", label: "右摇", flowLabel: "Pan right", icon: "keyboard_double_arrow_right", prompt: "controlled pan right across the scene", helper: "水平向右扫过画面" },
  { id: "static", label: "定机位", flowLabel: "Static", icon: "center_focus_strong", prompt: "locked-off tripod camera with controlled composition", helper: "固定构图稳定拍摄" },
  { id: "tilt-down", label: "下俯", flowLabel: "Tilt down", icon: "south", prompt: "smooth tilt down camera move revealing the subject", helper: "镜头向下俯拍揭示" },
  { id: "tilt-up", label: "上仰", flowLabel: "Tilt up", icon: "north", prompt: "smooth tilt up camera move revealing vertical scale", helper: "镜头向上仰拍揭示" },
  { id: "truck-right", label: "右移", flowLabel: "Truck right", icon: "east", prompt: "smooth truck right lateral camera move", helper: "机位平稳向右移动" },
];

const cameraOptions = cameraMotionOptions.map((option) => [option.label, option.prompt]);

const assetFilters = [
  ["all", "全部媒体"],
  ["videos", "视频"],
  ["images", "图片"],
  ["characters", "角色"],
  ["scenes", "场景"],
  ["uploads", "上传"],
];

const filterTypeOptions = [
  { id: "all", label: "全部视频", helper: "显示当前项目里的所有生成结果" },
  { id: "text", label: "文生视频", helper: "只看纯提示词生成的镜头" },
  { id: "frames", label: "首尾帧", helper: "只看用参考帧生成的片段" },
  { id: "ingredients", label: "素材成片", helper: "只看由参考素材组合的视频" },
  { id: "extend", label: "视频延展", helper: "只看基于上一段继续生成的版本" },
  { id: "edit", label: "视频精修", helper: "只看对已有视频做自然语言修改的版本" },
];

const statusFilterOptions = [
  { id: "all", label: "全部状态" },
  { id: "complete", label: "已完成" },
  { id: "running", label: "生成中" },
  { id: "error", label: "需要处理" },
];

const sortOrderOptions = [
  { id: "recent", label: "最近生成" },
  { id: "oldest", label: "最早生成" },
  { id: "name", label: "名称 A-Z" },
];

const generationStageSteps = [
  { id: "prepare", label: "准备", helper: "整理提示词" },
  { id: "queue", label: "排队", helper: "提交任务" },
  { id: "generate", label: "生成", helper: "制作画面" },
  { id: "finalize", label: "整理", helper: "合成视频" },
  { id: "complete", label: "完成", helper: "可继续编辑" },
];

const generationJourneySteps = [
  { id: "prompt", label: "提示词已锁定", helper: "中文镜头、参考素材和视频设置已提交" },
  { id: "stage", label: "输出位置已锁定", helper: "生成主舞台会保留本次任务卡片" },
  { id: "progress", label: "实时生成中", helper: "排队、生成、整理状态会同步更新" },
  { id: "next", label: "继续创作", helper: "完成后可播放、精修、加入 Scenebuilder 或下载" },
];

const generationRouteSteps = [
  { id: "write", label: "写提示词", helper: "中文描述镜头、主体、动作、环境和风格" },
  { id: "settings", label: "确认 Video 设置", helper: "模型、画幅、时长和输出数量已锁定" },
  { id: "stage", label: "生成主舞台", helper: "结果卡固定在这里，不会藏到别的页面" },
  { id: "finish", label: "播放与继续创作", helper: "完成后播放、精修、加入 Scenebuilder 或下载" },
];

const flowRunCommanderSteps = [
  { id: "prompt", label: "提示词", helper: "中文镜头已提交", icon: "edit_note" },
  { id: "settings", label: "Video 设置", helper: "模型、画幅、时长已锁定", icon: "tune" },
  { id: "queue", label: "生成队列", helper: "输出卡片固定在这里", icon: "dynamic_feed" },
  { id: "ready", label: "结果", helper: "播放、精修、入场景", icon: "play_circle" },
];

const flowCapabilitySteps = [
  { id: "plan", label: "构思", kicker: "计划", icon: "psychology", helper: "用中文描述故事、主体、动作、环境和镜头。" },
  { id: "create", label: "生成", kicker: "创建", icon: "auto_awesome", helper: "选择视频、画幅、数量和参考素材，直接生成视频。" },
  { id: "refine", label: "精修", kicker: "完善", icon: "tune", helper: "保存帧、延展片段、加入 Scenebuilder 继续剪辑。" },
];

const projectSeeds = [
  "7月2日镜头实验",
  "广告短片",
  "人物设定",
  "产品展示",
];

const promptIdeas = [
  "清晨的城市屋顶，一名主角推开天台门，镜头缓慢推近，逆光，电影感。",
  "一台透明电子设备悬浮在黑色展台上，灯光扫过边缘，微距产品广告。",
  "雨夜街口，霓虹反射在地面，镜头低角度跟随人物穿过人群。",
  "复古厨房里热气升起，镜头从台面滑向窗边，暖色胶片质感。",
];

const flowTvPrompts = [
  {
    title: "电影感开场",
    tag: "文生视频",
    prompt: "黑色背景中一束冷白光逐渐照亮主角侧脸，镜头缓慢推近，空气中有细微尘埃，电影预告片质感。",
  },
  {
    title: "产品揭示",
    tag: "Product",
    prompt: "一件高端科技产品从磨砂玻璃后方被光线揭示，镜头低角度环绕，边缘高光清晰，黑白极简广告风格。",
  },
  {
    title: "连续动作",
    tag: "Scene",
    prompt: "主角穿过雨夜街道，霓虹灯在地面反射，镜头跟拍后转为推近，动作连续自然，写实电影感。",
  },
  {
    title: "角色镜头",
    tag: "Character",
    prompt: "年轻摄影师在天台调试相机，风吹动外套，晨光从城市边缘升起，手持镜头轻微晃动。",
  },
];

const DEFAULT_STATE = {
  screen: "studio",
  prompt:
    "清晨的城市屋顶，一名主角推开天台门，镜头缓慢推近，逆光，电影感。",
  activeMode: "text",
  model: "omni",
  aspectRatio: "16:9",
  duration: "8s",
  outputs: 1,
  cameraName: "推近",
  camera: "slow dolly forward, stable cinematic camera",
  style: "cinematic lighting, high detail, realistic motion",
  voiceReference: "none",
  agentMode: true,
  activeProject: "7月2日镜头实验",
  activeFilter: "videos",
  searchQuery: "",
  filterPanelOpen: false,
  filterType: "all",
  statusFilter: "all",
  sortOrder: "recent",
  assetMenuOpenId: "",
  assetOperationTaskId: "",
  assetOperationMode: "",
  gifExportTaskId: "",
  gifExportProgress: 0,
  gifExportMessage: "",
  gifExportBlobUrl: "",
  shareIncludeInputs: true,
  youtubePublishDraft: {
    title: "",
    description: "",
    visibility: "unlisted",
  },
  selectedTaskId: "",
  uploads: [],
  collections: [],
  activeCollectionId: "",
  tasks: [],
  scene: [],
  activity: [],
  settingsOpen: false,
  flowTvOpen: false,
  generationPanelOpen: false,
  cameraMotionPanelOpen: false,
  generationSessionOpen: false,
  generationHandoffOpen: false,
  activeSessionRootId: "",
  dismissedHandoffRootId: "",
  addMenuOpen: false,
  addMenuQuery: "",
  sceneBuilderOpen: false,
  scenePreviewPlaying: false,
  scenePreviewIndex: 0,
  sceneExportState: "",
  historyPanelOpen: false,
  videoEditPanelOpen: false,
  videoEditTaskId: "",
  editPrompt: "",
  editTrimStart: 0,
  editTrimEnd: 8,
  projectHomeOpen: true,
  composerError: "",
};

const state = loadState();
let currentAbort = null;
let currentGifExportRunId = "";
let pendingFocusTaskId = "";
let pendingGenerationFocus = false;
let persistStorageWarningShown = false;

app.addEventListener("click", handleDelegatedAction);
render();

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const storedTasks = Array.isArray(stored.tasks) ? stored.tasks : [];
    const uploads = Array.isArray(stored.uploads) ? stored.uploads : [];
    const collections = Array.isArray(stored.collections) ? stored.collections : [];
    const activeMode = requiresPromptAssets(stored.activeMode) && !hasPromptImageAssets(uploads) ? "text" : stored.activeMode;
    const activeSessionRootId =
      typeof stored.activeSessionRootId === "string" && storedTasks.some((task) => taskRootId(task) === stored.activeSessionRootId)
        ? stored.activeSessionRootId
        : latestGenerationSessionRootId(storedTasks);
    const migrated = {
      ...DEFAULT_STATE,
      ...stored,
      activeMode: activeMode || DEFAULT_STATE.activeMode,
      model: consumerSafeModelProfile(stored.model),
      settingsOpen: false,
      tasks: storedTasks,
      scene: normalizeScene(Array.isArray(stored.scene) ? stored.scene : []),
      uploads,
      collections,
      activeCollectionId: collections.some((collection) => collection.id === stored.activeCollectionId) ? stored.activeCollectionId : "",
      activity: Array.isArray(stored.activity) ? stored.activity : [],
      searchQuery: typeof stored.searchQuery === "string" ? stored.searchQuery : "",
      filterPanelOpen: false,
      filterType: normalizeChoice(stored.filterType, filterTypeOptions, DEFAULT_STATE.filterType),
      statusFilter: normalizeChoice(stored.statusFilter, statusFilterOptions, DEFAULT_STATE.statusFilter),
      sortOrder: normalizeChoice(stored.sortOrder, sortOrderOptions, DEFAULT_STATE.sortOrder),
      assetMenuOpenId: "",
      assetOperationTaskId: "",
      assetOperationMode: "",
      gifExportTaskId: "",
      gifExportProgress: 0,
      gifExportMessage: "",
      gifExportBlobUrl: "",
      shareIncludeInputs: typeof stored.shareIncludeInputs === "boolean" ? stored.shareIncludeInputs : DEFAULT_STATE.shareIncludeInputs,
      youtubePublishDraft: {
        ...DEFAULT_STATE.youtubePublishDraft,
        ...(stored.youtubePublishDraft && typeof stored.youtubePublishDraft === "object" ? stored.youtubePublishDraft : {}),
      },
      flowTvOpen: false,
      generationPanelOpen: false,
      cameraMotionPanelOpen: false,
      generationSessionOpen: false,
      generationHandoffOpen: false,
      activeSessionRootId,
      dismissedHandoffRootId: typeof stored.dismissedHandoffRootId === "string" ? stored.dismissedHandoffRootId : "",
      addMenuOpen: false,
      addMenuQuery: "",
      sceneBuilderOpen: false,
      scenePreviewPlaying: false,
      scenePreviewIndex: Number.isFinite(Number(stored.scenePreviewIndex)) ? Number(stored.scenePreviewIndex) : 0,
      sceneExportState: typeof stored.sceneExportState === "string" ? stored.sceneExportState : "",
      historyPanelOpen: false,
      videoEditPanelOpen: false,
      videoEditTaskId: "",
      editPrompt: "",
      editTrimStart: 0,
      editTrimEnd: 8,
      projectHomeOpen: Array.isArray(stored.tasks) && stored.tasks.length ? false : true,
      composerError: "",
    };
    return migrated;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function persist() {
  const saved = {
    ...state,
    settingsOpen: false,
    generationPanelOpen: false,
    cameraMotionPanelOpen: false,
    generationSessionOpen: false,
    generationHandoffOpen: false,
    addMenuOpen: false,
    addMenuQuery: "",
    sceneBuilderOpen: false,
    scenePreviewPlaying: false,
    historyPanelOpen: false,
    videoEditPanelOpen: false,
    videoEditTaskId: "",
    editPrompt: "",
    editTrimStart: 0,
    editTrimEnd: 8,
    projectHomeOpen: false,
    filterPanelOpen: false,
    assetMenuOpenId: "",
    assetOperationTaskId: "",
    assetOperationMode: "",
    gifExportTaskId: "",
    gifExportProgress: 0,
    gifExportMessage: "",
    gifExportBlobUrl: "",
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch (error) {
    if (!persistStorageWarningShown) {
      persistStorageWarningShown = true;
      console.warn("Flow2API Studio storage is full; continuing without blocking the current generation.", error);
      state.composerError = state.composerError || "本地缓存空间不足，本次生成会继续进行，但部分素材可能无法长期保存。";
    }
  }
}

function setState(patch) {
  const workspaceScrollTop = preserveWorkspaceScroll(patch);
  Object.assign(state, patch);
  persist();
  render();
  restoreWorkspaceScroll(workspaceScrollTop);
}

function normalizeOutputCount(value) {
  const count = Number(value);
  if (!Number.isFinite(count)) return DEFAULT_STATE.outputs;
  return Math.max(1, Math.min(4, Math.round(count)));
}

function createStableId(prefix = "id") {
  const nativeId = globalThis.crypto?.randomUUID?.();
  if (nativeId) return nativeId;
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${timePart}-${randomPart}`;
}

function handleGenerationError(error) {
  currentAbort = null;
  const message = error?.message || "生成流程没有正常启动";
  state.composerError = `生成没有启动：${message}`;
  addActivity(`生成没有启动：${message}`, "error");
  persist();
  render();
  toast("生成没有启动，错误已显示在输入框上方。");
}

function preserveWorkspaceScroll(patch) {
  if (pendingFocusTaskId) return null;
  const lightweightKeys = new Set([
    "assetMenuOpenId",
    "activeCollectionId",
    "filterPanelOpen",
    "filterType",
    "statusFilter",
    "sortOrder",
    "searchQuery",
    "settingsOpen",
    "generationPanelOpen",
    "cameraMotionPanelOpen",
    "addMenuOpen",
    "addMenuQuery",
    "assetOperationTaskId",
    "assetOperationMode",
    "gifExportTaskId",
    "gifExportProgress",
    "gifExportMessage",
    "gifExportBlobUrl",
    "shareIncludeInputs",
    "youtubePublishDraft",
    "scenePreviewPlaying",
    "scenePreviewIndex",
    "historyPanelOpen",
    "videoEditPanelOpen",
    "videoEditTaskId",
    "editPrompt",
    "editTrimStart",
    "editTrimEnd",
  ]);
  const keys = Object.keys(patch);
  if (!keys.length || !keys.every((key) => lightweightKeys.has(key))) return null;
  return document.querySelector(".workspace")?.scrollTop ?? null;
}

function restoreWorkspaceScroll(scrollTop) {
  if (scrollTop == null) return;
  requestAnimationFrame(() => {
    const workspace = document.querySelector(".workspace");
    if (workspace) workspace.scrollTop = scrollTop;
  });
}

function render() {
  app.innerHTML = `
    <div class="studio-shell ${runningTask() ? "has-running-task" : ""} ${shouldShowGenerationHandoff() ? "has-generation-handoff" : ""}">
      ${renderTopBar()}
      <main class="studio-main">
        ${renderRail()}
        <section class="workspace" aria-label="视频创作工作区">
          ${renderWorkspaceHeader()}
          ${renderSceneStrip()}
          ${renderRunDock()}
          ${renderResultArea()}
          ${renderComposer()}
        </section>
        ${renderInspector()}
      </main>
      ${state.settingsOpen ? renderSettingsPanel() : ""}
      ${state.generationPanelOpen ? renderGenerationPanel() : ""}
      ${state.cameraMotionPanelOpen ? renderCameraMotionPanel() : ""}
        ${state.generationSessionOpen && !shouldShowGenerationHandoff() ? renderGenerationSessionPanel() : ""}
      ${state.filterPanelOpen ? renderFilterPanel() : ""}
      ${state.addMenuOpen ? renderAddMenu() : ""}
      ${state.sceneBuilderOpen ? renderSceneBuilderPanel() : ""}
      ${state.historyPanelOpen ? renderHistoryPanel() : ""}
      ${state.videoEditPanelOpen ? renderVideoEditPanel() : ""}
      ${state.assetOperationMode ? renderAssetOperationPanel() : ""}
      ${state.gifExportTaskId ? renderGifExportPanel() : ""}
      ${state.projectHomeOpen ? renderProjectHome() : ""}
      ${state.flowTvOpen ? renderFlowTvPanel() : ""}
      ${state.assetMenuOpenId ? `<div class="menu-backdrop" data-action="close-asset-menu"></div>` : ""}
      ${renderToastHost()}
    </div>
  `;

  bindEvents();
  focusPendingGenerationAnchor();
  focusPendingTask();
}

function renderTopBar() {
  return `
    <header class="topbar">
      <button class="brand" data-action="open-project-home" aria-label="打开项目">
        <span class="brand-mark">F</span>
        <span>Flow2API</span>
      </button>
      <nav class="breadcrumbs" aria-label="项目路径">
        <span>Flow</span>
        <span>/</span>
        <span>${escapeHtml(formatDate(new Date()))}</span>
        <span>/</span>
        <strong>场景构建器</strong>
      </nav>
      <div class="top-actions">
        ${renderTopStatus()}
        <button class="plain-button" data-action="show-tv">Flow TV</button>
        <button class="icon-button" data-action="health" title="检查 API">
          <span class="material-symbols-rounded">cloud_done</span>
        </button>
        <button class="icon-button" data-action="open-help" title="帮助">
          <span class="material-symbols-rounded">help</span>
        </button>
        <button class="icon-button" data-action="open-generation-panel" title="生成设置">
          <span class="material-symbols-rounded">tune</span>
        </button>
        <span class="account-pill">已连接</span>
      </div>
    </header>
  `;
}

function renderTopStatus() {
  const activeCount = state.tasks.filter((task) => task.status === "running").length;
  if (activeCount) {
    return `
      <button class="top-run-pill" data-action="open-generation-session">
        <span class="live-dot"></span>
        <span>${activeCount} 个视频生成中</span>
      </button>
    `;
  }
  const complete = state.tasks.find((task) => task.status === "complete");
  if (complete) {
    return `
      <button class="top-run-pill is-complete" data-action="show-results" data-task-id="${complete.id}">
        <span class="material-symbols-rounded">movie</span>
        <span>查看最新视频</span>
      </button>
    `;
  }
  return "";
}

function renderProjectHome() {
  const recentTasks = state.tasks.filter((task) => task.videoUrl).slice(0, 4);
  const projects = projectSeeds.includes(state.activeProject) ? projectSeeds : [state.activeProject, ...projectSeeds];
  return `
    <div class="project-home" role="dialog" aria-label="Flow 项目">
      <div class="project-home-shell">
        <header class="project-home-head">
          <div>
            <span class="brand-mark">F</span>
            <strong>Flow2API</strong>
          </div>
          <button class="icon-button" data-action="close-project-home" title="进入当前项目">
            <span class="material-symbols-rounded">close</span>
          </button>
        </header>

        <section class="project-home-hero">
          <div>
            <span>Google Flow 风格视频工作台</span>
            <h1>选择项目，开始生成视频。</h1>
            <p>用中文提示词创建视频，管理素材、历史版本和场景时间线。</p>
          </div>
          ${renderFlowHeroPreview()}
          <div class="project-home-actions">
            <button class="primary-action" data-action="create-project-from-home">
              <span class="material-symbols-rounded">add</span>
              <span>新建项目</span>
            </button>
            <button class="primary-action" data-action="start-flow-create">
              <span class="material-symbols-rounded">auto_awesome</span>
              <span>直接生成视频</span>
            </button>
            <button class="soft-button" data-action="close-project-home">
              <span class="material-symbols-rounded">arrow_forward</span>
              <span>进入当前项目</span>
            </button>
          </div>
        </section>

        ${renderFlowCapabilityDock("home")}

        <section class="project-home-section">
          <div class="project-home-title">
            <span>最近项目</span>
            <small>${projects.length} 个项目</small>
          </div>
          <div class="project-home-grid">
            ${projects
              .slice(0, 6)
              .map((name) => renderProjectHomeCard(name))
              .join("")}
          </div>
        </section>

        <section class="project-home-section">
          <div class="project-home-title">
            <span>最近生成</span>
            <small>${recentTasks.length ? "可直接继续编辑" : "生成后会出现在这里"}</small>
          </div>
          <div class="project-home-recents">
            ${
              recentTasks.length
                ? recentTasks.map((task) => renderProjectHomeRecent(task)).join("")
                : `<div class="project-home-empty">
                    <span class="material-symbols-rounded">movie</span>
                    <strong>还没有生成视频</strong>
                    <p>打开项目后写提示词，结果会保存在项目素材里。</p>
                  </div>`
            }
          </div>
        </section>
      </div>
    </div>
  `;
}

function renderProjectHomeCard(name) {
  const projectTasks = state.tasks.filter((task) => task.title.includes(name) || state.activeProject === name);
  const latest = projectTasks[0] || state.tasks[0];
  return `
    <button class="project-home-card ${state.activeProject === name ? "is-active" : ""}" data-action="open-project" data-project="${escapeAttr(name)}">
      <span class="material-symbols-rounded">folder</span>
      <strong>${escapeHtml(name)}</strong>
      <small>${projectTasks.length || (state.activeProject === name ? state.tasks.length : 0)} 个视频 · ${latest ? escapeHtml(formatTime(latest.createdAt)) : "未开始"}</small>
    </button>
  `;
}

function renderProjectHomeRecent(task) {
  return `
    <button class="project-home-recent" data-action="show-results" data-task-id="${task.id}">
      <span class="recent-thumb">
        <video src="${escapeAttr(task.videoUrl)}" muted playsinline preload="metadata"></video>
      </span>
      <span>
        <strong>${escapeHtml(shortText(task.title, 42))}</strong>
        <small>${escapeHtml(task.duration)} · ${escapeHtml(task.aspectRatio)} · ${escapeHtml(formatTime(task.createdAt))}</small>
      </span>
    </button>
  `;
}

function renderFlowHeroPreview() {
  const latest = state.tasks.find((task) => task.videoUrl) || selectedTask();
  return `
    <div class="flow-hero-preview" aria-label="Flow 视频预览">
      <div class="flow-preview-stage">
        ${
          latest?.videoUrl
            ? `<video src="${escapeAttr(latest.videoUrl)}" muted playsinline loop autoplay preload="metadata"></video>`
            : `<div class="flow-preview-empty">
                <span class="material-symbols-rounded">movie</span>
                <strong>视频画面会在这里出现</strong>
              </div>`
        }
        <span class="flow-preview-sweep"></span>
      </div>
      <div class="flow-preview-caption">
        <span>Gemini Omni Flash</span>
        <strong>${escapeHtml(shortText(latest?.title || "中文提示词生成电影感视频", 34))}</strong>
      </div>
    </div>
  `;
}

function renderFlowCapabilityDock(context = "workspace") {
  return `
    <section class="flow-capability-dock ${context === "home" ? "is-home" : ""}" aria-label="Flow 创作路径">
      ${flowCapabilitySteps
        .map(
          (step, index) => `
            <article class="flow-capability-card" style="--flow-card-index: ${index}">
              <span class="flow-capability-kicker">${escapeHtml(step.kicker)}</span>
              <span class="material-symbols-rounded">${escapeHtml(step.icon)}</span>
              <strong>${escapeHtml(step.label)}</strong>
              <p>${escapeHtml(step.helper)}</p>
            </article>
          `,
        )
        .join("")}
    </section>
  `;
}

function renderRail() {
  const activeCount = state.tasks.filter((task) => task.status === "running").length;
  return `
    <aside class="project-rail" aria-label="项目与素材">
      <button class="new-project" data-action="new-project">
        <span class="material-symbols-rounded">add</span>
        <span>新建项目</span>
      </button>

      <section class="rail-section">
        <div class="rail-title">素材库</div>
        ${assetFilters
          .map(
            ([id, label]) => {
              const count = filterCount(id);
              return `
              <button class="project-row ${state.activeFilter === id ? "is-selected" : ""}" data-action="set-filter" data-filter="${id}">
                <span class="status-dot ${id === "videos" ? "is-ready" : ""}"></span>
                <span>${label}</span>
                ${count ? `<small>${count}</small>` : ""}
              </button>
            `;
            },
          )
          .join("")}
      </section>

      <section class="rail-section">
        <div class="rail-title">项目</div>
        ${projectSeeds
          .map(
            (name) => `
              <button class="project-row ${state.activeProject === name ? "is-selected" : ""}" data-action="open-project" data-project="${escapeAttr(name)}">
                <span class="material-symbols-rounded">folder</span>
                <span>${escapeHtml(name)}</span>
              </button>
            `,
          )
          .join("")}
      </section>

      <section class="rail-section">
        <div class="rail-title">生成任务 ${activeCount ? `<strong>${activeCount}</strong>` : ""}</div>
        ${
          state.tasks.length
            ? state.tasks
                .slice(0, 8)
                .map((task) => renderTaskRow(task))
                .join("")
            : `<div class="rail-empty">还没有生成结果</div>`
        }
      </section>

      <section class="rail-section prompt-ideas">
        <div class="rail-title">提示词灵感</div>
        ${promptIdeas
          .map(
            (prompt) => `
              <button class="idea-row" data-action="use-sample" data-prompt="${escapeAttr(prompt)}">
                ${escapeHtml(shortText(prompt, 38))}
              </button>
            `,
          )
          .join("")}
      </section>
    </aside>
  `;
}

function filterCount(id) {
  if (id === "all") return state.tasks.length + state.uploads.length + state.scene.length + state.collections.length;
  if (id === "videos") return state.tasks.length;
  if (id === "images") return imageUploads().length;
  if (id === "characters") return imageUploads().length;
  if (id === "uploads") return state.uploads.length;
  if (id === "scenes") return state.scene.length;
  return 0;
}

function renderTaskRow(task) {
  return `
    <button class="task-row ${state.selectedTaskId === task.id ? "is-selected" : ""}" data-action="select-task" data-task-id="${task.id}">
      <span class="task-state ${task.status}"></span>
      <span>
        <strong>${escapeHtml(shortText(task.title, 24))}</strong>
        <small>${escapeHtml(statusLabel(task))}</small>
      </span>
    </button>
  `;
}

function renderWorkspaceHeader() {
  return `
    <div class="workspace-header">
      <div>
        <div class="eyebrow">${escapeHtml(modelLabel(state.model))} 视频工作区</div>
        <h1>${escapeHtml(state.activeProject)}</h1>
      </div>
      <div class="workspace-tools">
        <label class="search-field">
          <span class="material-symbols-rounded">search</span>
          <input type="search" placeholder="搜索项目素材" aria-label="搜索项目素材" value="${escapeAttr(state.searchQuery)}" data-action="set-search-query" />
        </label>
        <button class="soft-button filter-trigger ${hasActivePanelFilters() ? "is-active" : ""}" data-action="toggle-filter-panel">
          <span class="material-symbols-rounded">filter_list</span>
          <span>筛选</span>
          ${hasActivePanelFilters() ? `<em>${escapeHtml(activeFilterSummary())}</em>` : ""}
        </button>
        <button class="soft-button" data-action="export-json">
          <span class="material-symbols-rounded">download</span>
          <span>导出记录</span>
        </button>
        <button class="soft-button" data-action="clear-history">
          <span class="material-symbols-rounded">delete</span>
          <span>清空</span>
        </button>
      </div>
    </div>
  `;
}

function renderSceneStrip() {
  const total = formatSceneTotal(state.scene);
  return `
    <section class="scene-strip" aria-label="场景时间线">
      <div class="scene-strip-head">
        <div>
          <span>${formatDate(new Date())}</span>
          <strong>Scenebuilder</strong>
          <small>${state.scene.length} 个片段 · ${escapeHtml(total)}</small>
        </div>
        <button class="scene-builder-open" data-action="open-scene-builder">
          <span class="material-symbols-rounded">view_timeline</span>
          <span>编排</span>
        </button>
      </div>
      <div class="scene-clips">
        ${
          state.scene.length
            ? state.scene
                .map(
                  (clip, index) => `
                    <article class="scene-clip">
                      <button data-action="select-task" data-task-id="${clip.taskId}">
                        <span>${index + 1}</span>
                        <strong>${escapeHtml(shortText(clip.title, 36))}</strong>
                        <small>${escapeHtml(formatClipSeconds(sceneClipLength(clip)))} · ${escapeHtml(clip.aspectRatio)}</small>
                      </button>
                      <button class="scene-remove" data-action="remove-scene" data-index="${index}" title="移除片段">
                        <span class="material-symbols-rounded">close</span>
                      </button>
                    </article>
                  `,
                )
                .join("")
            : `<div class="scene-empty">
                <span class="material-symbols-rounded">movie</span>
                <span>生成视频后点击“加入场景”，这里会变成你的剪辑时间线。</span>
              </div>`
        }
        <button class="scene-add" data-action="focus-prompt">
          <span class="material-symbols-rounded">add</span>
        </button>
      </div>
    </section>
  `;
}

function renderRunDock() {
  const tasks = state.tasks.slice(0, 4);
  if (!tasks.length) {
    return `
      ${renderFlowCapabilityDock()}
      <section class="flow-start-guide" aria-label="Flow 创建步骤">
        <article class="guide-card is-active">
          <span>1</span>
          <strong>描述镜头</strong>
          <p>写清主体、动作、环境、光线和风格。</p>
        </article>
        <article class="guide-card">
          <span>2</span>
          <strong>选择 Video</strong>
          <p>切换模型、画幅、数量和时长。</p>
        </article>
        <article class="guide-card">
          <span>3</span>
          <strong>添加参考</strong>
          <p>用图片作为角色、首尾帧或素材。</p>
        </article>
        <article class="guide-card">
          <span>4</span>
          <strong>生成并继续</strong>
          <p>结果会在这里出现，可延展或加入场景。</p>
        </article>
      </section>
    `;
  }

  const primary = runningTask() || selectedTask() || tasks[0];
  return `
    ${renderFlowCapabilityDock()}
    ${renderFlowRunCommander(primary, tasks)}
    <section class="run-dock ${primary.status}" aria-label="生成状态">
      <div class="run-dock-main">
        <div class="run-orb ${primary.status}">
          <span class="material-symbols-rounded">${runIcon(primary)}</span>
        </div>
        <div class="run-copy">
          <div class="run-kicker">${escapeHtml(runKicker(primary))}</div>
          <strong>${escapeHtml(runTitle(primary))}</strong>
          <p>${escapeHtml(primary.message || runHint(primary))}</p>
          <div class="run-track" aria-label="生成进度">
            <span style="width: ${Math.max(2, Math.min(100, primary.progress || 2))}%"></span>
          </div>
        </div>
        <div class="run-actions">
          <button data-action="show-results" data-task-id="${primary.id}">
            <span class="material-symbols-rounded">visibility</span>
            <span>查看结果</span>
          </button>
          ${
            primary.status === "running"
              ? `<button data-action="stop-generation">
                  <span class="material-symbols-rounded">stop</span>
                  <span>停止</span>
                </button>`
              : `<button data-action="retry-task" data-task-id="${primary.id}">
                  <span class="material-symbols-rounded">refresh</span>
                  <span>再次生成</span>
                </button>`
          }
        </div>
      </div>
      <div class="run-queue">
        ${tasks.map((task) => renderRunQueueCard(task)).join("")}
      </div>
    </section>
  `;
}

function flowRunCommanderState(primary, tasks = generationSessionTasks()) {
  const scopedTasks = tasks.length ? tasks : [primary].filter(Boolean);
  const summary = sessionProgressSummary(scopedTasks);
  const running = scopedTasks.some((task) => task.status === "running");
  const failed = scopedTasks.some((task) => task.status === "error");
  const ready = scopedTasks.some((task) => task.videoUrl);
  const activeIndex = ready ? 3 : running ? 2 : failed ? 2 : 1;
  const focusTask = scopedTasks.find((task) => task.status === "running") || scopedTasks.find((task) => task.videoUrl) || primary || scopedTasks[0];
  const label = running
    ? "正在生成，输出会固定在下方主舞台"
    : ready
      ? "最新视频已就绪，可以继续创作"
      : failed
        ? "任务需要处理，失败原因会留在输出卡片上"
        : "任务已创建，等待输出";
  return {
    activeIndex,
    focusTask,
    label,
    progress: summary?.progress ?? Math.round(primary?.progress || 0),
    running,
    ready,
    failed,
    total: scopedTasks.length,
  };
}

function renderFlowRunCommander(primary, tasks = []) {
  const commander = flowRunCommanderState(primary, generationSessionTasks().length ? generationSessionTasks() : tasks);
  const focusTask = commander.focusTask || primary;
  const hasReadyOutput = commander.ready;
  return `
    <section class="flow-run-commander ${commander.running ? "is-running" : hasReadyOutput ? "is-ready" : commander.failed ? "has-error" : ""}" data-flow-run-commander aria-live="polite">
      <div class="flow-commander-head">
        <div>
          <span>Flow / 生成</span>
          <strong>${escapeHtml(commander.label)}</strong>
          <p>${escapeHtml(commander.total)} 个输出 · ${escapeHtml(Math.round(commander.progress))}% · 点击“看输出”会定位到生成卡片。</p>
        </div>
        <div class="flow-commander-actions">
          <button class="primary-action" data-action="focus-generation-results" data-task-id="${focusTask?.id || ""}">
            <span class="material-symbols-rounded">my_location</span>
            <span>看输出</span>
          </button>
          <button data-action="jump-to-composer">
            <span class="material-symbols-rounded">edit</span>
            <span>继续写提示词</span>
          </button>
          ${
            commander.running
              ? `<button data-action="stop-generation">
                  <span class="material-symbols-rounded">stop</span>
                  <span>停止</span>
                </button>`
              : `<button data-action="open-scene-builder" ${hasReadyOutput ? "" : "disabled"}>
                  <span class="material-symbols-rounded">video_library</span>
                  <span>进入 Scenebuilder</span>
                </button>`
          }
        </div>
      </div>
      <div class="flow-commander-steps">
        ${flowRunCommanderSteps
          .map(
            (step, index) => `
              <div class="flow-run-step ${index < commander.activeIndex ? "is-complete" : ""} ${index === commander.activeIndex ? "is-active" : ""}" data-flow-run-step="${escapeAttr(step.id)}">
                <span class="material-symbols-rounded">${escapeHtml(step.icon)}</span>
                <strong>${escapeHtml(step.label)}</strong>
                <small>${escapeHtml(step.helper)}</small>
              </div>
            `,
          )
          .join("")}
      </div>
      <div class="flow-commander-output-anchor">
        <span class="material-symbols-rounded">${hasReadyOutput ? "play_circle" : "near_me"}</span>
        <strong>${hasReadyOutput ? "视频已经在生成主舞台" : "输出会先出现在生成主舞台"}</strong>
        <small>${hasReadyOutput ? "播放、精修、下载和加入场景都在同一张输出卡完成。" : "等待时你可以继续写提示词，当前任务不会丢。"} </small>
      </div>
    </section>
  `;
}

function renderRunQueueCard(task) {
  return `
    <button class="run-queue-card ${state.selectedTaskId === task.id ? "is-selected" : ""}" data-action="show-results" data-task-id="${task.id}">
      <span class="run-card-state ${task.status}"></span>
      <strong>${escapeHtml(shortText(task.title, 30))}</strong>
      <small>${escapeHtml(statusLabel(task))} · ${Math.round(task.progress || 0)}%</small>
    </button>
  `;
}

function renderGenerationLocationBar(selected, tasks) {
  if (!state.tasks.length) return "";

  const sessionTasks = generationSessionTasks();
  const hasVideo = state.tasks.some((task) => task.videoUrl);
  const running = runningTask();
  const focusTask = running || selected || sessionTasks[0] || tasks[0] || state.tasks[0];
  const summary = sessionTasks.length ? sessionProgressSummary(sessionTasks) : null;
  const title = running ? "正在生成，视频会出现在这里" : hasVideo ? "最新视频已经在这里" : "视频结果区";
  const note = running
    ? "不要离开这个结果区，进度、预览和失败原因会实时更新。"
    : hasVideo
      ? "继续保存帧、延展视频，或加入 Scenebuilder 组成完整片段。"
      : "点击生成后，本次任务会先显示排队和生成进度。";

  return `
    <section class="generation-location-bar ${running ? "is-running" : hasVideo ? "is-ready" : ""}" data-generation-location aria-live="polite">
      <div class="generation-location-icon">
        <span class="material-symbols-rounded">${running ? "auto_awesome" : hasVideo ? "movie" : "near_me"}</span>
      </div>
      <div class="generation-location-copy">
        <span>当前位置 / 视频结果</span>
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(summary?.label || `${state.tasks.length} 个视频任务`)} · ${escapeHtml(note)}</p>
      </div>
      <div class="generation-location-actions">
        <button data-action="focus-generation-results" data-task-id="${focusTask?.id || ""}">
          <span class="material-symbols-rounded">my_location</span>
          <span>定位结果</span>
        </button>
        <button data-action="open-scene-builder" ${hasVideo ? "" : "disabled"}>
          <span class="material-symbols-rounded">video_library</span>
          <span>打开 Scenebuilder</span>
        </button>
      </div>
    </section>
  `;
}

function renderResultArea() {
  const selected = selectedTask();
  const tasks = filteredTasks();
  if (state.activeFilter === "all") {
    return renderProjectAssetBoard();
  }
  if (["images", "characters", "uploads"].includes(state.activeFilter)) {
    return renderAssetLibrary();
  }
  return `
    <section class="result-area generation-anchor" data-generation-anchor aria-label="生成结果">
      ${renderGenerationHandoff()}
      ${renderGenerationLocationBar(selected, tasks)}
      ${renderGenerationNextStepDock(selected)}
      ${renderTaskBanner(selected)}
      ${renderHeroViewer(selected)}
      <div class="result-list-head">
        <div>
          <span>生成结果</span>
          <strong>${tasks.length}</strong>
        </div>
        <div class="result-hint">${runningTask() ? "任务运行中，结果会自动出现在这里" : "选择一个结果继续编辑"}</div>
      </div>
      <div class="result-grid">
        ${
          tasks.length
            ? tasks.map((task) => renderResultCard(task)).join("")
            : state.searchQuery
              ? renderSearchEmpty()
              : renderEmptyResults()
        }
      </div>
    </section>
  `;
}

function renderAssetLibrary() {
  const assets = filterBySearch(
    state.activeFilter === "images" || state.activeFilter === "characters" ? imageUploads() : state.uploads,
  );
  const title = state.activeFilter === "images" ? "图片素材" : state.activeFilter === "characters" ? "角色参考" : "上传素材";
  return `
    <section class="result-area asset-library" aria-label="${escapeAttr(title)}">
      <div class="asset-library-head">
        <div>
          <span>${escapeHtml(title)}</span>
          <strong>${assets.length}</strong>
        </div>
        <label class="soft-button file-chip">
          <span class="material-symbols-rounded">upload</span>
          <span>上传素材</span>
          <input type="file" accept="image/*" multiple data-upload-input />
        </label>
      </div>
      <div class="asset-grid">
        ${
          assets.length
            ? assets.map((asset) => renderAssetCard(asset)).join("")
            : state.searchQuery
              ? renderSearchEmpty()
              : renderEmptyAssets()
        }
      </div>
    </section>
  `;
}

function renderProjectAssetBoard() {
  const collection = currentCollection();
  const items = projectAssetItems(collection?.id);
  return `
    <section class="result-area asset-board" aria-label="Flow asset grid">
      <div class="asset-board-head">
        <div>
          <span>Flow asset grid</span>
          <h2>${escapeHtml(collection?.name || "全部媒体")}</h2>
          <p>${
            collection
              ? `这个 Collection 里有 ${collection.itemIds?.length || 0} 个视频或上传素材，可继续打开、下载或加入场景。`
              : "在一个项目资产网格里查找视频、图片、上传素材、Scenes 和 Collections。"
          }</p>
        </div>
        <div class="asset-board-toolbar">
          ${
            collection
              ? `<button class="soft-button" data-action="close-collection">
                  <span class="material-symbols-rounded">arrow_back</span>
                  <span>全部媒体</span>
                </button>`
              : ""
          }
          <button class="soft-button" data-action="toggle-filter-panel">
            <span class="material-symbols-rounded">filter_list</span>
            <span>筛选</span>
          </button>
          <button class="soft-button" data-action="create-collection">
            <span class="material-symbols-rounded">create_new_folder</span>
            <span>新建集合</span>
          </button>
          <label class="soft-button file-chip">
            <span class="material-symbols-rounded">upload</span>
            <span>上传素材</span>
            <input type="file" accept="image/*,video/*" multiple data-upload-input />
          </label>
        </div>
      </div>
      <div class="asset-board-summary">
        <span>${items.length} 个资产</span>
        <span>${state.collections.length} 个集合</span>
        <span>${state.scene.length} 个场景片段</span>
      </div>
      <div class="asset-board-grid">
        ${
          items.length
            ? items.map((item) => renderProjectAssetBoardCard(item)).join("")
            : state.searchQuery
              ? renderSearchEmpty()
              : renderEmptyAssets()
        }
      </div>
    </section>
  `;
}

function currentCollection(id = state.activeCollectionId) {
  return state.collections.find((collection) => collection.id === id) || null;
}

function collectionContainsItem(collection, itemKey) {
  return Boolean(collection?.itemIds?.includes(itemKey));
}

function projectAssetItems(collectionId = state.activeCollectionId) {
  const collection = currentCollection(collectionId);
  const collections = state.collections.map((collection) => ({
    ...collection,
    type: "collection",
    itemKey: `collection:${collection.id}`,
    title: collection.name,
    name: collection.name,
    message: `${collection.itemIds?.length || 0} 个资产`,
    updatedAt: collection.updatedAt || collection.createdAt,
  }));
  const videos = state.tasks.map((task) => ({
    type: "video",
    itemKey: `video:${task.id}`,
    id: task.id,
    title: task.title,
    name: task.title,
    prompt: task.prompt,
    task,
    updatedAt: task.completedAt || task.updatedAt || task.createdAt,
  }));
  const uploads = state.uploads.map((asset) => ({
    type: "upload",
    itemKey: `upload:${asset.id}`,
    id: asset.id,
    title: asset.name,
    name: asset.name,
    prompt: asset.role || assetKind(asset),
    asset,
    updatedAt: asset.createdAt || "",
  }));
  const scenes = state.scene.length
    ? [
        {
          type: "scene",
          itemKey: "scene:current-scene",
          id: "current-scene",
          title: "Scenebuilder 场景",
          name: "Scenebuilder 场景",
          prompt: "当前场景时间线",
          message: `${state.scene.length} 个片段 · ${formatSceneTotal(state.scene)}`,
          updatedAt: new Date().toISOString(),
        },
      ]
    : [];
  const allItems = collection
    ? [...videos, ...uploads, ...scenes].filter((item) => collectionContainsItem(collection, item.itemKey))
    : [...collections, ...videos, ...uploads, ...scenes];
  return filterBySearch(allItems).sort((a, b) => {
    const timeA = new Date(a.updatedAt || 0).getTime();
    const timeB = new Date(b.updatedAt || 0).getTime();
    return timeB - timeA;
  });
}

function renderProjectAssetBoardCard(item) {
  if (item.type === "collection") return renderCollectionCard(item);
  if (item.type === "video") return renderVideoAssetBoardCard(item.task);
  if (item.type === "upload") return renderUploadAssetBoardCard(item.asset);
  return renderSceneAssetBoardCard(item);
}

function renderCollectionCard(collection) {
  const count = collection.itemIds?.length || 0;
  return `
    <article class="asset-board-card collection-card">
      <button class="asset-board-preview" data-action="open-collection" data-collection-id="${collection.id}">
        <span class="material-symbols-rounded">folder</span>
        <strong>${escapeHtml(shortText(collection.name, 38))}</strong>
        <small>${count} 个资产</small>
      </button>
      <div class="asset-board-copy">
        <span>Collection</span>
        <strong>${escapeHtml(shortText(collection.name, 42))}</strong>
        <small>${escapeHtml(formatTime(collection.updatedAt || collection.createdAt))}</small>
      </div>
    </article>
  `;
}

function renderVideoAssetBoardCard(task) {
  const videoDisabled = task.videoUrl ? "" : "disabled";
  return `
    <article class="asset-board-card">
      <button class="asset-board-preview" data-action="select-task" data-task-id="${task.id}">
        ${
          task.videoUrl
            ? `<video src="${escapeAttr(task.videoUrl)}" poster="${escapeAttr(taskPoster(task))}" muted playsinline preload="metadata"></video>`
            : `<span class="material-symbols-rounded">${task.status === "error" ? "error" : "hourglass_top"}</span>`
        }
      </button>
      <div class="asset-board-copy">
        <span>Video · ${escapeHtml(statusLabel(task))}</span>
        <strong>${escapeHtml(shortText(task.title, 42))}</strong>
        <small>${escapeHtml(task.duration)} · ${escapeHtml(task.aspectRatio)}</small>
      </div>
      <div class="asset-board-actions">
        <button data-action="select-task" data-task-id="${task.id}">打开</button>
        <button data-action="add-task-to-collection" data-task-id="${task.id}">加入集合</button>
        <button data-action="download-task" data-task-id="${task.id}" ${videoDisabled}>下载</button>
      </div>
    </article>
  `;
}

function renderUploadAssetBoardCard(asset) {
  const index = state.uploads.findIndex((item) => item.id === asset.id);
  const isImage = asset.dataUrl?.startsWith("data:image/");
  const isVideo = asset.dataUrl?.startsWith("data:video/");
  return `
    <article class="asset-board-card">
      <button class="asset-board-preview" data-action="use-asset-mode" data-index="${index}">
        ${
          isImage
            ? `<img src="${escapeAttr(asset.dataUrl)}" alt="${escapeAttr(asset.name)}" />`
            : isVideo
              ? `<video src="${escapeAttr(asset.dataUrl)}" muted playsinline preload="metadata"></video>`
              : `<span class="material-symbols-rounded">draft</span>`
        }
      </button>
      <div class="asset-board-copy">
        <span>${escapeHtml(assetKind(asset))}</span>
        <strong>${escapeHtml(shortText(asset.name, 42))}</strong>
        <small>${escapeHtml(formatBytes(asset.size))}</small>
      </div>
      <div class="asset-board-actions">
        <button data-action="use-asset-mode" data-index="${index}">用于生成</button>
        <button data-action="add-upload-to-collection" data-index="${index}">加入集合</button>
        <button data-action="remove-upload" data-index="${index}">移除</button>
      </div>
    </article>
  `;
}

function renderSceneAssetBoardCard(item) {
  return `
    <article class="asset-board-card">
      <button class="asset-board-preview" data-action="open-scene-builder">
        <span class="material-symbols-rounded">video_library</span>
        <strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(item.message)}</small>
      </button>
      <div class="asset-board-copy">
        <span>Scene</span>
        <strong>${escapeHtml(item.title)}</strong>
        <small>${escapeHtml(item.message)}</small>
      </div>
      <div class="asset-board-actions">
        <button data-action="open-scene-builder">打开</button>
        <button data-action="download-scene">下载场景包</button>
      </div>
    </article>
  `;
}

function renderAssetCard(asset) {
  const index = state.uploads.findIndex((item) => item.id === asset.id);
  const isImage = asset.dataUrl?.startsWith("data:image/");
  const isVideo = asset.dataUrl?.startsWith("data:video/");
  return `
    <article class="asset-card">
      <button class="asset-preview" data-action="use-asset-mode" data-index="${index}">
        ${
          isImage
            ? `<img src="${escapeAttr(asset.dataUrl)}" alt="${escapeAttr(asset.name)}" />`
            : isVideo
              ? `<video src="${escapeAttr(asset.dataUrl)}" muted playsinline preload="metadata"></video>`
              : `<span class="material-symbols-rounded">draft</span>`
        }
      </button>
      <div class="asset-copy">
        <strong>${escapeHtml(shortText(asset.name, 42))}</strong>
        <span>${escapeHtml(assetKind(asset))} · ${formatBytes(asset.size)}</span>
      </div>
      <div class="asset-actions">
        <button data-action="use-asset-mode" data-index="${index}">用于生成</button>
        <button data-action="add-upload-to-collection" data-index="${index}">加入集合</button>
        <button data-action="remove-upload" data-index="${index}">移除</button>
      </div>
    </article>
  `;
}

function renderEmptyAssets() {
  return `
    <div class="empty-results">
      <span class="material-symbols-rounded">add_photo_alternate</span>
      <strong>还没有参考素材</strong>
      <p>上传图片后，可以用于首尾帧成片或素材成片。</p>
    </div>
  `;
}

function renderTaskBanner(task) {
  if (!task) {
    return `
      <div class="task-banner is-idle">
        <span class="material-symbols-rounded">auto_awesome</span>
        <div>
          <strong>等待生成</strong>
          <small>填写提示词并点击“生成视频”，任务会立刻出现在这里。</small>
        </div>
      </div>
    `;
  }

  return `
    <div class="task-banner ${task.status}">
      <span class="task-state ${task.status}"></span>
      <div>
        <strong>${escapeHtml(statusLabel(task))} · ${escapeHtml(task.title)}</strong>
        <small>${escapeHtml(task.message || "等待中")}</small>
      </div>
      <div class="banner-progress" aria-label="任务进度">
        <span style="width: ${Math.max(2, Math.min(100, task.progress || 2))}%"></span>
      </div>
      <em>${Math.round(task.progress || 0)}%</em>
    </div>
  `;
}

function renderHeroViewer(task) {
  if (!task) {
    return `
      <div class="hero-viewer is-empty">
        <div class="viewer-art">
          <div class="viewer-line"></div>
          <div class="viewer-core">
            <span class="material-symbols-rounded">play_arrow</span>
          </div>
        </div>
        <div class="viewer-copy">
          <span>准备创作</span>
          <h2>写下镜头，选择视频模式，然后生成。</h2>
          <p>任务开始后会立即出现在这里，并显示排队、生成、完成或失败状态。</p>
        </div>
      </div>
    `;
  }

  return `
    <div class="hero-viewer" data-task-id="${task.id}">
      <div class="viewer-media">
        ${
          task.videoUrl
            ? `<video src="${escapeAttr(task.videoUrl)}" poster="${escapeAttr(taskPoster(task))}" controls playsinline preload="metadata"></video>`
            : `<div class="video-pending">
                <div class="orbital-loader"></div>
                <span>${escapeHtml(statusLabel(task))}</span>
              </div>`
        }
        <div class="media-toolbar">
          <span>${escapeHtml(task.duration)} · ${escapeHtml(task.aspectRatio)}</span>
          <span>${escapeHtml(modelLabel(task.model))}</span>
        </div>
      </div>
      <div class="viewer-details">
        <div class="task-meta">
          <span>${escapeHtml(modeLabel(task.mode))}</span>
          <span>${escapeHtml(formatTime(task.createdAt))}</span>
        </div>
        <h2>${escapeHtml(task.title)}</h2>
        <p>${escapeHtml(task.prompt)}</p>
        ${renderStackStrip(task)}
        ${renderProgress(task)}
        ${renderFlowNextStepActions(task, "viewer")}
        <div class="viewer-actions result-action-row">
          <button class="primary-action" data-action="add-scene" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
            <span class="material-symbols-rounded">playlist_add</span>
            <span>加入场景</span>
          </button>
          <button class="soft-button" data-action="extend-task" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
            <span class="material-symbols-rounded">auto_awesome_motion</span>
            <span>延展</span>
          </button>
          <button class="soft-button" data-action="download-task" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
            <span class="material-symbols-rounded">download</span>
            <span>下载</span>
          </button>
          <button class="soft-button" data-action="share-task" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
            <span class="material-symbols-rounded">ios_share</span>
            <span>分享</span>
          </button>
          <button class="soft-button" data-action="open-history-panel" data-task-id="${task.id}">
            <span class="material-symbols-rounded">history</span>
            <span>历史</span>
          </button>
          <button class="soft-button" data-action="save-frame-to-assets" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
            <span class="material-symbols-rounded">add_photo_alternate</span>
            <span>存帧</span>
          </button>
          <button class="soft-button" data-action="copy-prompt" data-task-id="${task.id}">
            <span class="material-symbols-rounded">content_copy</span>
            <span>复制提示词</span>
          </button>
          <button class="soft-button danger-action" data-action="delete-task" data-task-id="${task.id}">
            <span class="material-symbols-rounded">delete</span>
            <span>删除</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderStackStrip(task) {
  if (!task) return "";
  const stack = taskStack(task);
  const activeIndex = Math.max(0, stack.findIndex((item) => item.id === task.id));
  return `
    <div class="stack-strip" aria-label="Stack 历史版本">
      <div class="stack-strip-head">
        <span>Stack</span>
        <strong>${activeIndex + 1}/${stack.length}</strong>
      </div>
      <div class="stack-items">
        ${stack
          .map(
            (item, index) => `
              <button class="stack-item ${item.id === task.id ? "is-selected" : ""}" data-action="show-results" data-task-id="${item.id}" title="查看版本 ${index + 1}">
                <span>${index + 1}</span>
                <strong>${escapeHtml(statusLabel(item))}</strong>
                <small>${escapeHtml(formatTime(item.createdAt))}</small>
              </button>
            `,
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderProgress(task) {
  return `
    <div class="progress-block" aria-live="polite">
      <div class="progress-head">
        <span>${escapeHtml(statusLabel(task))}</span>
        <strong>${Math.round(task.progress || 0)}%</strong>
      </div>
      <div class="progress-track">
        <span style="width: ${Math.max(2, Math.min(100, task.progress || 2))}%"></span>
      </div>
      <div class="progress-log">${escapeHtml(task.message || "等待中")}</div>
    </div>
  `;
}

function renderFlowNextStepActions(task, context = "card") {
  const videoDisabled = task?.videoUrl ? "" : "disabled";
  return `
    <div class="flow-next-actions ${context}" aria-label="Flow 下一步操作">
      <button class="primary-action" data-action="add-scene" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">playlist_add</span>
        <span>加入 Scenebuilder</span>
      </button>
      <button data-action="extend-task" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">auto_awesome_motion</span>
        <span>延展视频</span>
      </button>
      <button data-action="open-video-edit" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">edit_note</span>
        <span>精修视频</span>
      </button>
      <button data-action="open-youtube-publish" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">smart_display</span>
        <span>发布到 YouTube</span>
      </button>
      <button data-action="save-frame-to-assets" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">add_photo_alternate</span>
        <span>保存当前帧</span>
      </button>
      <button data-action="open-history-panel" data-task-id="${task.id}">
        <span class="material-symbols-rounded">history</span>
        <span>历史</span>
      </button>
      <button data-action="open-download-menu" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">download</span>
        <span>下载</span>
      </button>
      <button data-action="open-share-dialog" data-task-id="${task.id}" ${videoDisabled}>
        <span class="material-symbols-rounded">ios_share</span>
        <span>分享</span>
      </button>
    </div>
  `;
}

function renderResultCard(task) {
  return `
    <article class="result-card result-card-enter ${state.selectedTaskId === task.id ? "is-selected" : ""}" data-task-id="${task.id}">
      <button class="card-menu-button" data-action="open-asset-menu" data-task-id="${task.id}" title="打开操作菜单">
        <span class="material-symbols-rounded">more_vert</span>
      </button>
      <button class="card-select" data-action="select-task" data-task-id="${task.id}" aria-label="查看 ${escapeAttr(task.title)}">
        <div class="thumb">
          ${
            task.videoUrl
              ? `<video src="${escapeAttr(task.videoUrl)}" poster="${escapeAttr(taskPoster(task))}" muted playsinline preload="metadata"></video>`
              : `<div class="thumb-placeholder"><span class="material-symbols-rounded">${task.status === "error" ? "error" : "hourglass_top"}</span></div>`
          }
          <span class="thumb-badge">${escapeHtml(task.duration)}</span>
        </div>
        <div class="card-copy">
          <div class="card-meta">
            <span>${escapeHtml(modeLabel(task.mode))}</span>
            <span>${escapeHtml(formatTime(task.createdAt))}</span>
          </div>
          <strong>${escapeHtml(shortText(task.title, 54))}</strong>
          <p>${escapeHtml(shortText(task.prompt, 92))}</p>
          ${renderProgress(task)}
        </div>
      </button>
      ${renderFlowResultQuickActions(task)}
      ${renderFlowNextStepActions(task, "card")}
      <div class="card-actions result-action-row">
        <button data-action="add-scene" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>加入场景</button>
        <button data-action="extend-task" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>延展</button>
        <button data-action="copy-prompt" data-task-id="${task.id}">复制词</button>
        <button data-action="delete-task" data-task-id="${task.id}">删除</button>
      </div>
      ${state.assetMenuOpenId === task.id ? renderAssetActionMenu(task) : ""}
    </article>
  `;
}

function renderFlowResultQuickActions(task) {
  const videoDisabled = task.videoUrl ? "" : "disabled";
  return `
    <div class="flow-result-quick-actions" data-flow-result-actions aria-label="Flow 结果操作">
      <button class="flow-result-action-primary" data-action="view-session-task" data-task-id="${task.id}" ${videoDisabled} title="播放">
        <span class="material-symbols-rounded">play_circle</span>
        <span>播放</span>
      </button>
      <button data-action="open-video-edit" data-task-id="${task.id}" ${videoDisabled} title="精修视频">
        <span class="material-symbols-rounded">edit_note</span>
      </button>
      <button data-action="save-frame-to-assets" data-task-id="${task.id}" ${videoDisabled} title="保存当前帧">
        <span class="material-symbols-rounded">add_photo_alternate</span>
      </button>
      <button data-action="add-scene" data-task-id="${task.id}" ${videoDisabled} title="更多 / 加入场景">
        <span class="material-symbols-rounded">playlist_add</span>
      </button>
      <button data-action="open-asset-menu" data-task-id="${task.id}" title="更多">
        <span class="material-symbols-rounded">more_vert</span>
      </button>
    </div>
  `;
}

function flowResultMoreGroups(task) {
  const videoDisabled = task.videoUrl ? "" : "disabled";
  return [
    {
      title: "更多 / 加入场景",
      actions: [
        ["add-scene", "playlist_add", "加入 Scenebuilder", videoDisabled],
        ["open-video-edit", "edit_note", "精修视频", videoDisabled],
        ["extend-task", "auto_awesome_motion", "延展视频", videoDisabled],
        ["save-frame-to-assets", "add_photo_alternate", "保存当前帧", videoDisabled],
      ],
    },
    {
      title: "更多 / 导出",
      actions: [
        ["open-download-menu", "download", "下载", videoDisabled],
        ["open-share-dialog", "ios_share", "分享", videoDisabled],
        ["open-youtube-publish", "smart_display", "发布到 YouTube", videoDisabled],
      ],
    },
    {
      title: "项目",
      actions: [
        ["open-history-panel", "history", "历史", ""],
        ["duplicate-task", "content_copy", "复制为新版本", ""],
        ["add-task-to-collection", "create_new_folder", "加入集合", ""],
        ["rename-task", "drive_file_rename_outline", "重命名", ""],
        ["copy-prompt", "notes", "复制提示词", ""],
      ],
    },
  ];
}

function renderAssetActionMenu(task) {
  return `
    <div class="asset-action-menu" role="menu" aria-label="${escapeAttr(task.title)} 操作">
      ${flowResultMoreGroups(task)
        .map(
          (group) => `
            <div class="flow-result-more-section" data-flow-more-section="${escapeAttr(group.title)}">
              <span>${escapeHtml(group.title)}</span>
              ${group.actions
                .map(
                  ([action, icon, label, disabled]) => `
                    <button data-action="${escapeAttr(action)}" data-task-id="${task.id}" ${disabled}>
                      <span class="material-symbols-rounded">${escapeHtml(icon)}</span>
                      <span>${escapeHtml(label)}</span>
                    </button>
                  `,
                )
                .join("")}
            </div>
          `,
        )
        .join("")}
      <button class="danger-menu-item" data-action="delete-task" data-task-id="${task.id}">
        <span class="material-symbols-rounded">delete</span>
        <span>删除</span>
      </button>
    </div>
  `;
}

function renderEmptyResults() {
  return `
    <div class="empty-results">
      <span class="material-symbols-rounded">movie</span>
      <strong>还没有视频</strong>
      <p>点击下方“生成视频”后，任务卡会马上出现在这里。</p>
    </div>
  `;
}

function renderSearchEmpty() {
  return `
    <div class="search-empty">
      <span class="material-symbols-rounded">search_off</span>
      <strong>没有找到匹配素材</strong>
      <p>换一个关键词，或清空搜索查看当前项目全部内容。</p>
      <button data-action="clear-search">清空搜索</button>
    </div>
  `;
}

function renderComposer() {
  const mode = activeMode();
  return `
    <form class="composer" data-form="generate" aria-label="生成视频">
      <div class="composer-top">
        <div class="mode-current">
          <span class="material-symbols-rounded">movie</span>
          <span>${escapeHtml(mode.label)}</span>
        </div>
        <div class="composer-switches">
          <button type="button" class="chip ${state.agentMode ? "is-on" : ""}" data-action="toggle-agent">
            <span class="material-symbols-rounded">${state.agentMode ? "toggle_on" : "toggle_off"}</span>
            <span>智能代理</span>
          </button>
          <button type="button" class="chip model-chip" data-action="open-generation-panel">
            <span class="material-symbols-rounded">tune</span>
            <span>视频 · ${escapeHtml(modelLabel(state.model))}</span>
          </button>
          <button type="button" class="chip" data-action="open-camera-motion-panel">
            <span class="material-symbols-rounded">movie_filter</span>
            <span>镜头 · ${escapeHtml(state.cameraName)}</span>
          </button>
          <button type="button" class="chip" data-action="toggle-add-menu">
            <span class="material-symbols-rounded">add_photo_alternate</span>
            <span>添加参考</span>
          </button>
        </div>
      </div>

      <div class="composer-prefs" aria-label="当前生成设置">
        <button type="button" data-action="open-generation-panel">
          <span>${escapeHtml(mode.label)}</span>
        </button>
        <button type="button" data-action="open-generation-panel">
          <span>${escapeHtml(state.aspectRatio)}</span>
        </button>
        <button type="button" data-action="open-generation-panel">
          <span>${escapeHtml(state.duration)}</span>
        </button>
        <button type="button" data-action="open-generation-panel">
          <span>${state.outputs} 个结果</span>
        </button>
        <button type="button" data-action="open-camera-motion-panel">
          <span>${escapeHtml(state.cameraName)}</span>
        </button>
      </div>

      ${renderGenerationPulse()}
      ${renderComposerGuard(mode)}
      ${renderUploadStrip()}

      <label class="prompt-box">
        <textarea name="prompt" rows="4" placeholder="${escapeAttr(mode.placeholder)}">${escapeHtml(state.prompt)}</textarea>
      </label>

      <div class="composer-bottom">
        <div class="quick-controls">
          ${renderSegment("aspectRatio", ["16:9", "9:16"], state.aspectRatio)}
          ${renderSegment("duration", ["4s", "6s", "8s"], state.duration)}
          <div class="stepper" aria-label="输出数量">
            <button type="button" data-action="output-minus">
              <span class="material-symbols-rounded">remove</span>
            </button>
            <span>${state.outputs}</span>
            <button type="button" data-action="output-plus">
              <span class="material-symbols-rounded">add</span>
            </button>
          </div>
        </div>
        <div class="generate-actions">
          ${
            currentAbort
              ? `<button type="button" class="stop-button" data-action="stop-generation">
                  <span class="material-symbols-rounded">stop</span>
                  <span>停止</span>
                </button>`
              : ""
          }
          <button type="button" class="generate-button" data-action="start-generation" ${currentAbort ? "disabled" : ""}>
            <span class="material-symbols-rounded">auto_awesome</span>
            <span>${currentAbort ? "生成中" : "生成视频"}</span>
          </button>
        </div>
      </div>
    </form>
  `;
}

function renderGenerationPulse() {
  const running = runningTask();
  const latest = state.tasks.find((task) => task.status === "complete");
  if (!running && !latest) return "";

  const task = running || latest;
  const isRunning = Boolean(running);
  return `
    <div class="generation-pulse ${isRunning ? "is-running" : "is-complete"}" aria-live="polite">
      <span class="pulse-ring">
        <span class="material-symbols-rounded">${isRunning ? "auto_awesome" : "movie"}</span>
      </span>
      <div>
        <strong>${isRunning ? "正在生成视频" : "最新视频已生成"}</strong>
        <small>${escapeHtml(shortText(task.title, 64))} · ${Math.round(task.progress || 100)}%</small>
      </div>
      <button type="button" data-action="focus-generation-results" data-task-id="${task.id}">
        ${isRunning ? "查看生成队列" : "查看最新视频"}
      </button>
    </div>
  `;
}

function renderGenerationHandoff() {
  const tasks = generationSessionTasks();
  if (!shouldShowGenerationHandoff(tasks)) return "";

  const summary = sessionProgressSummary(tasks);
  const active = tasks.find((task) => task.id === state.selectedTaskId) || runningTask() || tasks[0];
  const latestComplete = [...tasks].reverse().find((task) => task.status === "complete");
  const focusTask = latestComplete || active;
  const isRunning = summary.running > 0;
  const hasError = summary.failed > 0 && !isRunning;
  const title = isRunning
    ? `正在生成 ${tasks.length} 个视频`
    : hasError
      ? "生成已结束，有输出需要处理"
      : "最新视频已生成";
  const note = isRunning ? "输出会先出现在这里，完成后同一张卡会变成可播放视频。" : "结果已经在这里，可以播放、延展、精修或加入场景。";

  return `
    <section class="generation-handoff ${isRunning ? "is-running" : "is-complete"} ${hasError ? "has-error" : ""}" data-generation-handoff aria-label="生成主舞台" aria-live="polite">
      <header class="handoff-head">
        <div>
          <span>生成主舞台 / Flow Queue</span>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(summary.label)} ${escapeHtml(note)}</p>
        </div>
        <button class="icon-button" data-action="close-generation-handoff" title="收起生成主舞台">
          <span class="material-symbols-rounded">close</span>
        </button>
      </header>
      <div class="handoff-progress" aria-label="本次生成总进度">
        <span style="width: ${summary.progress}%"></span>
      </div>
      ${renderFlowStageMotionLayer(summary)}
      ${renderGenerationJourneyGuide(summary, active)}
      ${renderFlowGenerationMap(summary, active)}
      <div class="handoff-body">
        ${renderHandoffStageRail(active)}
        <div class="handoff-output-list">
          ${tasks.map((task, index) => renderGenerationHandoffCard(task, index)).join("")}
        </div>
      </div>
      <footer class="handoff-footer">
        <span>${escapeHtml(note)}</span>
        <button class="primary-action" data-action="focus-generation-results" data-task-id="${focusTask?.id || ""}">
          <span class="material-symbols-rounded">${focusTask?.videoUrl ? "play_circle" : "visibility"}</span>
          <span>${focusTask?.videoUrl ? "查看最新视频" : "跟随生成位置"}</span>
        </button>
      </footer>
    </section>
  `;
}

function renderFlowStageMotionLayer(summary) {
  const stateClass = summary.running ? "is-running" : summary.failed ? "has-error" : "is-complete";
  return `
    <div class="flow-stage-motion-layer ${stateClass}" data-flow-motion-layer aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;
}

function renderGenerationJourneyGuide(summary, active) {
  const activeStage = active?.status === "complete" ? generationJourneySteps.length - 1 : summary.running ? 2 : 1;
  return `
    <div class="generation-journey-guide" data-generation-journey-guide aria-label="中文生成路径">
      ${generationJourneySteps
        .map(
          (step, index) => `
            <div class="journey-step ${index < activeStage ? "is-complete" : ""} ${index === activeStage ? "is-active" : ""}">
              <span>${index + 1}</span>
              <strong>${escapeHtml(step.label)}</strong>
              <small>${escapeHtml(step.helper)}</small>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function generationRouteIndex(summary, active) {
  if (!active && !summary?.total) return 0;
  if (active?.status === "complete" || (summary?.complete && summary.complete === summary.total)) return generationRouteSteps.length - 1;
  if (summary?.running || active?.status === "running") return 2;
  return 1;
}

function renderFlowGenerationMap(summary, active) {
  const activeIndex = generationRouteIndex(summary, active);
  return `
    <div class="generation-route-map" data-generation-route-map aria-label="Flow 生成路线图">
      ${generationRouteSteps
        .map(
          (step, index) => `
            <div class="generation-route-step ${index < activeIndex ? "is-complete" : ""} ${index === activeIndex ? "is-active" : ""}">
              <span>${index + 1}</span>
              <div>
                <strong>${escapeHtml(step.label)}</strong>
                <small>${escapeHtml(step.helper)}</small>
              </div>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderGenerationNextStepDock(selected = selectedTask()) {
  const running = runningTask();
  const task = running || selected || state.tasks[0];
  if (!task) return "";
  const isReady = Boolean(task.videoUrl);
  const title = running ? "正在生成，结果会停在上方主舞台" : isReady ? "视频已生成，下一步可以直接继续" : "任务已创建，等待输出";
  const note = running
    ? "保持在这个页面即可，进度条、预览卡和失败原因都会在这里更新。"
    : isReady
      ? "可以播放检查，也可以精修、加入 Scenebuilder、下载或回到提示词继续生成。"
      : "如果任务失败，这里会显示原因；完成后动作按钮会自动变可用。";
  return `
    <section class="generation-next-step-dock ${running ? "is-running" : isReady ? "is-ready" : ""}" data-generation-next-step-dock aria-live="polite">
      <div class="next-step-copy">
        <span>Flow 下一步</span>
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(note)}</p>
      </div>
      <div class="next-step-actions">
        <button data-action="focus-generation-results" data-task-id="${task.id}">
          <span class="material-symbols-rounded">my_location</span>
          <span>${running ? "跟随生成" : "定位结果"}</span>
        </button>
        <button data-action="view-session-task" data-task-id="${task.id}" ${isReady ? "" : "disabled"}>
          <span class="material-symbols-rounded">play_circle</span>
          <span>播放</span>
        </button>
        <button data-action="open-video-edit" data-task-id="${task.id}" ${isReady ? "" : "disabled"}>
          <span class="material-symbols-rounded">edit_note</span>
          <span>精修</span>
        </button>
        <button data-action="add-scene" data-task-id="${task.id}" ${isReady ? "" : "disabled"}>
          <span class="material-symbols-rounded">playlist_add</span>
          <span>加入场景</span>
        </button>
        <button data-action="jump-to-composer">
          <span class="material-symbols-rounded">edit</span>
          <span>继续写提示词</span>
        </button>
      </div>
    </section>
  `;
}

function renderHandoffStageRail(task) {
  const activeIndex = generationStageForTask(task);
  return `
    <div class="handoff-stage-rail" aria-label="生成阶段">
      ${generationStageSteps
        .map(
          (stage, index) => `
            <div class="handoff-stage ${index < activeIndex ? "is-complete" : ""} ${index === activeIndex ? "is-active" : ""}">
              <span>${index + 1}</span>
              <strong>${escapeHtml(stage.label)}</strong>
              <small>${escapeHtml(stage.helper)}</small>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderGenerationHandoffCard(task, index) {
  const stageIndex = generationStageForTask(task);
  const stage = generationStageSteps[stageIndex] || generationStageSteps[0];
  const videoDisabled = task.videoUrl ? "" : "disabled";
  const currentTask = runningTask() || state.tasks.find((item) => item.id === state.selectedTaskId);
  const isCurrentOutput = currentTask?.id === task.id;
  return `
    <article class="handoff-output-card ${task.status} ${task.videoUrl ? "is-arriving" : ""} ${state.selectedTaskId === task.id ? "is-selected" : ""}" data-generation-output-card ${isCurrentOutput ? "data-generation-current-output" : ""} data-task-id="${task.id}" style="--output-index: ${index};" tabindex="-1">
      ${renderGenerationOutputPreview(task)}
      <button class="handoff-output-main" data-action="view-session-task" data-task-id="${task.id}">
        <span class="handoff-output-index">${index + 1}</span>
        <span class="handoff-output-copy">
          <strong>${escapeHtml(shortText(task.title, 52))}</strong>
          <small>${escapeHtml(stage.label)} · ${escapeHtml(statusLabel(task))} · ${Math.round(task.progress || 0)}%</small>
        </span>
        <span class="material-symbols-rounded">${task.videoUrl ? "play_circle" : task.status === "error" ? "error" : "auto_awesome"}</span>
      </button>
      <div class="handoff-card-meter">
        <span style="width: ${Math.max(2, Math.min(100, task.progress || 2))}%"></span>
      </div>
      <div class="handoff-output-actions" aria-label="生成输出下一步">
        <button class="primary-action" data-action="view-session-task" data-task-id="${task.id}" ${videoDisabled}>
          <span class="material-symbols-rounded">play_circle</span>
          <span>播放</span>
        </button>
        <button data-action="add-scene" data-task-id="${task.id}" ${videoDisabled}>
          <span class="material-symbols-rounded">playlist_add</span>
          <span>加入 Scenebuilder</span>
        </button>
        <button data-action="open-video-edit" data-task-id="${task.id}" ${videoDisabled}>
          <span class="material-symbols-rounded">edit_note</span>
          <span>精修</span>
        </button>
        <button data-action="download-task" data-task-id="${task.id}" ${videoDisabled}>
          <span class="material-symbols-rounded">download</span>
          <span>下载</span>
        </button>
      </div>
    </article>
  `;
}

function renderGenerationOutputPreview(task) {
  if (task.videoUrl) {
    return `
      <div class="handoff-output-preview is-ready">
        <video src="${escapeAttr(task.videoUrl)}" poster="${escapeAttr(taskPoster(task))}" muted playsinline preload="metadata"></video>
        <span class="material-symbols-rounded">play_circle</span>
      </div>
    `;
  }
  if (task.status === "error") {
    return `
      <div class="handoff-output-preview has-error">
        <span class="material-symbols-rounded">error</span>
        <small>生成失败</small>
      </div>
    `;
  }
  return `
    <div class="handoff-output-preview is-running">
      <span class="handoff-running-sheen"></span>
      <span class="handoff-frame-shimmer"></span>
      <span class="material-symbols-rounded">auto_awesome</span>
      <small>${escapeHtml(statusLabel(task))}</small>
    </div>
  `;
}

function renderGenerationSessionPanel() {
  const tasks = generationSessionTasks();
  const summary = sessionProgressSummary(tasks);
  const active = tasks.find((task) => task.id === state.selectedTaskId) || tasks[0] || selectedTask();
  return `
    <aside class="generation-session-panel" role="dialog" aria-label="生成队列">
      <header class="session-panel-head">
        <div>
          <span>Flow Queue</span>
          <h2>生成队列</h2>
          <p>${escapeHtml(summary.label)}</p>
        </div>
        <button class="icon-button" data-action="close-generation-session" title="关闭生成队列">
          <span class="material-symbols-rounded">close</span>
        </button>
      </header>
      <div class="session-progress-meter" aria-label="本次生成总进度">
        <span style="width: ${summary.progress}%"></span>
      </div>
      ${renderGenerationStageRail(active)}
      <div class="session-output-list">
        ${
          tasks.length
            ? tasks.map((task, index) => renderGenerationSessionCard(task, index)).join("")
            : `<div class="session-empty">
                <span class="material-symbols-rounded">movie</span>
                <strong>还没有生成任务</strong>
                <small>点击“生成视频”后，本次输出会集中显示在这里。</small>
              </div>`
        }
      </div>
      <footer class="session-panel-footer">
        <button data-action="close-generation-session">继续写提示词</button>
        <button class="primary-action" data-action="view-session-task" data-task-id="${active?.id || ""}" ${active ? "" : "disabled"}>
          <span class="material-symbols-rounded">${active?.videoUrl ? "play_circle" : "visibility"}</span>
          <span>${active?.videoUrl ? "查看视频" : "跟随进度"}</span>
        </button>
      </footer>
    </aside>
  `;
}

function renderGenerationSessionCard(task, index) {
  const stageIndex = generationStageForTask(task);
  const stage = generationStageSteps[stageIndex] || generationStageSteps[0];
  return `
    <article class="session-output-card ${task.status} ${state.selectedTaskId === task.id ? "is-selected" : ""}">
      <button class="session-output-main" data-action="view-session-task" data-task-id="${task.id}">
        <span class="session-output-index">${index + 1}</span>
        <span class="session-output-copy">
          <strong>${escapeHtml(shortText(task.title, 48))}</strong>
          <small>${escapeHtml(stage.label)} · ${escapeHtml(statusLabel(task))} · ${Math.round(task.progress || 0)}%</small>
        </span>
        <span class="material-symbols-rounded">${task.videoUrl ? "play_circle" : task.status === "error" ? "error" : "auto_awesome"}</span>
      </button>
      <div class="session-card-meter">
        <span style="width: ${Math.max(2, Math.min(100, task.progress || 2))}%"></span>
      </div>
      <div class="session-card-actions">
        <button data-action="view-session-task" data-task-id="${task.id}">${task.videoUrl ? "播放结果" : "查看位置"}</button>
        <button data-action="copy-prompt" data-task-id="${task.id}">复制词</button>
        <button data-action="open-history-panel" data-task-id="${task.id}">历史</button>
      </div>
    </article>
  `;
}

function renderGenerationStageRail(task) {
  const activeIndex = generationStageForTask(task);
  return `
    <div class="session-stage-rail" aria-label="生成阶段">
      ${generationStageSteps
        .map(
          (stage, index) => `
            <div class="session-stage ${index < activeIndex ? "is-complete" : ""} ${index === activeIndex ? "is-active" : ""}">
              <span>${index + 1}</span>
              <strong>${escapeHtml(stage.label)}</strong>
              <small>${escapeHtml(stage.helper)}</small>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderComposerGuard(mode) {
  const needsAssets = requiresPromptAssets(state.activeMode);
  const missingAssets = needsAssets && !hasPromptImageAssets();
  const message = state.composerError || (missingAssets ? promptAssetMessage(mode.id) : "");
  if (!message) return "";

  return `
    <div class="composer-guard" role="status" aria-live="polite">
      <span class="material-symbols-rounded">info</span>
      <div>
        <strong>${escapeHtml(message)}</strong>
        <small>如果只想用文字直接生成视频，请切回“文生视频”。</small>
      </div>
      ${
        missingAssets
          ? `<div class="composer-guard-actions">
              <button type="button" data-action="toggle-add-menu">添加参考</button>
              <button type="button" data-action="switch-to-text-mode">文生视频</button>
            </div>`
          : ""
      }
    </div>
  `;
}

function renderUploadStrip() {
  if (!state.uploads.length) return "";
  return `
    <div class="upload-strip" aria-label="参考素材">
      ${state.uploads
        .map(
          (asset, index) => `
            <button type="button" class="upload-pill" data-action="remove-upload" data-index="${index}">
              <span class="material-symbols-rounded">${asset.type.startsWith("video") ? "movie" : "image"}</span>
              <span>${escapeHtml(shortText(asset.name, 28))}</span>
              <span class="material-symbols-rounded">close</span>
            </button>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderSegment(key, values, active) {
  return `
    <div class="segmented" data-segment="${key}">
      ${values
        .map(
          (value) => `
            <button type="button" class="${value === active ? "is-active" : ""}" data-value="${value}">
              ${escapeHtml(value)}
            </button>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderInspector() {
  const task = selectedTask();
  return `
    <aside class="inspector" aria-label="创作控制">
      <section class="inspector-section agent-card">
        <div class="inspector-title">智能代理</div>
        <p>打开后会把模式、镜头、参考素材和连续性说明一起发给模型。</p>
        <button class="wide-toggle ${state.agentMode ? "is-on" : ""}" data-action="toggle-agent">
          <span>${state.agentMode ? "已开启" : "已关闭"}</span>
          <span class="material-symbols-rounded">${state.agentMode ? "toggle_on" : "toggle_off"}</span>
        </button>
      </section>

      <section class="inspector-section">
        <div class="inspector-title">镜头运动</div>
        <div class="preset-grid">
          ${cameraOptions
            .map(
              ([name]) => `
                <button class="${name === state.cameraName ? "is-active" : ""}" data-action="set-camera-motion" data-camera="${escapeAttr(name)}">
                  ${escapeHtml(name)}
                </button>
              `,
            )
            .join("")}
        </div>
        <button class="motion-open-button" data-action="open-camera-motion-panel">
          <span class="material-symbols-rounded">movie_filter</span>
          <span>打开 Flow 镜头网格</span>
        </button>
      </section>

      <section class="inspector-section">
        <div class="inspector-title">场景构建</div>
        <div class="mini-timeline">
          ${
            state.scene.length
              ? state.scene
                  .map(
                    (clip, index) => `
                      <button data-action="select-task" data-task-id="${clip.taskId}">
                        <span>${index + 1}</span>
                        <strong>${escapeHtml(shortText(clip.title, 30))}</strong>
                      </button>
                    `,
                  )
                  .join("")
              : `<div class="timeline-empty">还没有加入场景的片段</div>`
          }
        </div>
        <div class="split-actions">
          <button data-action="add-selected-scene" ${task?.videoUrl ? "" : "disabled"}>加入当前片段</button>
          <button data-action="extend-selected" ${task?.videoUrl ? "" : "disabled"}>延展当前片段</button>
        </div>
      </section>

      <section class="inspector-section">
        <div class="inspector-title">输出设置</div>
        <dl class="meta-list">
          <div><dt>模型</dt><dd>${escapeHtml(modelLabel(state.model))}</dd></div>
          <div><dt>接口模型</dt><dd>${escapeHtml(resolveVideoModel(state))}</dd></div>
          <div><dt>类型</dt><dd>${escapeHtml(modeLabel(state.activeMode))}</dd></div>
          <div><dt>镜头</dt><dd>${escapeHtml(state.cameraName)}</dd></div>
          <div><dt>画幅</dt><dd>${escapeHtml(state.aspectRatio)}</dd></div>
          <div><dt>时长</dt><dd>${escapeHtml(state.duration)}</dd></div>
        </dl>
      </section>

      <section class="inspector-section">
        <div class="inspector-title">活动</div>
        <div class="activity-list">
          ${
            state.activity.length
              ? state.activity
                  .slice(0, 6)
                  .map(
                    (item) => `
                      <div class="activity-row">
                        <span class="activity-dot ${item.kind || ""}"></span>
                        <span>${escapeHtml(item.message)}</span>
                      </div>
                    `,
                  )
                  .join("")
              : `<div class="activity-row"><span class="activity-dot"></span><span>等待生成</span></div>`
          }
        </div>
      </section>
    </aside>
  `;
}

function renderSettingsPanel() {
  return `
    <div class="backdrop" data-action="close-settings"></div>
    <section class="settings-panel" role="dialog" aria-label="视频设置">
      <div class="settings-head">
        <div>
          <div class="eyebrow">视频模型</div>
          <h2>生成偏好</h2>
        </div>
        <button class="icon-button" data-action="close-settings" title="关闭">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      <div class="model-list">
        ${modelOptions
          .map(
            (model) => `
              <button class="${state.model === model.id ? "is-active" : ""}" data-action="set-model" data-model="${model.id}">
                <span>
                  <strong>${escapeHtml(model.label)}</strong>
                  <small>${escapeHtml(model.note)}</small>
                </span>
                <em>${escapeHtml(model.cost)}</em>
              </button>
            `,
          )
          .join("")}
      </div>

      <label class="settings-field">
        <span>镜头描述</span>
        <input name="camera" value="${escapeAttr(state.camera)}" />
      </label>
      <label class="settings-field">
        <span>视觉风格</span>
        <input name="style" value="${escapeAttr(state.style)}" />
      </label>
    </section>
  `;
}

function renderCameraMotionPanel() {
  const active = selectedCameraMotion();
  return `
    <div class="backdrop soft-backdrop" data-action="close-camera-motion-panel"></div>
    <section class="camera-motion-panel" role="dialog" aria-label="Flow 镜头运动">
      <header class="camera-motion-head">
        <div>
          <span>Camera movement</span>
          <h2>选择镜头运动</h2>
          <p>像 Flow 的 Scenebuilder 一样，把推近、摇摄、升降和横移作为明确命令发给模型。</p>
        </div>
        <button class="icon-button" data-action="close-camera-motion-panel" title="关闭镜头运动">
          <span class="material-symbols-rounded">close</span>
        </button>
      </header>

      <div class="camera-motion-preview" aria-label="当前镜头运动">
        <span class="material-symbols-rounded">${escapeHtml(active.icon)}</span>
        <div>
          <strong>${escapeHtml(active.flowLabel)}</strong>
          <small>${escapeHtml(active.label)} · ${escapeHtml(active.helper)}</small>
        </div>
      </div>

      <div class="camera-motion-grid">
        ${cameraMotionOptions
          .map(
            (option) => `
              <button
                class="camera-motion-card ${option.label === state.cameraName ? "is-active" : ""}"
                data-action="set-camera-motion"
                data-camera="${escapeAttr(option.label)}"
              >
                <span class="material-symbols-rounded">${escapeHtml(option.icon)}</span>
                <strong>${escapeHtml(option.flowLabel)}</strong>
                <small>${escapeHtml(option.label)}</small>
              </button>
            `,
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderGenerationPanel() {
  return `
    <div class="backdrop" data-action="close-generation-panel"></div>
    <section class="generation-panel" role="dialog" aria-label="生成设置">
      <div class="generation-head">
        <div>
          <span>Video</span>
          <h2>生成设置</h2>
          <p>选择模型、视频类型、画幅、数量和时长。</p>
        </div>
        <button class="icon-button" data-action="close-generation-panel" title="关闭">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      <section class="generation-section" data-generation-step="model-video">
        <div class="generation-label">模型</div>
        <div class="generation-models">
          ${modelOptions
            .map(
              (model) => `
                <button class="${state.model === model.id ? "is-active" : ""}" data-action="set-model" data-model="${model.id}">
                  <span>
                    <strong>${escapeHtml(model.label)}</strong>
                    <small>${escapeHtml(model.note)}</small>
                  </span>
                  <em>${escapeHtml(model.cost)}</em>
                </button>
              `,
            )
            .join("")}
        </div>
      </section>

      <section class="generation-section">
        <div class="generation-label">Video 输入方式</div>
        ${renderFlowVideoTypeRail()}
      </section>

      ${renderVoiceReferenceControls()}

      <section class="generation-section compact">
        <div class="generation-label">偏好</div>
        <div class="generation-preferences">
          <div>
            <span>画幅</span>
            <div class="option-row">
              ${["16:9", "9:16"].map((value) => renderOptionButton("set-aspect", "aspect", value, state.aspectRatio)).join("")}
            </div>
          </div>
          <div>
            <span>输出数量</span>
            <div class="option-row">
              ${[1, 2, 3, 4].map((value) => renderOptionButton("set-output-count", "count", String(value), String(state.outputs))).join("")}
            </div>
          </div>
          <div>
            <span>时长</span>
            <div class="option-row">
              ${["4s", "6s", "8s"].map((value) => renderOptionButton("set-duration", "duration", value, state.duration)).join("")}
            </div>
          </div>
        </div>
      </section>

      <section class="generation-section">
        <div class="generation-label">镜头和风格</div>
        <label class="settings-field">
          <span>镜头描述</span>
          <input name="camera" value="${escapeAttr(state.camera)}" />
        </label>
        <label class="settings-field">
          <span>视觉风格</span>
          <input name="style" value="${escapeAttr(state.style)}" />
        </label>
      </section>
    </section>
  `;
}

function renderOptionButton(action, key, value, active) {
  return `
    <button class="${value === active ? "is-active" : ""}" data-action="${action}" data-${key}="${escapeAttr(value)}">
      ${escapeHtml(value)}
    </button>
  `;
}

function renderFlowVideoTypeRail() {
  const selectedVoice = selectedVoiceReference();
  return `
    <div class="flow-video-type-rail" aria-label="Video 输入方式">
      ${flowVideoTypeOptions
        .map((option) => {
          const active =
            option.id === "voice"
              ? selectedVoice.id !== "none"
              : state.activeMode === option.mode && selectedVoice.id === "none";
          const action = option.id === "voice" ? "prepare-voice-reference" : "set-mode";
          const typeAttribute = option.id === "voice" ? 'data-flow-video-type="voice"' : `data-flow-video-type="${option.id}"`;
          return `
            <button class="flow-video-type-card ${active ? "is-active" : ""}" data-action="${action}" data-mode="${option.mode}" ${typeAttribute}>
              <span class="material-symbols-rounded">${option.icon}</span>
              <span>
                <em>${escapeHtml(option.label)}</em>
                <strong>${escapeHtml(option.title)}</strong>
                <small>${escapeHtml(option.helper)}</small>
              </span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderVoiceReferenceControls() {
  const selectedVoice = selectedVoiceReference();
  return `
    <section class="generation-section voice-reference-controls">
      <div class="generation-label">声音引用</div>
      <div class="voice-reference-summary">
        <span class="material-symbols-rounded">graphic_eq</span>
        <div>
          <strong>${escapeHtml(selectedVoice.label)}</strong>
          <small>Google Flow 的声音引用需要 Omni Flash + 素材成片；选择声音后会自动切到这个组合。</small>
        </div>
      </div>
      <div class="voice-preset-grid">
        ${voiceOptions
          .map(
            (voice) => `
              <button class="${voice.id === selectedVoice.id ? "is-active" : ""}" data-action="set-voice-reference" data-voice="${voice.id}">
                <strong>${escapeHtml(voice.label)}</strong>
                <small>${escapeHtml(voice.helper)}</small>
              </button>
            `,
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderFilterPanel() {
  const matchingCount = filteredTasks().length;
  return `
    <div class="backdrop soft-backdrop" data-action="close-filter-panel"></div>
    <section class="filter-panel" role="dialog" aria-label="筛选视频结果">
      <div class="filter-panel-head">
        <div>
          <span>Filters</span>
          <h2>筛选结果</h2>
          <p>${matchingCount} 个视频符合当前条件</p>
        </div>
        <button class="icon-button" data-action="close-filter-panel" title="关闭筛选">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      <section class="filter-section">
        <div class="filter-section-title">
          <span class="material-symbols-rounded">movie</span>
          <strong>视频类型</strong>
        </div>
        <div class="filter-options">
          ${filterTypeOptions.map((option) => renderFilterOption(option, "filterType", "set-filter-type")).join("")}
        </div>
      </section>

      <section class="filter-section">
        <div class="filter-section-title">
          <span class="material-symbols-rounded">task_alt</span>
          <strong>生成状态</strong>
        </div>
        <div class="filter-options compact">
          ${statusFilterOptions.map((option) => renderFilterOption(option, "statusFilter", "set-status-filter")).join("")}
        </div>
      </section>

      <section class="filter-section">
        <div class="filter-section-title">
          <span class="material-symbols-rounded">sort</span>
          <strong>排序</strong>
        </div>
        <div class="filter-options compact">
          ${sortOrderOptions.map((option) => renderFilterOption(option, "sortOrder", "set-sort-order")).join("")}
        </div>
      </section>

      <div class="filter-panel-footer">
        <button class="soft-button" data-action="reset-filters">
          <span class="material-symbols-rounded">restart_alt</span>
          <span>重置</span>
        </button>
        <button class="primary-action" data-action="close-filter-panel">
          <span class="material-symbols-rounded">check</span>
          <span>完成</span>
        </button>
      </div>
    </section>
  `;
}

function renderFilterOption(option, stateKey, action) {
  const active = state[stateKey] === option.id;
  const actionAttribute =
    action === "set-filter-type"
      ? 'data-action="set-filter-type"'
      : action === "set-status-filter"
        ? 'data-action="set-status-filter"'
        : action === "set-sort-order"
          ? 'data-action="set-sort-order"'
          : `data-action="${escapeAttr(action)}"`;
  return `
    <button class="filter-option ${active ? "is-active" : ""}" ${actionAttribute} data-value="${escapeAttr(option.id)}">
      <span>
        <strong>${escapeHtml(option.label)}</strong>
        ${option.helper ? `<small>${escapeHtml(option.helper)}</small>` : ""}
      </span>
      <em>${filterOptionCount(option.id, stateKey)}</em>
    </button>
  `;
}

function renderAddMenu() {
  const hasSelectedVideo = Boolean(selectedTask()?.videoUrl);
  return `
    <div class="backdrop soft-backdrop" data-action="close-add-menu"></div>
    <section class="add-menu" role="dialog" aria-label="添加参考">
      <div class="add-menu-head">
        <span>添加 / @引用</span>
        <strong>添加参考素材</strong>
      </div>
      <label class="add-menu-search">
        <span class="material-symbols-rounded">search</span>
        <input data-add-menu-search value="${escapeAttr(state.addMenuQuery)}" placeholder="搜索项目素材，或用 @ 引用到提示词" />
      </label>
      ${renderFlowReferenceSlots()}
      ${renderAddAssetBrowser()}
      <label class="add-menu-item">
        <span class="material-symbols-rounded">image</span>
        <span>
          <strong>上传图片参考</strong>
          <small>作为角色、道具、首帧或尾帧参考。</small>
        </span>
        <input type="file" accept="image/*" multiple data-upload-input data-menu-upload />
      </label>
      <button class="add-menu-item" data-action="use-mode-and-close-add" data-mode="frames">
        <span class="material-symbols-rounded">compare</span>
        <span>
          <strong>首尾帧成片</strong>
          <small>先上传起始/结束图片，再描述中间动作。</small>
        </span>
      </button>
      <button class="add-menu-item" data-action="use-mode-and-close-add" data-mode="ingredients">
        <span class="material-symbols-rounded">category</span>
        <span>
          <strong>素材成片</strong>
          <small>把人物、物品、场景组合成视频。</small>
        </span>
      </button>
      <button class="add-menu-item" data-action="prepare-voice-reference">
        <span class="material-symbols-rounded">graphic_eq</span>
        <span>
          <strong>声音引用</strong>
          <small>切到 Omni Flash + 素材成片，并使用 @Voice 维持角色声音。</small>
        </span>
      </button>
      <button class="add-menu-item" data-action="extend-selected" ${hasSelectedVideo ? "" : "disabled"}>
        <span class="material-symbols-rounded">auto_awesome_motion</span>
        <span>
          <strong>延展当前视频</strong>
          <small>${hasSelectedVideo ? "沿着当前片段继续生成。" : "先选择一个已完成视频。"}</small>
        </span>
      </button>
    </section>
  `;
}

function renderFlowReferenceSlots() {
  const startFrame = roleAsset("start-frame");
  const endFrame = roleAsset("end-frame");
  const ingredientCount = state.uploads.filter((asset) => asset.role === "ingredient").length;
  return `
    <div class="flow-reference-slots" aria-label="Flow 参考槽">
      ${renderReferenceSlot("start-frame", "开始帧", "拖入或上传起始画面", startFrame, "add_photo_alternate")}
      ${renderReferenceSlot("end-frame", "结束帧", "控制镜头收尾画面", endFrame, "frame_inspect")}
      <button class="reference-slot" data-action="use-mode-and-close-add" data-mode="ingredients">
        <span class="material-symbols-rounded">category</span>
        <strong>素材槽</strong>
        <small>${ingredientCount ? `${ingredientCount} 个素材已加入素材成片` : "人物、物品、场景作为一致性参考"}</small>
      </button>
    </div>
  `;
}

function renderReferenceSlot(role, title, helper, asset, icon) {
  return `
    <label class="reference-slot ${asset ? "has-asset" : ""}">
      <span class="material-symbols-rounded">${escapeHtml(icon)}</span>
      <strong>${escapeHtml(title)}</strong>
      <small>${asset ? escapeHtml(shortText(asset.name, 32)) : escapeHtml(helper)}</small>
      <input type="file" accept="image/*" data-upload-input data-upload-role="${escapeAttr(role)}" />
    </label>
  `;
}

function renderAddAssetBrowser() {
  const assets = addMenuAssets();
  return `
    <div class="add-asset-browser" aria-label="项目素材浏览">
      <div class="add-asset-browser-head">
        <span>项目素材</span>
        <strong>${assets.length}</strong>
      </div>
      <div class="add-asset-list">
        ${
          assets.length
            ? assets.map((asset) => renderAddAssetRow(asset)).join("")
            : `<div class="add-asset-empty">上传参考图后，可以在这里搜索并插入 @引用。</div>`
        }
      </div>
    </div>
  `;
}

function renderAddAssetRow(asset) {
  const index = state.uploads.findIndex((item) => item.id === asset.id);
  const role = asset.role ? assetRoleLabel(asset.role) : "@引用";
  return `
    <article class="add-asset-row">
      <button class="add-asset-main" data-action="insert-asset-mention" data-index="${index}">
        ${
          asset.dataUrl?.startsWith("data:image/")
            ? `<img src="${escapeAttr(asset.dataUrl)}" alt="${escapeAttr(asset.name)}" />`
            : `<span class="material-symbols-rounded">draft</span>`
        }
        <span>
          <strong>${escapeHtml(shortText(asset.name, 34))}</strong>
          <small><em class="asset-role-badge">${escapeHtml(role)}</em> ${escapeHtml(formatBytes(asset.size))}</small>
        </span>
      </button>
      <div class="add-asset-actions">
        <button data-action="assign-upload-role" data-index="${index}" data-role="start-frame">开始帧</button>
        <button data-action="assign-upload-role" data-index="${index}" data-role="end-frame">结束帧</button>
        <button data-action="assign-upload-role" data-index="${index}" data-role="ingredient">素材</button>
      </div>
    </article>
  `;
}

function renderSceneBuilderPanel() {
  const selected = selectedTask();
  const total = formatSceneTotal(state.scene);
  return `
    <div class="backdrop scene-builder-backdrop" data-action="close-scene-builder"></div>
    <section class="scene-builder-panel" role="dialog" aria-label="Scenebuilder">
      <div class="scene-builder-head">
        <div>
          <span>Scenebuilder</span>
          <h2>场景编排</h2>
          <p>${state.scene.length} 个片段 · ${escapeHtml(total)} · ${escapeHtml(state.aspectRatio)}</p>
        </div>
        <button class="icon-button" data-action="close-scene-builder" title="关闭">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      <div class="scene-builder-stage">
        ${renderScenePreview()}
        ${renderSceneExportSummary()}
        ${
          state.scene.length
            ? state.scene
                .map((clip, index) => renderSceneBuilderClip(clip, index))
                .join("")
            : `<div class="scene-builder-empty">
                <span class="material-symbols-rounded">video_library</span>
                <strong>还没有场景片段</strong>
                <p>选择一个已完成视频，加入场景后可以在这里编排。</p>
              </div>`
        }
      </div>

      <div class="scene-builder-footer">
        <button class="soft-button scene-download-button" data-action="download-scene" ${state.scene.length ? "" : "disabled"}>
          <span class="material-symbols-rounded">data_object</span>
          <span>下载场景包</span>
        </button>
        <button class="soft-button" data-action="add-selected-scene" ${selected?.videoUrl ? "" : "disabled"}>
          <span class="material-symbols-rounded">playlist_add</span>
          <span>加入当前片段</span>
        </button>
        <button class="primary-action" data-action="extend-selected" ${selected?.videoUrl ? "" : "disabled"}>
          <span class="material-symbols-rounded">auto_awesome_motion</span>
          <span>生成下一段</span>
        </button>
      </div>
    </section>
  `;
}

function renderScenePreview() {
  if (!state.scene.length) return "";
  const index = activeScenePreviewIndex();
  const clip = normalizeSceneClip(state.scene[index] || state.scene[0]);
  const start = sceneTrimStart(clip);
  const end = sceneTrimEnd(clip);
  const length = sceneClipLength(clip);
  const total = sceneTotalDuration(state.scene);
  const task = state.tasks.find((item) => item.id === clip.taskId);
  const poster = task ? taskPoster(task) : "";
  return `
    <section class="scene-preview-stage" aria-label="Scenebuilder preview" style="--scene-preview-index: ${index};">
      <div class="scene-preview-media">
        ${
          clip.videoUrl
            ? `<video
                src="${escapeAttr(clip.videoUrl)}"
                ${poster ? `poster="${escapeAttr(poster)}"` : ""}
                muted
                playsinline
                preload="metadata"
                controls
                ${state.scenePreviewPlaying ? "autoplay" : ""}
                data-scene-preview-video
                data-trim-start="${start}"
                data-trim-end="${end}"
              ></video>`
            : `<span class="material-symbols-rounded">movie</span>`
        }
      </div>
      <div class="scene-preview-copy">
        <span>场景预览</span>
        <strong>${escapeHtml(shortText(clip.title, 52))}</strong>
        <p>第 ${index + 1}/${state.scene.length} 段 · ${escapeHtml(formatClipSeconds(start))}-${escapeHtml(formatClipSeconds(end))} · 当前 ${escapeHtml(formatClipSeconds(length))} · 全片 ${escapeHtml(formatClipSeconds(total))}</p>
        <div class="scene-preview-actions">
          ${
            state.scenePreviewPlaying
              ? `<button class="soft-button" data-action="stop-scene-preview">
                  <span class="material-symbols-rounded">stop</span>
                  <span>停止预览</span>
                </button>`
              : `<button class="primary-action" data-action="preview-scene">
                  <span class="material-symbols-rounded">play_arrow</span>
                  <span>预览整段</span>
                </button>`
          }
          <button class="soft-button scene-download-button" data-action="download-scene">
            <span class="material-symbols-rounded">download</span>
            <span>下载场景包</span>
          </button>
        </div>
        <div class="scene-preview-timeline" aria-label="场景片段时间线">
          ${state.scene
            .map((item, itemIndex) => {
              const segmentLength = Math.max(0.5, sceneClipLength(item));
              return `
                <button
                  class="scene-preview-segment ${itemIndex === index ? "is-active" : ""}"
                  style="--segment-flex: ${segmentLength}"
                  data-action="seek-scene-preview"
                  data-index="${itemIndex}"
                  title="预览第 ${itemIndex + 1} 段"
                >
                  <span>${itemIndex + 1}</span>
                  <small>${escapeHtml(formatClipSeconds(segmentLength))}</small>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
    </section>
  `;
}

function renderSceneExportSummary() {
  const manifest = sceneExportManifest();
  const total = sceneTotalDuration(state.scene);
  const latestExport = state.sceneExportState || "预览确认后可下载场景包";
  return `
    <section class="scene-export-summary" data-scene-export-summary aria-label="Scenebuilder export summary">
      <div class="scene-export-head">
        <span>Export manifest</span>
        <strong>${manifest.length ? `${manifest.length} 段 · ${escapeHtml(formatClipSeconds(total))}` : "等待加入片段"}</strong>
        <small>${escapeHtml(latestExport)}</small>
      </div>
      ${
        manifest.length
          ? `<div class="scene-export-strip">
              ${manifest
                .map(
                  (item) => `
                    <button
                      class="scene-export-row"
                      data-action="seek-scene-preview"
                      data-index="${item.order - 1}"
                      title="查看第 ${item.order} 段"
                    >
                      <span>${item.order}</span>
                      <strong>${escapeHtml(shortText(item.title, 34))}</strong>
                      <small>${escapeHtml(item.trimLabel)} · ${escapeHtml(formatClipSeconds(item.clipSeconds))}</small>
                    </button>
                  `,
                )
                .join("")}
            </div>`
          : `<p>像 Flow 的 Scenebuilder 一样，加入视频后这里会显示可预览、可裁剪、可下载的场景清单。</p>`
      }
    </section>
  `;
}

function renderSceneBuilderClip(clip, index) {
  const task = state.tasks.find((item) => item.id === clip.taskId);
  const normalizedClip = normalizeSceneClip(clip);
  const status = task ? statusLabel(task) : "已加入";
  return `
    <article class="scene-builder-clip" data-scene-clip style="--scene-clip-index: ${index};">
      <button class="scene-builder-thumb" data-action="select-task" data-task-id="${normalizedClip.taskId}" title="查看片段 ${index + 1}">
        ${
          normalizedClip.videoUrl
            ? `<video src="${escapeAttr(normalizedClip.videoUrl)}" muted playsinline preload="metadata"></video>`
            : `<span class="material-symbols-rounded">movie</span>`
        }
        <em>${index + 1}</em>
      </button>
      <div class="scene-builder-copy">
        <strong>${escapeHtml(shortText(normalizedClip.title, 46))}</strong>
        <small>${escapeHtml(status)} · ${escapeHtml(formatClipSeconds(sceneClipLength(normalizedClip)))} · ${escapeHtml(normalizedClip.aspectRatio)}</small>
        ${renderSceneTrimControls(normalizedClip, index)}
      </div>
      <div class="scene-builder-tools">
        <button data-action="move-scene-left" data-index="${index}" title="前移" ${index === 0 ? "disabled" : ""}>
          <span class="material-symbols-rounded">arrow_back</span>
        </button>
        <button data-action="move-scene-right" data-index="${index}" title="后移" ${index === state.scene.length - 1 ? "disabled" : ""}>
          <span class="material-symbols-rounded">arrow_forward</span>
        </button>
        <button data-action="duplicate-scene" data-index="${index}" title="复制片段">
          <span class="material-symbols-rounded">content_copy</span>
        </button>
        <button data-action="remove-scene" data-index="${index}" title="删除片段">
          <span class="material-symbols-rounded">delete</span>
        </button>
      </div>
    </article>
  `;
}

function renderSceneTrimControls(clip, index) {
  const start = sceneTrimStart(clip);
  const end = sceneTrimEnd(clip);
  const length = sceneClipLength(clip);
  return `
    <div class="scene-trim-controls" aria-label="片段裁剪">
      <div>
        <span>开头</span>
        <strong>${escapeHtml(formatClipSeconds(start))}</strong>
        <button data-action="set-scene-trim-start" data-index="${index}" data-delta="-0.5" title="开头提前 0.5 秒">
          <span class="material-symbols-rounded">remove</span>
        </button>
        <button data-action="set-scene-trim-start" data-index="${index}" data-delta="0.5" title="开头后移 0.5 秒">
          <span class="material-symbols-rounded">add</span>
        </button>
      </div>
      <div>
        <span>结尾</span>
        <strong>${escapeHtml(formatClipSeconds(end))}</strong>
        <button data-action="set-scene-trim-end" data-index="${index}" data-delta="-0.5" title="结尾提前 0.5 秒">
          <span class="material-symbols-rounded">remove</span>
        </button>
        <button data-action="set-scene-trim-end" data-index="${index}" data-delta="0.5" title="结尾后移 0.5 秒">
          <span class="material-symbols-rounded">add</span>
        </button>
      </div>
      <small>保留 ${escapeHtml(formatClipSeconds(length))}</small>
    </div>
  `;
}

function renderHistoryPanel() {
  const task = selectedTask();
  const stack = task ? taskStack(task) : [];
  const activeIndex = Math.max(0, stack.findIndex((item) => item.id === task?.id));
  return `
    <div class="backdrop soft-backdrop" data-action="close-history-panel"></div>
    <section class="history-panel" role="dialog" aria-label="历史">
      <div class="history-head">
        <div>
          <span>历史</span>
          <h2>版本历史</h2>
          <p>${task ? `Stack ${activeIndex + 1}/${stack.length} · ${escapeHtml(shortText(task.title, 32))}` : "选择一个视频查看版本"}</p>
        </div>
        <button class="icon-button" data-action="close-history-panel" title="关闭历史">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      ${renderProjectSaveShelf()}

      ${
        task
          ? `<div class="history-hero">
              <div class="history-preview">
                ${renderHistoryPreviewMedia(task)}
              </div>
              <div>
                <strong>${escapeHtml(task.title)}</strong>
                <p>${escapeHtml(shortText(task.prompt, 132))}</p>
              </div>
            </div>
            <div class="history-list">
              ${stack.map((item, index) => renderHistoryVersion(item, index, task.id)).join("")}
            </div>`
          : `<div class="history-empty">
              <span class="material-symbols-rounded">history</span>
              <strong>还没有选中视频</strong>
              <p>生成或选择一个视频后，这里会显示它的 Stack、提示词和可保存版本。</p>
            </div>`
      }
    </section>
  `;
}

function renderProjectSaveShelf() {
  const saved = projectSavedVersions();
  return `
    <section class="project-save-shelf ${saved.length ? "" : "is-empty"}" data-project-save-shelf aria-label="Saved project versions">
      <header>
        <span>Saved to project</span>
        <strong>项目保存</strong>
        <small>${saved.length ? `${saved.length} 个可继续使用的版本` : "从历史保存的版本会出现在这里"}</small>
      </header>
      ${
        saved.length
          ? `<div class="saved-version-grid">
              ${saved
                .map(
                  (item) => `
                    <article class="saved-version-card">
                      <button class="saved-version-main" data-action="select-saved-project-version" data-task-id="${item.id}">
                        <span>${renderHistoryPreviewMedia(item)}</span>
                        <strong>${escapeHtml(shortText(item.title, 30))}</strong>
                        <small>${escapeHtml(formatTime(item.savedToProjectAt || item.createdAt))}</small>
                      </button>
                      <div>
                        <button data-action="add-saved-version-to-scene" data-task-id="${item.id}" title="加入 Scenebuilder">
                          <span class="material-symbols-rounded">playlist_add</span>
                        </button>
                        <button data-action="open-video-edit" data-task-id="${item.id}" title="精修">
                          <span class="material-symbols-rounded">auto_fix_high</span>
                        </button>
                        <button data-action="download-task" data-task-id="${item.id}" title="下载">
                          <span class="material-symbols-rounded">download</span>
                        </button>
                      </div>
                    </article>
                  `,
                )
                .join("")}
            </div>`
          : `<p>点击某个 Stack 版本的“保存到项目”，它会像 Flow 项目素材一样留在这里，之后可直接加入 Scenebuilder。</p>`
      }
    </section>
  `;
}

function renderHistoryPreviewMedia(task) {
  const poster = taskPoster(task);
  if (poster) return `<img src="${escapeAttr(poster)}" alt="${escapeAttr(task.title)} frame" />`;
  if (task.videoUrl) return `<video src="${escapeAttr(task.videoUrl)}" poster="${escapeAttr(poster)}" muted playsinline preload="metadata"></video>`;
  return `<span class="material-symbols-rounded">movie</span>`;
}

function renderHistoryVersion(item, index, activeId) {
  const isActive = item.id === activeId;
  return `
    <article class="history-version ${isActive ? "is-active" : ""}">
      <button class="history-version-main" data-action="select-history-version" data-task-id="${item.id}">
        <span>${index + 1}</span>
        <div>
          <strong>${escapeHtml(item.versionLabel || `V${index + 1}`)} · ${escapeHtml(statusLabel(item))}</strong>
          <small>${escapeHtml(formatTime(item.createdAt))} · ${escapeHtml(modeLabel(item.mode))} · ${escapeHtml(item.duration)}</small>
          <p>${escapeHtml(shortText(item.prompt, 150))}</p>
        </div>
      </button>
      <div class="history-actions">
        <button data-action="save-history-version" data-task-id="${item.id}" ${item.videoUrl ? "" : "disabled"}>
          <span class="material-symbols-rounded">add_to_photos</span>
          <span>保存到项目</span>
        </button>
        <button data-action="save-frame-to-assets" data-task-id="${item.id}" ${item.videoUrl ? "" : "disabled"}>
          <span class="material-symbols-rounded">add_photo_alternate</span>
          <span>存帧</span>
        </button>
        <button data-action="copy-prompt" data-task-id="${item.id}">
          <span class="material-symbols-rounded">notes</span>
          <span>复制词</span>
        </button>
      </div>
    </article>
  `;
}

function renderVideoEditPanel() {
  const task = videoEditSourceTask();
  const trim = normalizeVideoEditTrim(task);
  const turnCount = videoEditTurnCount(task);
  const turnsRemaining = Math.max(0, videoEditTurnLimit - turnCount);
  const limitReached = turnCount >= videoEditTurnLimit;
  const disabled = !task?.videoUrl || limitReached || currentAbort ? "disabled" : "";
  return `
    <div class="backdrop" data-action="close-video-edit"></div>
    <section class="video-edit-panel" role="dialog" aria-label="Omni Flash 视频精修">
      <div class="video-edit-head">
        <div>
          <span>Gemini Omni Flash / 视频精修</span>
          <h2>精修这个视频片段</h2>
          <p>选择最多 ${MAX_VIDEO_EDIT_SEGMENT_SECONDS} 秒片段，写一句自然语言修改，生成结果会进入同一个 Stack。</p>
        </div>
        <button class="icon-button" data-action="close-video-edit" title="关闭视频精修">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>

      ${
        task?.videoUrl
          ? `<div class="video-edit-preview">
              <video src="${escapeAttr(task.videoUrl)}" poster="${escapeAttr(taskPoster(task))}" controls playsinline preload="metadata"></video>
              <div>
                <span>Source clip</span>
                <strong>${escapeHtml(shortText(task.title, 58))}</strong>
                <small>${escapeHtml(modeLabel(task.mode))} · ${escapeHtml(task.duration)} · ${escapeHtml(task.aspectRatio)}</small>
              </div>
            </div>`
          : `<div class="video-edit-empty">
              <span class="material-symbols-rounded">movie_edit</span>
              <strong>先选择一个已生成视频</strong>
              <p>完成的视频才能进入 Omni Flash 视频精修。</p>
            </div>`
      }

      <div class="video-edit-turns" aria-label="视频编辑对话轮次">
        <span class="material-symbols-rounded">forum</span>
        <div>
          <strong>${limitReached ? "已达到 3 轮精修上限" : `还可继续 ${turnsRemaining} 轮精修`}</strong>
          <small>Flow 的视频编辑按同一段上下文连续追问；这里按每个 Stack 最多 ${videoEditTurnLimit} 轮组织。</small>
        </div>
      </div>

      <div class="video-edit-trim-controls" aria-label="选择视频编辑片段">
        <div class="trim-window-summary">
          <span>Selected segment</span>
          <strong>${escapeHtml(formatClipSeconds(trim.start))} - ${escapeHtml(formatClipSeconds(trim.end))}</strong>
          <small>${escapeHtml(formatClipSeconds(trim.length))} / ${MAX_VIDEO_EDIT_SEGMENT_SECONDS}s</small>
        </div>
        <div class="trim-adjust-grid">
          <div>
            <span>片段开头</span>
            <strong>${escapeHtml(formatClipSeconds(trim.start))}</strong>
            <button data-action="adjust-video-edit-trim" data-edge="start" data-delta="-0.5" ${disabled} title="开头提前 0.5 秒">
              <span class="material-symbols-rounded">remove</span>
            </button>
            <button data-action="adjust-video-edit-trim" data-edge="start" data-delta="0.5" ${disabled} title="开头后移 0.5 秒">
              <span class="material-symbols-rounded">add</span>
            </button>
          </div>
          <div>
            <span>片段结尾</span>
            <strong>${escapeHtml(formatClipSeconds(trim.end))}</strong>
            <button data-action="adjust-video-edit-trim" data-edge="end" data-delta="-0.5" ${disabled} title="结尾提前 0.5 秒">
              <span class="material-symbols-rounded">remove</span>
            </button>
            <button data-action="adjust-video-edit-trim" data-edge="end" data-delta="0.5" ${disabled} title="结尾后移 0.5 秒">
              <span class="material-symbols-rounded">add</span>
            </button>
          </div>
        </div>
      </div>

      <label class="video-edit-followup">
        <span>自然语言修改</span>
        <textarea name="video-edit-prompt" rows="5" placeholder="例如：保留人物和构图，把背景换成雨夜霓虹街道，镜头更慢一点。">${escapeHtml(state.editPrompt)}</textarea>
      </label>

      <div class="video-edit-footer">
        <button class="soft-button" data-action="close-video-edit">
          <span class="material-symbols-rounded">close</span>
          <span>取消</span>
        </button>
        <button class="primary-action" data-action="submit-video-edit" ${disabled}>
          <span class="material-symbols-rounded">auto_awesome</span>
          <span>生成精修版本</span>
        </button>
      </div>
    </section>
  `;
}

function assetOperationTask() {
  return state.tasks.find((task) => task.id === state.assetOperationTaskId) || selectedTask();
}

function renderAssetOperationPanel() {
  const task = assetOperationTask();
  if (!task) return "";
  if (state.assetOperationMode === "download") return renderDownloadFormatPanel(task);
  if (state.assetOperationMode === "share") return renderShareDialog(task);
  if (state.assetOperationMode === "youtube") return renderYoutubePublishPanel(task);
  return "";
}

function renderGifExportPanel() {
  const task = state.tasks.find((item) => item.id === state.gifExportTaskId);
  const progress = clampNumber(Number(state.gifExportProgress) || 0, 0, 100);
  const complete = progress >= 100 && Boolean(state.gifExportBlobUrl);
  const message = state.gifExportMessage || (complete ? "270p GIF 已生成。" : "正在准备 270p GIF...");
  return `
    <div class="backdrop" data-action="cancel-gif-export"></div>
    <section class="gif-export-panel" data-gif-export-panel role="dialog" aria-label="270p GIF 导出">
      <header class="asset-operation-head">
        <div>
          <span>更多 / 下载 / 270p GIF</span>
          <h2>270p GIF</h2>
          <p>${escapeHtml(shortText(task?.title || "Flow2API video", 92))}</p>
        </div>
        <button class="icon-button" data-action="cancel-gif-export" title="关闭">
          <span class="material-symbols-rounded">close</span>
        </button>
      </header>
      <div class="gif-export-preview ${complete ? "is-complete" : "is-working"}">
        ${
          complete
            ? `<img src="${escapeAttr(state.gifExportBlobUrl)}" alt="270p GIF preview" />`
            : `<span class="material-symbols-rounded">gif_box</span><strong>正在抽帧并写入 GIF</strong>`
        }
      </div>
      <div class="gif-export-status">
        <div class="gif-progress-track" style="--gif-progress: ${progress}%"><span></span></div>
        <p>${escapeHtml(message)}</p>
      </div>
      <div class="asset-operation-actions">
        <button class="soft-button" data-action="cancel-gif-export">${complete ? "关闭" : "取消导出"}</button>
      </div>
    </section>
  `;
}

function renderAssetOperationShell(task, title, eyebrow, body) {
  return `
    <div class="backdrop" data-action="close-asset-operation"></div>
    <section class="asset-operation-panel" role="dialog" aria-label="${escapeAttr(title)}">
      <header class="asset-operation-head">
        <div>
          <span>${escapeHtml(eyebrow)}</span>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(shortText(task.title, 92))}</p>
        </div>
        <button class="icon-button" data-action="close-asset-operation" title="关闭">
          <span class="material-symbols-rounded">close</span>
        </button>
      </header>
      ${body}
    </section>
  `;
}

function renderDownloadFormatPanel(task) {
  const body = `
    <div class="download-format-grid">
      <button data-action="download-task-format" data-task-id="${task.id}" data-format="mp4" ${task.videoUrl ? "" : "disabled"}>
        <span class="material-symbols-rounded">movie</span>
        <strong>视频文件 MP4</strong>
        <small>下载当前生成的视频文件</small>
      </button>
      <button data-action="download-task-format" data-task-id="${task.id}" data-format="gif-270p" ${task.videoUrl ? "" : "disabled"}>
        <span class="material-symbols-rounded">gif_box</span>
        <strong>270p GIF</strong>
        <small>Flow 的 GIF 下载入口；当前会提示转码状态</small>
      </button>
      <button data-action="download-task-format" data-task-id="${task.id}" data-format="metadata-json">
        <span class="material-symbols-rounded">data_object</span>
        <strong>项目清单 JSON</strong>
        <small>导出提示词、模型、时长和视频链接</small>
      </button>
    </div>
  `;
  return renderAssetOperationShell(task, "下载", "更多 / 下载", body);
}

function renderShareDialog(task) {
  const body = `
    <div class="share-dialog-body">
      <label class="share-option-row">
        <span>
          <strong>包含输入素材</strong>
          <small>分享时包含提示词、模型、画幅和输入素材摘要</small>
        </span>
        <input type="checkbox" data-share-include-inputs ${state.shareIncludeInputs ? "checked" : ""} />
      </label>
      <div class="share-link-preview">
        <span>${escapeHtml(task.videoUrl || "视频完成后会生成可复制链接")}</span>
      </div>
      <footer class="asset-operation-actions">
        <button data-action="close-asset-operation">取消</button>
        <button class="primary-action" data-action="copy-share-link" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
          <span class="material-symbols-rounded">content_copy</span>
          <span>复制链接</span>
        </button>
      </footer>
    </div>
  `;
  return renderAssetOperationShell(task, "分享", "更多 / 分享", body);
}

function renderYoutubePublishPanel(task) {
  const draft = {
    title: state.youtubePublishDraft.title || task.title,
    description: state.youtubePublishDraft.description || `由 Flow2API Studio 生成：${task.prompt}`,
    visibility: state.youtubePublishDraft.visibility || "unlisted",
  };
  const body = `
    <form class="youtube-publish-form" data-youtube-publish-form>
      <label>
        <span>标题</span>
        <input name="youtube-title" value="${escapeAttr(draft.title)}" data-youtube-field="title" />
      </label>
      <label>
        <span>描述</span>
        <textarea name="youtube-description" rows="4" data-youtube-field="description">${escapeHtml(draft.description)}</textarea>
      </label>
      <label>
        <span>可见性</span>
        <select name="youtube-visibility" data-youtube-field="visibility">
          ${["public", "unlisted", "private"]
            .map((value) => `<option value="${value}" ${draft.visibility === value ? "selected" : ""}>${youtubeVisibilityLabel(value)}</option>`)
            .join("")}
        </select>
      </label>
      <div class="youtube-publish-note">
        <span class="material-symbols-rounded">info</span>
        <p>发布到 YouTube 需要连接 YouTube 频道。当前先保存发布信息并给出明确反馈，避免误以为已经上传。</p>
      </div>
      <footer class="asset-operation-actions">
        <button type="button" data-action="close-asset-operation">取消</button>
        <button type="button" class="primary-action" data-action="submit-youtube-publish" data-task-id="${task.id}" ${task.videoUrl ? "" : "disabled"}>
          <span class="material-symbols-rounded">upload</span>
          <span>发布到 YouTube</span>
        </button>
      </footer>
    </form>
  `;
  return renderAssetOperationShell(task, "发布到 YouTube", "更多 / 发布到 YouTube", body);
}

function renderFlowTvPanel() {
  const completeTasks = state.tasks.filter((task) => task.videoUrl);
  return `
    <div class="backdrop" data-action="close-flow-tv"></div>
    <section class="flow-tv-panel" role="dialog" aria-label="Flow TV">
      <div class="flow-tv-head">
        <div>
          <span>Flow TV</span>
          <h2>灵感和作品</h2>
        </div>
        <button class="icon-button" data-action="close-flow-tv" title="关闭">
          <span class="material-symbols-rounded">close</span>
        </button>
      </div>
      <div class="flow-tv-grid">
        ${flowTvPrompts
          .map(
            (item) => `
              <button class="flow-tv-card prompt-card" data-action="use-flow-tv-prompt" data-prompt="${escapeAttr(item.prompt)}">
                <span>${escapeHtml(item.tag)}</span>
                <strong>${escapeHtml(item.title)}</strong>
                <p>${escapeHtml(item.prompt)}</p>
              </button>
            `,
          )
          .join("")}
        ${
          completeTasks.length
            ? completeTasks
                .slice(0, 6)
                .map(
                  (task) => `
                    <button class="flow-tv-card video-card" data-action="select-flow-tv-task" data-task-id="${task.id}">
                      <video src="${escapeAttr(task.videoUrl)}" muted playsinline preload="metadata"></video>
                      <strong>${escapeHtml(shortText(task.title, 38))}</strong>
                      <span>${escapeHtml(task.duration)} · ${escapeHtml(task.aspectRatio)}</span>
                    </button>
                  `,
                )
                .join("")
            : `<div class="flow-tv-empty">生成完成的视频会出现在这里。</div>`
        }
      </div>
    </section>
  `;
}

function renderToastHost() {
  return `<div class="toast-host" aria-live="polite" aria-atomic="true"></div>`;
}

function bindEvents() {
  document.querySelector("[data-form='generate']")?.addEventListener("submit", onGenerate);

  document.querySelectorAll("[data-segment]").forEach((segment) => {
    segment.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-value]");
      if (!button) return;
      const key = segment.dataset.segment;
      setState({ [key]: button.dataset.value });
    });
  });

  document.querySelector("[name='prompt']")?.addEventListener("input", (event) => {
    state.prompt = event.target.value;
    persist();
  });

  document.querySelector("[name='camera']")?.addEventListener("input", (event) => {
    state.camera = event.target.value;
    persist();
  });

  document.querySelector("[name='style']")?.addEventListener("input", (event) => {
    state.style = event.target.value;
    persist();
  });

  document.querySelector("[data-add-menu-search]")?.addEventListener("input", (event) => {
    setState({ addMenuQuery: event.target.value });
  });

  document.querySelector("[name='video-edit-prompt']")?.addEventListener("input", (event) => {
    state.editPrompt = event.target.value;
    persist();
  });

  document.querySelector("[data-share-include-inputs]")?.addEventListener("change", (event) => {
    state.shareIncludeInputs = event.target.checked;
    persist();
  });

  document.querySelectorAll("[data-youtube-field]").forEach((field) => {
    field.addEventListener("input", updateYoutubePublishDraft);
    field.addEventListener("change", updateYoutubePublishDraft);
  });

  document.querySelectorAll("[data-upload-input]").forEach((input) => {
    input.addEventListener("change", handleUploads);
  });

  document.querySelector("[data-action='set-search-query']")?.addEventListener("input", (event) => {
    setState({ searchQuery: event.target.value });
  });

  const scenePreviewVideo = document.querySelector("[data-scene-preview-video]");
  scenePreviewVideo?.addEventListener("loadedmetadata", prepareScenePreviewVideo);
  scenePreviewVideo?.addEventListener("timeupdate", onScenePreviewTimeUpdate);
  scenePreviewVideo?.addEventListener("ended", advanceScenePreview);
}

function handleDelegatedAction(event) {
  const target = event.target.closest("[data-action]");
  if (!target || !app.contains(target)) return;
  handleAction({ currentTarget: target });
}

function handleAction(event) {
  const target = event.currentTarget;
  const action = target.dataset.action;

  if (action === "new-project") newProject();
  if (action === "open-project-home") setState({ projectHomeOpen: true });
  if (action === "close-project-home") setState({ projectHomeOpen: false });
  if (action === "create-project-from-home") newProject();
  if (action === "start-flow-create") {
    pendingGenerationFocus = true;
    setState({ projectHomeOpen: false, activeFilter: "videos", activeMode: "text", model: VERIFIED_VIDEO_MODEL, generationPanelOpen: false, addMenuOpen: false, videoEditPanelOpen: false });
    focusPrompt();
  }
  if (action === "set-filter") setState({ activeFilter: target.dataset.filter });
  if (action === "clear-search") setState({ searchQuery: "" });
  if (action === "toggle-filter-panel") setState({ filterPanelOpen: !state.filterPanelOpen, addMenuOpen: false, generationPanelOpen: false, cameraMotionPanelOpen: false, videoEditPanelOpen: false });
  if (action === "close-filter-panel") setState({ filterPanelOpen: false });
  if (action === "set-filter-type") setState({ filterType: normalizeChoice(target.dataset.value, filterTypeOptions, "all") });
  if (action === "set-status-filter") setState({ statusFilter: normalizeChoice(target.dataset.value, statusFilterOptions, "all") });
  if (action === "set-sort-order") setState({ sortOrder: normalizeChoice(target.dataset.value, sortOrderOptions, "recent") });
  if (action === "reset-filters") setState({ filterType: "all", statusFilter: "all", sortOrder: "recent", searchQuery: "" });
  if (action === "create-collection") createCollection();
  if (action === "open-collection") openCollection(target.dataset.collectionId);
  if (action === "close-collection") setState({ activeCollectionId: "", searchQuery: "", assetMenuOpenId: "" });
  if (action === "open-asset-menu") setState({ assetMenuOpenId: state.assetMenuOpenId === target.dataset.taskId ? "" : target.dataset.taskId });
  if (action === "close-asset-menu") setState({ assetMenuOpenId: "" });
  if (action === "open-download-menu") openAssetOperation(target.dataset.taskId, "download");
  if (action === "open-share-dialog") openAssetOperation(target.dataset.taskId, "share");
  if (action === "open-youtube-publish") openAssetOperation(target.dataset.taskId, "youtube");
  if (action === "close-asset-operation") closeAssetOperation();
  if (action === "cancel-gif-export") cancelGifExport();
  if (action === "open-project") openProject(target.dataset.project || state.activeProject);
  if (action === "select-task") selectTask(target.dataset.taskId);
  if (action === "set-mode") setMode(target.dataset.mode);
  if (action === "set-model") setModel(target.dataset.model);
  if (action === "set-voice-reference") setVoiceReference(target.dataset.voice);
  if (action === "prepare-voice-reference") prepareVoiceReference();
  if (action === "set-camera") setCamera(target.dataset.camera);
  if (action === "set-camera-motion") setCamera(target.dataset.camera);
  if (action === "toggle-agent") setState({ agentMode: !state.agentMode });
  if (action === "open-settings") setState({ settingsOpen: true });
  if (action === "close-settings") setState({ settingsOpen: false });
  if (action === "open-generation-panel") setState({ generationPanelOpen: true, cameraMotionPanelOpen: false, addMenuOpen: false, videoEditPanelOpen: false });
  if (action === "close-generation-panel") setState({ generationPanelOpen: false });
  if (action === "open-camera-motion-panel") setState({ cameraMotionPanelOpen: true, generationPanelOpen: false, addMenuOpen: false, filterPanelOpen: false, videoEditPanelOpen: false });
  if (action === "close-camera-motion-panel") setState({ cameraMotionPanelOpen: false });
  if (action === "open-generation-session") openGenerationSession(target.dataset.taskId);
  if (action === "close-generation-session") setState({ generationSessionOpen: false });
  if (action === "close-generation-handoff") setState({ generationHandoffOpen: false, dismissedHandoffRootId: state.activeSessionRootId || taskRootId(generationSessionTasks()[0]) });
  if (action === "focus-generation-results") focusGenerationResults(target.dataset.taskId);
  if (action === "jump-to-composer") focusPrompt();
  if (action === "view-session-task") viewSessionTask(target.dataset.taskId);
  if (action === "toggle-add-menu") setState({ addMenuOpen: !state.addMenuOpen, generationPanelOpen: false, cameraMotionPanelOpen: false, videoEditPanelOpen: false });
  if (action === "close-add-menu") setState({ addMenuOpen: false });
  if (action === "switch-to-text-mode") setState({ activeMode: "text", composerError: "", addMenuOpen: false, generationPanelOpen: false, cameraMotionPanelOpen: false });
  if (action === "open-scene-builder") setState({ sceneBuilderOpen: true, scenePreviewIndex: activeScenePreviewIndex(), addMenuOpen: false, generationPanelOpen: false, cameraMotionPanelOpen: false, videoEditPanelOpen: false });
  if (action === "close-scene-builder") setState({ sceneBuilderOpen: false, scenePreviewPlaying: false });
  if (action === "open-history-panel") openHistoryPanel(target.dataset.taskId);
  if (action === "close-history-panel") setState({ historyPanelOpen: false });
  if (action === "open-video-edit") openVideoEdit(target.dataset.taskId);
  if (action === "close-video-edit") setState({ videoEditPanelOpen: false });
  if (action === "adjust-video-edit-trim") adjustVideoEditTrim(target.dataset.edge, Number(target.dataset.delta));
  if (action === "submit-video-edit") submitVideoEdit().catch(handleGenerationError);
  if (action === "select-history-version") selectHistoryVersion(target.dataset.taskId);
  if (action === "save-history-version") saveHistoryVersionToProject(target.dataset.taskId);
  if (action === "select-saved-project-version") selectSavedProjectVersion(target.dataset.taskId);
  if (action === "add-saved-version-to-scene") addSavedVersionToScene(target.dataset.taskId);
  if (action === "save-frame-to-assets") saveFrameToAssets(target.dataset.taskId);
  if (action === "show-tv") setState({ flowTvOpen: true });
  if (action === "close-flow-tv") setState({ flowTvOpen: false });
  if (action === "show-results") showResults(target.dataset.taskId);
  if (action === "retry-task") retryTask(target.dataset.taskId);
  if (action === "set-aspect") setState({ aspectRatio: target.dataset.aspect || state.aspectRatio });
  if (action === "set-output-count") setState({ outputs: normalizeOutputCount(target.dataset.count) });
  if (action === "set-duration") setState({ duration: target.dataset.duration || state.duration });
  if (action === "output-minus") setState({ outputs: normalizeOutputCount(Number(state.outputs) - 1) });
  if (action === "output-plus") setState({ outputs: normalizeOutputCount(Number(state.outputs) + 1) });
  if (action === "start-generation") generateFromComposer().catch(handleGenerationError);
  if (action === "use-sample") setState({ prompt: target.dataset.prompt || "" });
  if (action === "use-flow-tv-prompt") useFlowTvPrompt(target.dataset.prompt || "");
  if (action === "select-flow-tv-task") selectFlowTvTask(target.dataset.taskId);
  if (action === "use-asset-mode") useAssetForGeneration(Number(target.dataset.index));
  if (action === "remove-upload") removeUpload(Number(target.dataset.index));
  if (action === "assign-upload-role") assignUploadRole(Number(target.dataset.index), target.dataset.role);
  if (action === "insert-asset-mention") insertAssetMention(Number(target.dataset.index));
  if (action === "focus-prompt") focusPrompt();
  if (action === "stop-generation") stopGeneration();
  if (action === "add-scene") addToScene(target.dataset.taskId);
  if (action === "add-selected-scene") addToScene(state.selectedTaskId);
  if (action === "remove-scene") removeScene(Number(target.dataset.index));
  if (action === "move-scene-left") moveScene(Number(target.dataset.index), -1);
  if (action === "move-scene-right") moveScene(Number(target.dataset.index), 1);
  if (action === "duplicate-scene") duplicateScene(Number(target.dataset.index));
  if (action === "preview-scene") previewSceneSequence();
  if (action === "stop-scene-preview") stopScenePreview();
  if (action === "seek-scene-preview") setScenePreviewIndex(Number(target.dataset.index));
  if (action === "set-scene-trim-start") setSceneTrim(Number(target.dataset.index), "start", Number(target.dataset.delta));
  if (action === "set-scene-trim-end") setSceneTrim(Number(target.dataset.index), "end", Number(target.dataset.delta));
  if (action === "use-mode-and-close-add") {
    setMode(target.dataset.mode);
    setState({ addMenuOpen: false });
  }
  if (action === "extend-task") extendTask(target.dataset.taskId);
  if (action === "extend-selected") extendTask(state.selectedTaskId);
  if (action === "download-task") downloadTask(target.dataset.taskId);
  if (action === "share-task") shareTask(target.dataset.taskId);
  if (action === "download-task-format") downloadTaskFormat(target.dataset.taskId, target.dataset.format);
  if (action === "copy-share-link") copyShareLink(target.dataset.taskId);
  if (action === "submit-youtube-publish") submitYoutubePublish(target.dataset.taskId);
  if (action === "copy-prompt") copyPrompt(target.dataset.taskId);
  if (action === "rename-task") renameTask(target.dataset.taskId);
  if (action === "duplicate-task") duplicateTask(target.dataset.taskId);
  if (action === "add-task-to-collection") addTaskToCollection(target.dataset.taskId);
  if (action === "add-upload-to-collection") addUploadToCollection(Number(target.dataset.index));
  if (action === "delete-task") deleteTask(target.dataset.taskId);
  if (action === "clear-history") clearHistory();
  if (action === "export-json") exportJson();
  if (action === "export-scene-json") exportSceneJson();
  if (action === "download-scene") downloadScene();
  if (action === "health") checkHealth();
  if (action === "open-help") toast("提示：先写镜头，再选模式和画幅，生成后可加入场景或延展。");
}

function selectedTask() {
  return state.tasks.find((task) => task.id === state.selectedTaskId) || state.tasks[0] || null;
}

function runningTask() {
  return state.tasks.find((task) => task.status === "running") || null;
}

function taskRootId(task) {
  return task?.rootId || task?.parentTaskId || task?.id || "";
}

function latestGenerationSessionRootId(tasks = state.tasks) {
  return [...(Array.isArray(tasks) ? tasks : [])]
    .filter((task) => task && (task.status === "running" || task.status === "complete" || task.status === "error"))
    .sort((first, second) => new Date(second.updatedAt || second.createdAt || 0) - new Date(first.updatedAt || first.createdAt || 0))
    .map((task) => taskRootId(task))
    .find(Boolean) || "";
}

function taskStack(task) {
  const rootId = taskRootId(task);
  if (!rootId) return task ? [task] : [];
  return state.tasks
    .filter((item) => taskRootId(item) === rootId)
    .sort((first, second) => new Date(first.createdAt || 0) - new Date(second.createdAt || 0));
}

function generationSessionTasks() {
  const seedTask =
    (state.activeSessionRootId && state.tasks.find((task) => taskRootId(task) === state.activeSessionRootId)) ||
    runningTask() ||
    selectedTask() ||
    state.tasks[0];
  const rootId = state.activeSessionRootId || taskRootId(seedTask);
  if (!rootId) return [];
  return state.tasks
    .filter((task) => taskRootId(task) === rootId)
    .sort((first, second) => new Date(first.createdAt || 0) - new Date(second.createdAt || 0));
}

function shouldShowGenerationHandoff(tasks = generationSessionTasks()) {
  if (!tasks.length) return false;
  const rootId = state.activeSessionRootId || taskRootId(tasks[0]);
  if (!rootId) return false;
  return state.generationHandoffOpen || state.dismissedHandoffRootId !== rootId;
}

function generationStageForTask(task) {
  if (!task) return 0;
  if (task.status === "complete") return generationStageSteps.length - 1;
  if (task.status === "error") return generationStageSteps.length - 1;
  const progress = Number(task.progress || 0);
  if (progress < 10) return 0;
  if (progress < 30) return 1;
  if (progress < 72) return 2;
  if (progress < 96) return 3;
  return 4;
}

function sessionProgressSummary(tasks) {
  if (!tasks.length) return { progress: 0, label: "等待第一次生成任务。" };
  const complete = tasks.filter((task) => task.status === "complete").length;
  const running = tasks.filter((task) => task.status === "running").length;
  const failed = tasks.filter((task) => task.status === "error").length;
  const progress = Math.round(tasks.reduce((sum, task) => sum + Number(task.progress || 0), 0) / tasks.length);
  const label = running
    ? `${running} 个视频正在生成，${complete} 个已完成。`
    : failed
      ? `${complete} 个已完成，${failed} 个需要处理。`
      : `${complete} 个视频已生成，可以播放或继续剪辑。`;
  return { complete, running, failed, progress, label };
}

function filteredTasks() {
  let tasks = [];
  if (state.activeFilter === "all" || state.activeFilter === "videos") tasks = state.tasks;
  if (state.activeFilter === "scenes") {
    const ids = new Set(state.scene.map((clip) => clip.taskId));
    tasks = state.tasks.filter((task) => ids.has(task.id));
  }
  return sortPanelTasks(filterBySearch(filterTasksByPanel(tasks)));
}

function filterTasksByPanel(tasks) {
  return tasks.filter((task) => {
    const typeMatches = state.filterType === "all" || task.mode === state.filterType;
    const statusMatches = state.statusFilter === "all" || task.status === state.statusFilter;
    return typeMatches && statusMatches;
  });
}

function sortPanelTasks(tasks) {
  const sorted = [...tasks];
  if (state.sortOrder === "oldest") {
    return sorted.sort((first, second) => new Date(first.createdAt || 0) - new Date(second.createdAt || 0));
  }
  if (state.sortOrder === "name") {
    return sorted.sort((first, second) => String(first.title || "").localeCompare(String(second.title || ""), "zh-CN"));
  }
  return sorted.sort((first, second) => new Date(second.createdAt || 0) - new Date(first.createdAt || 0));
}

function hasActivePanelFilters() {
  return state.filterType !== "all" || state.statusFilter !== "all" || state.sortOrder !== "recent";
}

function activeFilterSummary() {
  const parts = [];
  if (state.filterType !== "all") parts.push(filterTypeOptions.find((option) => option.id === state.filterType)?.label);
  if (state.statusFilter !== "all") parts.push(statusFilterOptions.find((option) => option.id === state.statusFilter)?.label);
  if (state.sortOrder !== "recent") parts.push(sortOrderOptions.find((option) => option.id === state.sortOrder)?.label);
  return parts.filter(Boolean).join(" / ");
}

function filterOptionCount(optionId, stateKey) {
  if (stateKey === "sortOrder") return optionId === state.sortOrder ? "当前" : "排序";
  const scoped = stateKey === "filterType"
    ? state.tasks.filter((task) => optionId === "all" || task.mode === optionId)
    : state.tasks.filter((task) => optionId === "all" || task.status === optionId);
  return scoped.length;
}

function filterBySearch(items) {
  const query = state.searchQuery.trim().toLowerCase();
  if (!query) return items;
  return items.filter((item) => {
    const haystack = [
      item.title,
      item.prompt,
      item.name,
      item.mode,
      item.aspectRatio,
      item.duration,
      item.message,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

function addMenuAssets() {
  const query = state.addMenuQuery.trim().toLowerCase().replace(/^@/, "");
  return state.uploads.filter((asset) => {
    if (!asset.dataUrl?.startsWith("data:image/")) return false;
    if (!query) return true;
    return [asset.name, asset.role, assetKind(asset)].filter(Boolean).join(" ").toLowerCase().includes(query);
  });
}

function roleAsset(role) {
  return state.uploads.find((asset) => asset.role === role);
}

function assetRoleLabel(role) {
  if (role === "start-frame") return "开始帧";
  if (role === "end-frame") return "结束帧";
  if (role === "ingredient") return "素材";
  if (role === "character") return "角色";
  return "@引用";
}

function activeMode() {
  return modeOptions.find((mode) => mode.id === state.activeMode) || modeOptions[0];
}

function selectedVoiceReference(value = state.voiceReference) {
  return voiceOptions.find((voice) => voice.id === value) || voiceOptions[0];
}

function normalizeChoice(value, options, fallback) {
  return options.some((option) => option.id === value) ? value : fallback;
}

function requiresPromptAssets(modeId = state.activeMode) {
  return modeId === "frames" || modeId === "ingredients";
}

function hasPromptImageAssets(uploads = state.uploads) {
  return uploads.some((asset) => asset.dataUrl?.startsWith("data:image/"));
}

function promptAssetMessage(modeId = state.activeMode) {
  if (modeId === "frames") return "首尾帧成片需要先添加开始帧或结束帧图片。";
  if (modeId === "ingredients") return "素材成片需要先添加人物、物品或场景参考图。";
  return "这个模式需要先添加参考素材。";
}

function setMode(modeId) {
  const mode = modeOptions.find((item) => item.id === modeId);
  if (!mode) return;
  const patch = { activeMode: mode.id, composerError: "", voiceReference: "none" };
  if (mode.id === "extend") {
    const task = selectedTask();
    if (task?.prompt) {
      patch.prompt = `${task.prompt}\n\n继续这个镜头，保持主体、光线、构图和运动连贯。`;
    }
  }
  if ((mode.id === "frames" || mode.id === "ingredients") && !state.uploads.length) {
    patch.composerError = promptAssetMessage(mode.id);
  }
  setState(patch);
}

function prepareVoiceReference() {
  const voiceReference = state.voiceReference === "none" ? "andrew" : state.voiceReference;
  setState({
    model: VERIFIED_VIDEO_MODEL,
    activeMode: "ingredients",
    voiceReference,
    generationPanelOpen: true,
    addMenuOpen: false,
    composerError: "",
  });
  toast("已切到 Omni Flash 声音引用流程，请添加素材并描述角色说话方式。");
}

function setVoiceReference(id) {
  const voice = selectedVoiceReference(id);
  const patch = {
    voiceReference: voice.id,
    model: voice.id === "none" ? state.model : VERIFIED_VIDEO_MODEL,
    activeMode: voice.id === "none" ? state.activeMode : "ingredients",
    composerError: "",
  };
  setState(patch);
}

function setModel(modelId) {
  const model = modelOptions.find((item) => item.id === normalizeModelProfile(modelId));
  if (!model) return;
  setState({ model: model.id, settingsOpen: false });
  toast(`已切换到 ${model.label}`);
}

function setCamera(name) {
  const preset = cameraOptions.find(([label]) => label === name);
  if (!preset) return;
  setState({ cameraName: preset[0], camera: preset[1], cameraMotionPanelOpen: false });
}

function selectedCameraMotion() {
  return cameraMotionOptions.find((option) => option.label === state.cameraName) || cameraMotionOptions[0];
}

async function onGenerate(event) {
  event.preventDefault();
  await generateFromComposer(String(new FormData(event.currentTarget).get("prompt") || "").trim()).catch(handleGenerationError);
}

async function generateFromComposer(promptOverride = "") {
  const prompt = String(promptOverride || document.querySelector("textarea[name='prompt']")?.value || state.prompt || "").trim();

  if (currentAbort) {
    setState({ composerError: "已有视频正在生成，完成或停止后再开始新的任务。" });
    showResults();
    return;
  }

  if (!prompt) {
    setState({ composerError: "先写一段镜头提示词。" });
    focusPrompt();
    return;
  }

  if (requiresPromptAssets(state.activeMode) && !hasPromptImageAssets()) {
    setState({
      composerError: promptAssetMessage(state.activeMode),
      addMenuOpen: true,
      generationPanelOpen: false,
    });
    return;
  }

  await startGeneration(prompt, state.outputs);
}

async function startGeneration(prompt, outputCount = state.outputs, generationOptions = {}) {
  const parentTask =
    state.tasks.find((item) => item.id === generationOptions.parentTaskId) ||
    (state.activeMode === "extend" ? selectedTask() : null);
  const count = normalizeOutputCount(outputCount);
  const rootId = generationOptions.rootId || (parentTask ? taskRootId(parentTask) : createStableId("session"));
  const jobs = Array.from({ length: count }, (_, index) =>
    createTask(prompt, {
      rootId,
      parentTaskId: parentTask?.id || "",
      variationIndex: index,
      editRequest: generationOptions.editRequest || null,
    }),
  );
  state.prompt = prompt;
  state.activeProject = titleFromPrompt(prompt);
  state.activeFilter = "videos";
  state.filterType = "all";
  state.statusFilter = "all";
  state.sortOrder = "recent";
  state.activeSessionRootId = rootId;
  state.dismissedHandoffRootId = "";
  state.composerError = "";
  state.outputs = count;
  Object.assign(state, prepareGenerationLaunchState());
  state.tasks = [...jobs, ...state.tasks].slice(0, 60);
  state.selectedTaskId = jobs[0].id;
  currentAbort = new AbortController();
  addActivity(`已创建 ${jobs.length} 个视频任务，正在生成主舞台实时更新。`, "running");
  pendingGenerationFocus = true;
  persist();
  render();
  toast("任务已开始，输出会先出现在生成主舞台。");

  try {
    for (const task of jobs) {
      if (!currentAbort) break;
      if (isDemoMode) {
        await simulateGeneration(task.id, currentAbort.signal);
      } else {
        await streamOneGeneration(task.id, currentAbort.signal);
      }
    }
  } catch (error) {
    if (error?.name === "AbortError") {
      addActivity("任务已停止。", "error");
    } else {
      throw error;
    }
  } finally {
    currentAbort = null;
    persist();
    render();
  }
}

function prepareGenerationLaunchState() {
  return {
    projectHomeOpen: false,
    settingsOpen: false,
    flowTvOpen: false,
    generationPanelOpen: false,
    cameraMotionPanelOpen: false,
    generationSessionOpen: false,
    generationHandoffOpen: true,
    addMenuOpen: false,
    sceneBuilderOpen: false,
    scenePreviewPlaying: false,
    historyPanelOpen: false,
    videoEditPanelOpen: false,
    filterPanelOpen: false,
    assetMenuOpenId: "",
  };
}

function createTask(prompt, options = {}) {
  const now = new Date().toISOString();
  const modelProfile = normalizeModelProfile(state.model);
  const draftTask = {
    mode: state.activeMode,
    model: modelProfile,
    aspectRatio: state.aspectRatio,
    duration: state.duration,
  };
  return {
    id: createStableId("task"),
    title: titleFromPrompt(prompt),
    prompt,
    mode: draftTask.mode,
    model: draftTask.model,
    resolvedModel: resolveVideoModel(draftTask),
    aspectRatio: state.aspectRatio,
    duration: state.duration,
    cameraName: state.cameraName,
    camera: state.camera,
    style: state.style,
    voiceReference: state.voiceReference,
    editRequest: options.editRequest || null,
    editTrimStart: options.editRequest?.trimStart ?? null,
    editTrimEnd: options.editRequest?.trimEnd ?? null,
    sourceTaskId: options.editRequest?.sourceTaskId || "",
    uploads: [...state.uploads],
    rootId: options.rootId || "",
    parentTaskId: options.parentTaskId || "",
    versionLabel: options.editRequest?.turnIndex ? `Edit ${options.editRequest.turnIndex}` : options.variationIndex != null ? `V${Number(options.variationIndex) + 1}` : "V1",
    status: "running",
    progress: 2,
    message: "已排队，正在准备任务",
    createdAt: now,
    updatedAt: now,
    videoUrl: "",
    mediaId: "",
  };
}

async function streamOneGeneration(id, signal) {
  updateTask(id, { progress: 5, message: "正在连接 Flow2API", status: "running" });
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  try {
    const response = await fetch("/studio-api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: composeSubmissionPrompt(task),
        model: resolveVideoModel(task),
        aspectRatio: task.aspectRatio,
        duration: task.duration,
        camera: task.camera,
        style: task.style,
        voiceReference: task.voiceReference,
        editRequest: task.editRequest,
        mode: modeLabel(task.mode),
        assets: task.uploads
          .filter((asset) => asset.dataUrl?.startsWith("data:image/"))
          .map((asset) => ({ name: asset.name, type: asset.type, dataUrl: asset.dataUrl })),
      }),
      signal,
    });

    if (!response.ok || !response.body) {
      updateTask(id, { status: "error", progress: 100, message: `请求失败：HTTP ${response.status}` });
      addActivity("生成请求失败，请检查 API。", "error");
      toast(`生成失败：HTTP ${response.status}`);
      return;
    }

    await readEventStream(response.body, {
      status(data) {
        updateTask(id, {
          progress: Number(data.progress || 8),
          message: translateStatus(data.message || "正在准备"),
          resolvedModel: data.model || task.resolvedModel || resolveVideoModel(task),
        });
      },
      progress(data) {
        const existing = state.tasks.find((item) => item.id === id);
        updateTask(id, {
          progress: Number(data.progress || existing?.progress || 18),
          message: translateStatus(data.message || "正在生成视频"),
        });
      },
      result(data) {
        pendingFocusTaskId = id;
        updateTask(id, {
          status: "complete",
          progress: 100,
          message: "视频已生成，可以播放、加入场景或下载",
          videoUrl: data.videoUrl || "",
          mediaId: data.mediaId || "",
          completedAt: data.completedAt || new Date().toISOString(),
        });
        addActivity("视频生成完成。", "complete");
        toast("视频已生成，已放到视频结果区。");
      },
      error(data) {
        pendingFocusTaskId = id;
        updateTask(id, {
          status: "error",
          progress: 100,
          message: data.message || "生成失败",
        });
        addActivity("生成失败。", "error");
        toast(data.message || "生成失败。");
      },
      done() {
        const item = state.tasks.find((taskItem) => taskItem.id === id);
        if (item?.status === "running") {
          updateTask(id, {
            status: "error",
            progress: 100,
            message: "任务结束，但没有返回视频链接。请查看后台日志或换一个模型重试。",
          });
          addActivity("任务结束但没有返回视频链接。", "error");
        }
      },
    });
  } catch (error) {
    if (error.name === "AbortError") {
      updateTask(id, { status: "error", progress: 100, message: "任务已停止" });
      addActivity("任务已停止。", "error");
      return;
    }
    updateTask(id, { status: "error", progress: 100, message: error.message || "生成失败" });
    addActivity("生成失败。", "error");
    toast(error.message || "生成失败。");
  }
}

async function simulateGeneration(id, signal) {
  const steps = [
    [12, "正在分析提示词"],
    [28, "正在规划镜头"],
    [46, "正在生成关键帧"],
    [68, "正在渲染视频"],
    [86, "正在整理结果"],
  ];
  for (const [progress, message] of steps) {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    updateTask(id, { progress, message });
    await wait(450);
  }
  updateTask(id, {
    status: "complete",
    progress: 100,
    message: "演示任务完成。真实模式会显示 Flow2API 返回的视频。",
    videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    completedAt: new Date().toISOString(),
  });
  addActivity("演示任务完成。", "complete");
}

function updateTask(id, patch) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  Object.assign(task, patch, { updatedAt: new Date().toISOString() });
  if (!state.selectedTaskId) state.selectedTaskId = id;
  persist();
  render();
}

function showResults(id = state.selectedTaskId) {
  const task = state.tasks.find((item) => item.id === id) || selectedTask();
  if (task) {
    pendingFocusTaskId = task.id;
    setState({ activeFilter: "videos", selectedTaskId: task.id, filterPanelOpen: false, assetMenuOpenId: "" });
    return;
  }
  setState({ activeFilter: "videos", filterPanelOpen: false, assetMenuOpenId: "" });
}

function openGenerationSession(id = state.selectedTaskId) {
  const task = state.tasks.find((item) => item.id === id) || runningTask() || selectedTask();
  pendingGenerationFocus = true;
  setState({
    generationSessionOpen: false,
    generationHandoffOpen: true,
    activeSessionRootId: taskRootId(task),
    dismissedHandoffRootId: "",
    activeFilter: "videos",
    generationPanelOpen: false,
    addMenuOpen: false,
    filterPanelOpen: false,
    assetMenuOpenId: "",
    historyPanelOpen: false,
  });
}

function viewSessionTask(id) {
  const task = state.tasks.find((item) => item.id === id) || generationSessionTasks()[0];
  if (!task) {
    setState({ generationSessionOpen: false, generationHandoffOpen: false });
    return;
  }
  pendingFocusTaskId = task.id;
  setState({
    activeFilter: "videos",
    selectedTaskId: task.id,
    activeSessionRootId: taskRootId(task),
    dismissedHandoffRootId: "",
    generationSessionOpen: false,
    generationHandoffOpen: true,
    filterPanelOpen: false,
    assetMenuOpenId: "",
    historyPanelOpen: false,
  });
}

async function retryTask(id) {
  if (currentAbort) {
    toast("已有视频正在生成，完成或停止后再重试。");
    return;
  }
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  Object.assign(state, {
    prompt: task.prompt,
    activeMode: task.mode,
    model: task.model,
    aspectRatio: task.aspectRatio,
    duration: task.duration,
    cameraName: task.cameraName,
    camera: task.camera,
    style: task.style,
    voiceReference: task.voiceReference || "none",
    uploads: Array.isArray(task.uploads) ? task.uploads : [],
    activeFilter: "videos",
  });
  persist();
  render();
  await startGeneration(task.prompt, 1, { rootId: taskRootId(task), parentTaskId: task.id });
}

function runKicker(task) {
  if (task.status === "complete") return "生成完成";
  if (task.status === "error") return "需要处理";
  if ((task.progress || 0) < 10) return "正在排队";
  return "正在生成";
}

function runTitle(task) {
  if (task.status === "complete") return "视频已经生成，可以继续剪辑";
  if (task.status === "error") return "这次没有拿到视频结果";
  return "Flow2API 正在生成你的视频";
}

function runHint(task) {
  if (task.status === "complete") return "点击查看结果，可播放、下载、延展或加入场景。";
  if (task.status === "error") return "可以再次生成，或切换模型、时长后重试。";
  return "生成任务会保持在这里，完成后自动切到最新视频。";
}

function runIcon(task) {
  if (task.status === "complete") return "check";
  if (task.status === "error") return "priority_high";
  return "auto_awesome";
}

function composeVideoEditPrompt(task) {
  const edit = task.editRequest || {};
  const sourceTask = state.tasks.find((item) => item.id === edit.sourceTaskId) || {};
  const trim = normalizeVideoEditTrim(task, edit.trimStart ?? task.editTrimStart, edit.trimEnd ?? task.editTrimEnd);
  const editInstruction = String(edit.editPrompt || task.prompt || "").trim();
  const sourceTitle = edit.sourceTitle || sourceTask.title || "已生成视频";
  const sourcePrompt = edit.sourcePrompt || sourceTask.prompt || "无源提示词记录";
  const turnIndex = clampNumber(Number(edit.turnIndex) || 1, 1, videoEditTurnLimit);
  const sourceVideoUrl = edit.sourceVideoUrl || sourceTask.videoUrl || "";
  return [
    "请执行 Omni Flash 视频精修任务：基于源视频的选中片段进行修改，而不是重新创作一个无关镜头。",
    "",
    `源视频：${sourceTitle}。`,
    sourceVideoUrl ? `源视频 URL：${sourceVideoUrl}` : "源视频 URL：已在当前项目中选中。",
    `选中片段：${formatClipSeconds(trim.start)} 到 ${formatClipSeconds(trim.end)}，总长 ${formatClipSeconds(trim.length)}，不得超过 ${MAX_VIDEO_EDIT_SEGMENT_SECONDS}s。`,
    `对话轮次：第 ${turnIndex}/${videoEditTurnLimit} 轮，请继承同一个 Stack 的人物、场景、光线、构图和运动连续性。`,
    `修改要求：${editInstruction}`,
    "",
    `源提示词：${sourcePrompt}`,
    `画幅：${task.aspectRatio}。时长：${task.duration}。`,
    `镜头运动：${task.cameraName}，${task.camera}。`,
    `视觉风格：${task.style}。`,
    "只修改用户要求的部分，保留源视频可识别主体和时间连续性。",
    "不要在画面里生成字幕、水印、界面文字或 Logo。",
  ].join("\n");
}

function composeSubmissionPrompt(task) {
  if (task.mode === "edit" || task.editRequest) return composeVideoEditPrompt(task);

  const references = assetReferencePrompt(task.uploads);
  const voice = selectedVoiceReference(task.voiceReference);
  const voicePrompt =
    voice.id === "none"
      ? "没有选择声音引用。"
      : `声音引用：${voice.prompt}。请保持这个角色声音的口吻、节奏和一致性；如果模型无法直接生成声音，也请把口型、表演和镜头节奏按这个声音参考设计。`;
  return [
    task.prompt,
    "",
    `创作模式：${modeLabel(task.mode)}。`,
    voicePrompt,
    `智能代理：${state.agentMode ? "开启，请主动补全镜头连续性和提示词细节" : "关闭"}。`,
    `画幅：${task.aspectRatio}。时长：${task.duration}。`,
    `镜头运动：${task.cameraName}，${task.camera}。`,
    `视觉风格：${task.style}。`,
    references,
    "不要在画面里生成字幕、水印、界面文字或 Logo。",
  ].join("\n");
}

function assetReferencePrompt(uploads = []) {
  const assets = Array.isArray(uploads) ? uploads : [];
  if (!assets.length) return "没有上传参考素材。";
  const summary = assets.map((asset) => {
    const role = assetRoleLabel(asset.role);
    const mention = `@${String(asset.name || "").replace(/\s+/g, "_")}`;
    return `${role}：${asset.name}${asset.role ? `（${mention}）` : ""}`;
  });
  const start = assets.find((asset) => asset.role === "start-frame");
  const end = assets.find((asset) => asset.role === "end-frame");
  const ingredients = assets.filter((asset) => asset.role === "ingredient" || asset.role === "character");
  return [
    `参考素材：${summary.join("；")}。`,
    start ? `开始帧参考：${start.name}，视频开头应贴合这张图。` : "",
    end ? `结束帧参考：${end.name}，视频结尾应贴合这张图。` : "",
    ingredients.length ? `素材成片素材：${ingredients.map((asset) => asset.name).join("，")}，请保持主体一致性。` : "",
  ].filter(Boolean).join("\n");
}

async function readEventStream(stream, handlers) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";

    for (const rawEvent of events) {
      const lines = rawEvent.split(/\r?\n/);
      const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
      const dataLine = lines.find((line) => line.startsWith("data:"))?.slice(5).trim();
      if (!eventName || !dataLine) continue;
      let data = {};
      try {
        data = JSON.parse(dataLine);
      } catch {
        data = { message: dataLine };
      }
      handlers[eventName]?.(data);
    }
  }
}

async function handleUploads(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  const uploadRole = event.target.dataset.uploadRole || "";

  const accepted = files
    .slice(0, 6)
    .filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast("当前参考素材先支持图片，视频延展会使用已生成片段。");
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast(`${file.name} 超过 10MB，请先压缩。`);
        return false;
      }
      return true;
    });

  const uploads = await Promise.all(
    accepted.map(async (file) => ({
      id: createStableId("asset"),
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      dataUrl: await readFileAsDataUrl(file),
      role: uploadRole,
      addedAt: new Date().toISOString(),
    })),
  );
  if (!uploads.length) return;
  const nextMode = uploadRole === "start-frame" || uploadRole === "end-frame" ? "frames" : uploadRole ? "ingredients" : state.activeMode;
  setState({
    uploads: [...state.uploads, ...uploads].slice(0, 12),
    activeMode: nextMode,
    composerError: "",
    addMenuOpen: Boolean(uploadRole),
  });
  toast(uploadRole ? `已添加到${assetRoleLabel(uploadRole)}。` : `已添加 ${uploads.length} 个参考素材。`);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result || "")));
    reader.addEventListener("error", () => reject(reader.error || new Error("读取素材失败")));
    reader.readAsDataURL(file);
  });
}

function removeUpload(index) {
  const uploads = [...state.uploads];
  uploads.splice(index, 1);
  setState({ uploads });
}

function assignUploadRole(index, role) {
  const asset = state.uploads[index];
  if (!asset || !["start-frame", "end-frame", "ingredient", "character"].includes(role)) return;
  const uploads = state.uploads.map((item, itemIndex) => {
    if ((role === "start-frame" || role === "end-frame") && item.role === role) {
      return { ...item, role: "" };
    }
    if (itemIndex === index) return { ...item, role };
    return item;
  });
  setState({
    uploads,
    activeMode: role === "start-frame" || role === "end-frame" ? "frames" : "ingredients",
    composerError: "",
    addMenuOpen: true,
  });
  toast(`${asset.name} 已设为${assetRoleLabel(role)}。`);
}

function insertAssetMention(index) {
  const asset = state.uploads[index];
  if (!asset) return;
  const mention = `@${asset.name.replace(/\s+/g, "_")}`;
  const prompt = state.prompt.includes(mention)
    ? state.prompt
    : `${state.prompt.trim()} ${mention}`.trim();
  setState({
    prompt,
    addMenuOpen: false,
    composerError: "",
  });
  focusPrompt();
  toast(`已插入 @引用：${asset.name}`);
}

function imageUploads() {
  return state.uploads.filter((asset) => asset.dataUrl?.startsWith("data:image/"));
}

function taskPoster(task) {
  if (!task) return "";
  const candidateIds = new Set([task.id, task.savedFromTaskId, task.parentTaskId, taskRootId(task)].filter(Boolean));
  return (
    state.uploads.find((asset) => asset.dataUrl?.startsWith("data:image/") && candidateIds.has(asset.sourceTaskId))?.dataUrl ||
    ""
  );
}

function projectSavedVersions(limit = 6) {
  return state.tasks
    .filter((task) => task?.videoUrl && task.savedToProjectAt)
    .sort((a, b) => new Date(b.savedToProjectAt || b.createdAt).getTime() - new Date(a.savedToProjectAt || a.createdAt).getTime())
    .slice(0, limit);
}

function assetKind(asset) {
  if (asset.type?.startsWith("image/")) return "图片";
  if (asset.type?.startsWith("video/")) return "视频";
  return "素材";
}

function formatBytes(bytes = 0) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatSceneTotal(scene) {
  const seconds = sceneTotalDuration(scene);
  if (!seconds) return "0s";
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

function sceneTotalDuration(scene = []) {
  return Math.round(scene.reduce((sum, clip) => sum + sceneClipLength(clip), 0) * 10) / 10;
}

function sceneClipLength(clip) {
  const start = sceneTrimStart(clip);
  const end = sceneTrimEnd(clip);
  return Math.max(0.5, Math.round((end - start) * 10) / 10);
}

function durationSeconds(value) {
  const match = String(value || "").match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function sceneClipDuration(clip) {
  return Math.max(0.5, durationSeconds(clip?.duration) || 6);
}

function sceneTrimStart(clip) {
  const duration = sceneClipDuration(clip);
  const start = Number(clip?.trimStart);
  const end = sceneTrimEndRaw(clip, duration);
  return clampNumber(Number.isFinite(start) ? roundTrimSecond(start) : 0, 0, Math.max(0, end - 0.5));
}

function sceneTrimEnd(clip) {
  const duration = sceneClipDuration(clip);
  const start = Number(clip?.trimStart);
  const safeStart = Number.isFinite(start) ? roundTrimSecond(start) : 0;
  const end = sceneTrimEndRaw(clip, duration);
  return clampNumber(end, Math.min(duration, safeStart + 0.5), duration);
}

function sceneTrimEndRaw(clip, duration = sceneClipDuration(clip)) {
  const end = Number(clip?.trimEnd);
  return Number.isFinite(end) ? roundTrimSecond(end) : duration;
}

function normalizeScene(scene = []) {
  return scene.map((clip) => normalizeSceneClip(clip));
}

function normalizeSceneClip(clip = {}) {
  const duration = sceneClipDuration(clip);
  const trimStart = sceneTrimStart({ ...clip, duration });
  const trimEnd = sceneTrimEnd({ ...clip, duration, trimStart });
  return {
    ...clip,
    trimStart,
    trimEnd,
  };
}

function activeScenePreviewIndex() {
  if (!state.scene.length) return 0;
  return clampNumber(Number(state.scenePreviewIndex) || 0, 0, state.scene.length - 1);
}

function formatClipSeconds(value) {
  const rounded = Math.round((Number(value) || 0) * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}s` : `${rounded.toFixed(1)}s`;
}

function clampNumber(value, min, max) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function roundTrimSecond(value) {
  return Math.round((Number(value) || 0) * 2) / 2;
}

function useFlowTvPrompt(prompt) {
  if (!prompt) return;
  setState({
    prompt,
    activeMode: "text",
    activeFilter: "videos",
    flowTvOpen: false,
  });
  focusPrompt();
  toast("已套用 Flow TV 灵感。");
}

function selectFlowTvTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  setState({
    selectedTaskId: id,
    activeFilter: "videos",
    flowTvOpen: false,
  });
  pendingFocusTaskId = id;
  focusPendingTask();
}

function useAssetForGeneration(index) {
  const asset = state.uploads[index];
  if (!asset) return;
  const imageCount = imageUploads().length;
  setState({
    activeMode: imageCount > 1 ? "ingredients" : "frames",
    activeFilter: "videos",
  });
  focusPrompt();
  toast("已把参考图放入视频生成流程。");
}

function prepareScenePreviewVideo(event) {
  const video = event.currentTarget;
  const start = Number(video.dataset.trimStart) || 0;
  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : start + 0.5;
  video.currentTime = clampNumber(start, 0, Math.max(0, duration - 0.1));
  if (state.scenePreviewPlaying) video.play().catch(() => {});
}

function onScenePreviewTimeUpdate(event) {
  if (!state.scenePreviewPlaying) return;
  const video = event.currentTarget;
  const end = Number(video.dataset.trimEnd);
  if (Number.isFinite(end) && video.currentTime >= end - 0.05) advanceScenePreview();
}

function previewSceneSequence() {
  if (!state.scene.length) return;
  setState({
    scenePreviewPlaying: true,
    scenePreviewIndex: activeScenePreviewIndex(),
  });
}

function stopScenePreview() {
  setState({ scenePreviewPlaying: false });
}

function advanceScenePreview() {
  if (!state.scene.length) {
    setState({ scenePreviewPlaying: false, scenePreviewIndex: 0 });
    return;
  }
  const nextIndex = activeScenePreviewIndex() + 1;
  if (nextIndex >= state.scene.length) {
    setState({ scenePreviewPlaying: false, scenePreviewIndex: 0 });
    return;
  }
  setState({ scenePreviewPlaying: true, scenePreviewIndex: nextIndex });
}

function setScenePreviewIndex(index) {
  if (!state.scene.length || !Number.isFinite(index)) return;
  setState({
    scenePreviewIndex: clampNumber(index, 0, state.scene.length - 1),
    scenePreviewPlaying: false,
  });
}

function setSceneTrim(index, edge, delta) {
  if (!Number.isFinite(index) || !Number.isFinite(delta)) return;
  const scene = normalizeScene(state.scene);
  const clip = scene[index];
  if (!clip) return;
  const duration = sceneClipDuration(clip);
  let trimStart = sceneTrimStart(clip);
  let trimEnd = sceneTrimEnd(clip);

  if (edge === "start") {
    trimStart = clampNumber(roundTrimSecond(trimStart + delta), 0, Math.max(0, trimEnd - 0.5));
  }
  if (edge === "end") {
    trimEnd = clampNumber(roundTrimSecond(trimEnd + delta), Math.min(duration, trimStart + 0.5), duration);
  }

  scene[index] = {
    ...clip,
    trimStart,
    trimEnd,
  };
  setState({
    scene,
    scenePreviewIndex: clampNumber(index, 0, scene.length - 1),
    scenePreviewPlaying: false,
    sceneExportState: "裁剪已更新，重新下载可获取最新场景包",
  });
}

function moveScene(index, direction) {
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || index >= state.scene.length || nextIndex >= state.scene.length) return;
  const scene = normalizeScene(state.scene);
  const [clip] = scene.splice(index, 1);
  scene.splice(nextIndex, 0, clip);
  let scenePreviewIndex = activeScenePreviewIndex();
  if (scenePreviewIndex === index) scenePreviewIndex = nextIndex;
  else if (scenePreviewIndex === nextIndex) scenePreviewIndex = index;
  setState({ scene, scenePreviewIndex, scenePreviewPlaying: false, sceneExportState: "场景顺序已更新，重新下载可获取最新场景包" });
  toast("场景顺序已更新。");
}

function duplicateScene(index) {
  const clip = normalizeSceneClip(state.scene[index]);
  if (!clip) return;
  const scene = normalizeScene(state.scene);
  scene.splice(index + 1, 0, {
    ...clip,
    sceneId: createStableId("scene"),
    title: `${clip.title} 副本`,
  });
  setState({ scene, scenePreviewIndex: index + 1, scenePreviewPlaying: false, sceneExportState: "已复制片段，重新下载可获取最新场景包" });
  toast("已复制片段。");
}

function removeScene(index) {
  const scene = normalizeScene(state.scene);
  if (index < 0 || index >= scene.length) return;
  scene.splice(index, 1);
  const previewIndex = activeScenePreviewIndex();
  const nextPreviewIndex = scene.length
    ? clampNumber(index <= previewIndex ? previewIndex - 1 : previewIndex, 0, scene.length - 1)
    : 0;
  setState({ scene, scenePreviewIndex: nextPreviewIndex, scenePreviewPlaying: false, sceneExportState: scene.length ? "已移除片段，重新下载可获取最新场景包" : "" });
  toast("已从场景中移除。");
}

function selectTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  setState({ selectedTaskId: id });
}

function openHistoryPanel(id = state.selectedTaskId) {
  const task = state.tasks.find((item) => item.id === id) || selectedTask();
  if (!task) {
    setState({ historyPanelOpen: true, assetMenuOpenId: "", filterPanelOpen: false });
    return;
  }
  setState({
    selectedTaskId: task.id,
    activeFilter: "videos",
    historyPanelOpen: true,
    videoEditPanelOpen: false,
    assetMenuOpenId: "",
    filterPanelOpen: false,
    addMenuOpen: false,
    generationPanelOpen: false,
  });
}

function selectHistoryVersion(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  setState({
    selectedTaskId: id,
    activeFilter: "videos",
    assetMenuOpenId: "",
    filterPanelOpen: false,
  });
}

function selectSavedProjectVersion(id) {
  const task = state.tasks.find((item) => item.id === id && item.savedToProjectAt);
  if (!task) return;
  setState({
    selectedTaskId: task.id,
    activeFilter: "videos",
    projectHomeOpen: false,
    historyPanelOpen: true,
    assetMenuOpenId: "",
    filterPanelOpen: false,
  });
  toast("已打开保存到项目的版本。");
}

function addSavedVersionToScene(id) {
  const before = state.scene.length;
  addToScene(id);
  const added = state.scene.length > before || state.scene.some((clip) => clip.taskId === id);
  if (!added) return;
  setState({
    selectedTaskId: id,
    sceneBuilderOpen: true,
    historyPanelOpen: false,
    scenePreviewIndex: clampNumber(state.scene.findIndex((clip) => clip.taskId === id), 0, Math.max(0, state.scene.length - 1)),
    scenePreviewPlaying: false,
  });
}

function createCollection(seedItemIds = []) {
  const now = new Date().toISOString();
  const collection = {
    id: createStableId("collection"),
    name: `集合 ${state.collections.length + 1}`,
    itemIds: [...new Set(seedItemIds.filter(Boolean))],
    createdAt: now,
    updatedAt: now,
  };
  setState({
    collections: [collection, ...state.collections].slice(0, 24),
    activeFilter: "all",
    activeCollectionId: "",
    filterPanelOpen: false,
    assetMenuOpenId: "",
  });
  toast("已创建 Collection，可继续把视频和素材加入集合。");
  return collection;
}

function openCollection(id) {
  const collection = currentCollection(id);
  if (!collection) return;
  setState({
    activeFilter: "all",
    activeCollectionId: collection.id,
    searchQuery: "",
    assetMenuOpenId: "",
    filterPanelOpen: false,
  });
  toast(`${collection.name} 里有 ${collection.itemIds?.length || 0} 个资产。`);
}

function addTaskToCollection(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  addItemToCollection(`video:${task.id}`, task.title);
}

function addUploadToCollection(index) {
  const asset = state.uploads[index];
  if (!asset) return;
  addItemToCollection(`upload:${asset.id}`, asset.name);
}

function addItemToCollection(itemKey, label) {
  const now = new Date().toISOString();
  const collections = [...state.collections];
  let targetIndex = collections.findIndex((collection) => collection.id === state.activeCollectionId);
  if (targetIndex < 0) targetIndex = 0;
  if (!collections[targetIndex]) {
    collections.unshift({
      id: createStableId("collection"),
      name: "默认集合",
      itemIds: [],
      createdAt: now,
      updatedAt: now,
    });
    targetIndex = 0;
  }
  const collection = collections[targetIndex];
  const itemIds = new Set(collection.itemIds || []);
  const wasNew = !itemIds.has(itemKey);
  itemIds.add(itemKey);
  collections[targetIndex] = {
    ...collection,
    itemIds: [...itemIds],
    updatedAt: now,
  };
  setState({
    collections,
    activeFilter: "all",
    activeCollectionId: state.activeCollectionId && collections[targetIndex].id === state.activeCollectionId ? state.activeCollectionId : "",
    assetMenuOpenId: "",
    filterPanelOpen: false,
  });
  toast(wasNew ? `已把 ${label} 加入 ${collections[targetIndex].name}。` : `${label} 已在 ${collections[targetIndex].name} 中。`);
}

function videoEditSourceTask(id = state.videoEditTaskId) {
  return state.tasks.find((item) => item.id === id) || selectedTask();
}

function videoEditTurnCount(task) {
  if (!task) return 0;
  const rootId = taskRootId(task);
  if (!rootId) return task.mode === "edit" ? 1 : 0;
  return state.tasks.filter((item) => taskRootId(item) === rootId && item.mode === "edit").length;
}

function normalizeVideoEditTrim(task, startValue = state.editTrimStart, endValue = state.editTrimEnd) {
  const duration = sceneClipDuration(task);
  const maxSegment = Math.min(duration, MAX_VIDEO_EDIT_SEGMENT_SECONDS);
  let start = Number(startValue);
  let end = Number(endValue);
  if (!Number.isFinite(start)) start = 0;
  if (!Number.isFinite(end)) end = maxSegment;
  start = clampNumber(roundTrimSecond(start), 0, Math.max(0, duration - 0.5));
  end = clampNumber(roundTrimSecond(end), Math.min(duration, start + 0.5), duration);
  if (end - start > MAX_VIDEO_EDIT_SEGMENT_SECONDS) {
    end = clampNumber(roundTrimSecond(start + MAX_VIDEO_EDIT_SEGMENT_SECONDS), start + 0.5, duration);
  }
  if (end - start > MAX_VIDEO_EDIT_SEGMENT_SECONDS) {
    start = clampNumber(roundTrimSecond(end - MAX_VIDEO_EDIT_SEGMENT_SECONDS), 0, Math.max(0, end - 0.5));
  }
  return {
    start,
    end,
    duration,
    length: Math.max(0.5, Math.round((end - start) * 10) / 10),
  };
}

function openVideoEdit(id = state.selectedTaskId) {
  const task = state.tasks.find((item) => item.id === id) || selectedTask();
  if (!task?.videoUrl) {
    toast("先选择一个已生成的视频，再进入视频精修。");
    return;
  }
  const trim = normalizeVideoEditTrim(task, 0, Math.min(sceneClipDuration(task), MAX_VIDEO_EDIT_SEGMENT_SECONDS));
  setState({
    selectedTaskId: task.id,
    activeFilter: "videos",
    model: VERIFIED_VIDEO_MODEL,
    activeMode: "edit",
    videoEditPanelOpen: true,
    videoEditTaskId: task.id,
    editPrompt: "",
    editTrimStart: trim.start,
    editTrimEnd: trim.end,
    addMenuOpen: false,
    generationPanelOpen: false,
    cameraMotionPanelOpen: false,
    filterPanelOpen: false,
    assetMenuOpenId: "",
    historyPanelOpen: false,
    sceneBuilderOpen: false,
  });
}

function adjustVideoEditTrim(edge, delta) {
  const task = videoEditSourceTask();
  if (!task) return;
  const trim = normalizeVideoEditTrim(task);
  const duration = trim.duration;
  let start = trim.start;
  let end = trim.end;
  if (edge === "start") {
    start = clampNumber(roundTrimSecond(start + delta), 0, Math.max(0, end - 0.5));
    if (end - start > MAX_VIDEO_EDIT_SEGMENT_SECONDS) end = roundTrimSecond(start + MAX_VIDEO_EDIT_SEGMENT_SECONDS);
  }
  if (edge === "end") {
    end = clampNumber(roundTrimSecond(end + delta), Math.min(duration, start + 0.5), Math.min(duration, start + MAX_VIDEO_EDIT_SEGMENT_SECONDS));
  }
  const normalized = normalizeVideoEditTrim(task, start, end);
  setState({ editTrimStart: normalized.start, editTrimEnd: normalized.end });
}

async function submitVideoEdit() {
  if (currentAbort) {
    toast("已有视频正在生成，完成或停止后再提交精修。");
    return;
  }
  const task = videoEditSourceTask();
  if (!task?.videoUrl) {
    toast("先选择一个已生成的视频。");
    return;
  }
  const editPrompt = String(document.querySelector("[name='video-edit-prompt']")?.value || state.editPrompt || "").trim();
  if (!editPrompt) {
    setState({ editPrompt, composerError: "写一句你想怎么修改这个视频。" });
    toast("先写一句自然语言修改要求。");
    return;
  }
  const turnCount = videoEditTurnCount(task);
  if (turnCount >= videoEditTurnLimit) {
    toast("这个 Stack 已经达到 3 轮视频精修上限。");
    return;
  }
  const trim = normalizeVideoEditTrim(task);
  const editRequest = {
    sourceTaskId: task.id,
    sourceTitle: task.title,
    sourcePrompt: task.prompt,
    sourceVideoUrl: task.videoUrl,
    trimStart: trim.start,
    trimEnd: trim.end,
    turnIndex: turnCount + 1,
    editPrompt,
  };
  Object.assign(state, {
    activeMode: "edit",
    model: VERIFIED_VIDEO_MODEL,
    aspectRatio: task.aspectRatio || state.aspectRatio,
    duration: task.duration || state.duration,
    cameraName: task.cameraName || state.cameraName,
    camera: task.camera || state.camera,
    style: task.style || state.style,
    voiceReference: task.voiceReference || "none",
    uploads: Array.isArray(task.uploads) ? task.uploads : [],
    selectedTaskId: task.id,
    videoEditPanelOpen: false,
    editPrompt,
    editTrimStart: trim.start,
    editTrimEnd: trim.end,
  });
  persist();
  render();
  await startGeneration(editPrompt, 1, {
    rootId: taskRootId(task),
    parentTaskId: task.id,
    editRequest,
  });
}

function openProject(name) {
  setState({
    activeProject: name,
    projectHomeOpen: false,
    activeFilter: "videos",
    searchQuery: "",
    activeCollectionId: "",
    filterPanelOpen: false,
    assetMenuOpenId: "",
    historyPanelOpen: false,
    videoEditPanelOpen: false,
  });
}

function addToScene(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) {
    toast("视频完成后才能加入场景。");
    return;
  }
  if (state.scene.some((clip) => clip.taskId === id)) {
    toast("这个片段已经在场景里。");
    return;
  }
  const clip = {
    sceneId: createStableId("scene"),
    taskId: task.id,
    title: task.title,
    duration: task.duration,
    trimStart: 0,
    trimEnd: sceneClipDuration(task),
    aspectRatio: task.aspectRatio,
    videoUrl: task.videoUrl,
  };
  setState({
    scene: normalizeScene([...state.scene, clip]),
    scenePreviewIndex: state.scene.length,
    scenePreviewPlaying: false,
    sceneExportState: "已加入新片段，预览确认后可下载场景包",
  });
  addActivity("已加入场景时间线。", "complete");
  toast("已加入场景。");
}

function extendTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  setState({
    activeMode: "extend",
    prompt: `${task.prompt}\n\n继续这个镜头，保持主体、光线、构图和运动连贯。`,
    selectedTaskId: id,
    addMenuOpen: false,
    assetMenuOpenId: "",
  });
  focusPrompt();
  toast("已切换到视频延展。");
}

async function copyPrompt(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.prompt) return;
  try {
    await navigator.clipboard.writeText(task.prompt);
    toast("提示词已复制。");
  } catch {
    toast("复制失败，请手动选择提示词。");
  }
}

function renameTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  const nextTitle = window.prompt("重命名视频", task.title);
  if (nextTitle == null) {
    setState({ assetMenuOpenId: "" });
    return;
  }
  const title = nextTitle.trim();
  if (!title) {
    toast("名称不能为空。");
    return;
  }
  const tasks = state.tasks.map((item) =>
    item.id === id ? { ...item, title, updatedAt: new Date().toISOString() } : item,
  );
  const scene = state.scene.map((clip) => (clip.taskId === id ? { ...clip, title } : clip));
  setState({ tasks, scene, assetMenuOpenId: "" });
  toast("视频已重命名。");
}

function duplicateTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  const now = new Date().toISOString();
  const stack = taskStack(task);
  const clone = {
    ...task,
    id: createStableId("task"),
    title: `${task.title} 副本`,
    rootId: taskRootId(task),
    parentTaskId: task.id,
    versionLabel: `V${stack.length + 1}`,
    status: task.status === "running" ? "error" : task.status,
    progress: task.status === "running" ? 100 : task.progress,
    message: task.status === "running" ? "已复制为草稿，请重新生成。" : "已复制为 Stack 新版本，可继续延展或加入场景。",
    createdAt: now,
    updatedAt: now,
  };
  const index = state.tasks.findIndex((item) => item.id === id);
  const tasks = [...state.tasks];
  tasks.splice(Math.max(0, index), 0, clone);
  setState({ tasks: tasks.slice(0, 60), selectedTaskId: clone.id, activeFilter: "videos", assetMenuOpenId: "" });
  addActivity("已复制一个视频版本到 Stack。", "complete");
  toast("已复制为 Stack 新版本。");
}

function saveHistoryVersionToProject(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) {
    toast("这个版本还没有可保存的视频。");
    return;
  }
  const now = new Date().toISOString();
  const savedTask = {
    ...task,
    id: createStableId("task"),
    title: `${task.title} · 已保存`,
    rootId: createStableId("session"),
    parentTaskId: "",
    versionLabel: "Saved",
    message: "已从历史保存到当前项目，可加入场景或继续延展。",
    savedFromTaskId: task.id,
    savedToProjectAt: now,
    createdAt: now,
    updatedAt: now,
  };
  setState({
    tasks: [savedTask, ...state.tasks].slice(0, 60),
    selectedTaskId: savedTask.id,
    activeFilter: "videos",
    assetMenuOpenId: "",
  });
  addActivity("已把历史版本保存到项目。", "complete");
  toast("已保存到当前项目。");
}

async function saveFrameToAssets(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) {
    toast("视频完成后才能保存帧。");
    return;
  }
  try {
    const dataUrl = await captureVideoFrame(task);
    if (!isValidPngDataUrl(dataUrl)) throw new Error("Invalid PNG data URL");
    const frameAsset = {
      id: createStableId("asset"),
      name: `${shortText(task.title, 24)} frame.png`,
      type: "image/png",
      size: Math.round((dataUrl.length * 3) / 4),
      dataUrl,
      sourceTaskId: task.id,
      addedAt: new Date().toISOString(),
    };
    setState({
      uploads: [frameAsset, ...state.uploads].slice(0, 12),
      activeFilter: "images",
      addMenuOpen: false,
      assetMenuOpenId: "",
    });
    addActivity("已保存视频帧为参考素材。", "complete");
    toast("已保存当前帧，可作为参考图继续生成。");
  } catch (error) {
    console.warn(error);
    toast("当前视频不允许截帧，请下载后重新上传帧图。");
  }
}

function captureVideoFrame(task) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    let settled = false;
    let seekStarted = false;
    const timeout = window.setTimeout(() => finish(() => reject(new Error("Video frame timeout"))), 8000);

    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener("loadedmetadata", onMetadata);
      video.removeEventListener("loadeddata", onLoadedData);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
      video.remove();
    };
    const finish = (callback) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const draw = () => {
      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;
      if (!width || !height) {
        finish(() => reject(new Error("No video dimensions")));
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        finish(() => reject(new Error("No canvas context")));
        return;
      }
      context.drawImage(video, 0, 0, width, height);
      canvasToPngDataUrl(canvas)
        .then((dataUrl) => finish(() => resolve(dataUrl)))
        .catch((error) => finish(() => reject(error)));
    };
    const onMetadata = () => {
      seekStarted = true;
      try {
        video.currentTime = preferredFrameSecond(video.duration);
      } catch {
        onSeeked();
      }
    };
    const onLoadedData = () => {
      if (!seekStarted && video.readyState >= 1) onMetadata();
    };
    const onSeeked = () => {
      const drawAfterDecode = () => {
        try {
          draw();
        } catch (error) {
          finish(() => reject(error));
        }
      };
      if (typeof video.requestVideoFrameCallback === "function") {
        video.requestVideoFrameCallback(drawAfterDecode);
        return;
      }
      window.setTimeout(drawAfterDecode, 120);
    };
    const onError = () => finish(() => reject(new Error("Video frame unavailable")));

    video.addEventListener("loadedmetadata", onMetadata, { once: true });
    video.addEventListener("loadeddata", onLoadedData, { once: true });
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });

    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = task.videoUrl;
    video.load();
  });
}

function canvasToPngDataUrl(canvas) {
  return new Promise((resolve, reject) => {
    const complete = (dataUrl) => {
      if (isValidPngDataUrl(dataUrl)) resolve(dataUrl);
      else reject(new Error("Invalid PNG data URL"));
    };

    if (typeof canvas.toBlob !== "function") {
      try {
        complete(canvas.toDataURL("image/png"));
      } catch (error) {
        reject(error);
      }
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Invalid PNG data URL"));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => complete(String(reader.result || ""));
        reader.onerror = () => reject(reader.error || new Error("Invalid PNG data URL"));
        reader.readAsDataURL(blob);
      },
      "image/png",
    );
  });
}

function isValidPngDataUrl(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) return false;
  const base64 = dataUrl.slice("data:image/png;base64,".length);
  if (base64.length < 32 || base64.length % 4 !== 0) return false;
  try {
    const binary = atob(base64);
    if (binary.length < 45) return false;
    if (binary.charCodeAt(0) !== 0x89 || binary.slice(1, 4) !== "PNG") return false;

    let offset = 8;
    let chunkCount = 0;
    while (offset + 8 <= binary.length && chunkCount < 1000) {
      const length = readPngUint32(binary, offset);
      const type = binary.slice(offset + 4, offset + 8);
      const nextOffset = offset + 12 + length;
      if (nextOffset > binary.length) return false;
      chunkCount += 1;
      offset = nextOffset;
      if (type === "IEND") return offset === binary.length;
    }
    return false;
  } catch {
    return false;
  }
}

function readPngUint32(binary, offset) {
  return (
    ((binary.charCodeAt(offset) & 255) << 24) |
    ((binary.charCodeAt(offset + 1) & 255) << 16) |
    ((binary.charCodeAt(offset + 2) & 255) << 8) |
    (binary.charCodeAt(offset + 3) & 255)
  ) >>> 0;
}

function preferredFrameSecond(duration) {
  const numericDuration = Number(duration);
  if (!Number.isFinite(numericDuration) || numericDuration <= 0) return 1.8;
  return Math.max(1, Math.min(2.5, numericDuration * 0.45));
}

function deleteTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  const tasks = state.tasks.filter((item) => item.id !== id);
  const scene = state.scene.filter((clip) => clip.taskId !== id);
  const selectedTaskId = state.selectedTaskId === id ? tasks[0]?.id || "" : state.selectedTaskId;
  const activeSessionRootId = tasks.some((item) => taskRootId(item) === state.activeSessionRootId) ? state.activeSessionRootId : latestGenerationSessionRootId(tasks);
  setState({ tasks, scene, selectedTaskId, activeSessionRootId, assetMenuOpenId: "" });
  addActivity("已删除一个视频结果。", "error");
  toast("视频结果已删除。");
}

function downloadTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) return;
  const anchor = document.createElement("a");
  anchor.href = task.videoUrl;
  anchor.download = `${task.title || "flow2api-video"}.mp4`;
  anchor.rel = "noopener";
  anchor.click();
}

function openAssetOperation(id, mode) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  const youtubePublishDraft =
    mode === "youtube"
      ? {
          title: state.youtubePublishDraft.title || task.title,
          description: state.youtubePublishDraft.description || `由 Flow2API Studio 生成：${task.prompt}`,
          visibility: state.youtubePublishDraft.visibility || "unlisted",
        }
      : state.youtubePublishDraft;
  setState({
    assetOperationTaskId: task.id,
    assetOperationMode: mode,
    youtubePublishDraft,
    assetMenuOpenId: "",
    addMenuOpen: false,
    generationPanelOpen: false,
    cameraMotionPanelOpen: false,
  });
}

function closeAssetOperation() {
  setState({ assetOperationTaskId: "", assetOperationMode: "" });
}

function cancelGifExport() {
  currentGifExportRunId = "";
  if (state.gifExportBlobUrl) URL.revokeObjectURL(state.gifExportBlobUrl);
  setState({ gifExportTaskId: "", gifExportProgress: 0, gifExportMessage: "", gifExportBlobUrl: "" });
}

function downloadTaskFormat(id, format = "mp4") {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;
  if (format === "metadata-json") {
    downloadTaskMetadata(task);
    closeAssetOperation();
    toast("项目清单已导出。");
    return;
  }
  if (!task.videoUrl) return;
  if (format === "gif-270p") {
    exportTaskGif270p(task.id).catch((error) => {
      if (error?.message === "GIF export cancelled") return;
      console.warn(error);
      setState({
        gifExportTaskId: task.id,
        gifExportProgress: 0,
        gifExportMessage: "270p GIF 导出失败。浏览器可能无法读取这个视频源，请先下载 MP4。",
        gifExportBlobUrl: "",
      });
      toast("270p GIF 导出失败，请先下载 MP4。");
    });
    return;
  }
  if (format === "gif-270p") {
    toast("当前后端未接入 270p GIF 转码，已保留 Flow 下载入口。");
    return;
  }
  downloadTask(task.id);
  closeAssetOperation();
  toast("视频文件 MP4 已开始下载。");
}

async function exportTaskGif270p(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) return;
  const runId = createStableId("gif-export");
  currentGifExportRunId = runId;
  if (state.gifExportBlobUrl) URL.revokeObjectURL(state.gifExportBlobUrl);
  setState({
    gifExportTaskId: task.id,
    gifExportProgress: 4,
    gifExportMessage: "正在准备 270p GIF...",
    gifExportBlobUrl: "",
    assetOperationTaskId: "",
    assetOperationMode: "",
    assetMenuOpenId: "",
  });
  const report = (progress, message) => {
    if (currentGifExportRunId !== runId) throw new Error("GIF export cancelled");
    setState({ gifExportTaskId: task.id, gifExportProgress: progress, gifExportMessage: message });
  };
  const capture = await captureGifFrames(task, {
    onProgress: report,
  });
  report(84, "正在写入 GIF89a 文件...");
  const blob = encodeGif(capture);
  if (currentGifExportRunId !== runId) throw new Error("GIF export cancelled");
  const previewUrl = URL.createObjectURL(blob);
  downloadBlob(blob, `${sanitizeDownloadName(task.title || "flow2api-video")}-270p.gif`);
  setState({
    gifExportTaskId: task.id,
    gifExportProgress: 100,
    gifExportMessage: `270p GIF 已生成并开始下载，文件约 ${formatBytes(blob.size)}。`,
    gifExportBlobUrl: previewUrl,
  });
  addActivity("270p GIF 已导出。", "complete");
  toast("270p GIF 已开始下载。");
}

async function captureGifFrames(task, options = {}) {
  const dimensions = gifExportDimensions(task);
  const fps = 8;
  const delayCs = Math.max(6, Math.round(100 / fps));
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = task.videoUrl;
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("GIF canvas unavailable");

  try {
    options.onProgress?.(10, "正在载入视频元数据...");
    video.load();
    await waitForVideoMetadata(video);
    const sourceDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : sceneClipDuration(task);
    const sampleWindow = Math.min(sourceDuration, 2.4);
    const frameCount = Math.max(6, Math.min(18, Math.ceil(sampleWindow * fps)));
    const startSecond = Math.min(0.35, Math.max(0, sourceDuration - sampleWindow));
    const maxSecond = Math.max(0, Math.min(sourceDuration - 0.08, startSecond + sampleWindow));
    const frames = [];
    for (let index = 0; index < frameCount; index += 1) {
      const ratio = frameCount <= 1 ? 0 : index / (frameCount - 1);
      const second = clampNumber(startSecond + (maxSecond - startSecond) * ratio, 0, Math.max(0, sourceDuration - 0.08));
      options.onProgress?.(14 + Math.round((index / frameCount) * 58), `正在抽取第 ${index + 1}/${frameCount} 帧...`);
      await seekVideoSecond(video, second);
      drawVideoCover(context, video, dimensions.width, dimensions.height);
      const imageData = context.getImageData(0, 0, dimensions.width, dimensions.height);
      frames.push({ indices: imageDataToGifIndices(imageData.data) });
    }
    options.onProgress?.(76, "正在量化颜色...");
    return {
      width: dimensions.width,
      height: dimensions.height,
      delayCs,
      frames,
    };
  } finally {
    video.removeAttribute("src");
    video.load();
    video.remove();
  }
}

function gifExportDimensions(task) {
  const aspectRatio = task?.aspectRatio || state.aspectRatio;
  if (aspectRatio === "9:16") return { width: 152, height: 270 };
  if (aspectRatio === "1:1") return { width: 270, height: 270 };
  if (aspectRatio === "4:3") return { width: 360, height: 270 };
  return { width: 480, height: 270 };
}

function waitForVideoMetadata(video) {
  return new Promise((resolve, reject) => {
    if (video.readyState >= 1) {
      resolve();
      return;
    }
    const timeout = window.setTimeout(() => finish(() => reject(new Error("Video metadata timeout"))), 10000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("loadeddata", onLoaded);
      video.removeEventListener("error", onError);
    };
    const finish = (callback) => {
      cleanup();
      callback();
    };
    const onLoaded = () => finish(resolve);
    const onError = () => finish(() => reject(new Error("Video metadata unavailable")));
    video.addEventListener("loadedmetadata", onLoaded, { once: true });
    video.addEventListener("loadeddata", onLoaded, { once: true });
    video.addEventListener("error", onError, { once: true });
  });
}

function seekVideoSecond(video, second) {
  return new Promise((resolve, reject) => {
    const clampedSecond = clampNumber(second, 0, Math.max(0, Number(video.duration) || second));
    const timeout = window.setTimeout(() => finish(() => reject(new Error("Video seek timeout"))), 6000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    const finish = (callback) => {
      cleanup();
      callback();
    };
    const waitForDecodedFrame = () => {
      if (typeof video.requestVideoFrameCallback === "function") {
        video.requestVideoFrameCallback(() => finish(resolve));
        return;
      }
      window.setTimeout(() => finish(resolve), 80);
    };
    const onSeeked = () => waitForDecodedFrame();
    const onError = () => finish(() => reject(new Error("Video seek unavailable")));
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    try {
      if (Math.abs(video.currentTime - clampedSecond) < 0.03 && video.readyState >= 2) {
        waitForDecodedFrame();
        return;
      }
      video.currentTime = clampedSecond;
    } catch (error) {
      finish(() => reject(error));
    }
  });
}

function drawVideoCover(context, video, width, height) {
  const sourceWidth = video.videoWidth || width;
  const sourceHeight = video.videoHeight || height;
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;
  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else if (sourceRatio < targetRatio) {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }
  context.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
}

function imageDataToGifIndices(rgba) {
  const indices = new Uint8Array(rgba.length / 4);
  for (let source = 0, target = 0; source < rgba.length; source += 4, target += 1) {
    indices[target] = rgbaToGifIndex(rgba[source], rgba[source + 1], rgba[source + 2], rgba[source + 3]);
  }
  return indices;
}

function rgbaToGifIndex(red, green, blue, alpha = 255) {
  if (alpha < 128) return 0;
  return ((red >> 5) << 5) | ((green >> 5) << 2) | (blue >> 6);
}

function encodeGif(capture) {
  const frames = Array.isArray(capture) ? capture : capture.frames || [];
  const width = capture.width;
  const height = capture.height;
  const delayCs = capture.delayCs || 12;
  if (!width || !height || !frames.length) throw new Error("No GIF frames");
  const bytes = [];
  writeAscii(bytes, "GIF89a");
  writeShort(bytes, width);
  writeShort(bytes, height);
  bytes.push(0xf7, 0x00, 0x00);
  bytes.push(...gifGlobalPalette());
  bytes.push(0x21, 0xff, 0x0b);
  writeAscii(bytes, "NETSCAPE2.0");
  bytes.push(0x03, 0x01);
  writeShort(bytes, 0);
  bytes.push(0x00);
  for (const frame of frames) {
    const indices = frame.indices || frame;
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    writeShort(bytes, delayCs);
    bytes.push(0x00, 0x00);
    bytes.push(0x2c);
    writeShort(bytes, 0);
    writeShort(bytes, 0);
    writeShort(bytes, width);
    writeShort(bytes, height);
    bytes.push(0x00);
    bytes.push(0x08);
    writeGifSubBlocks(bytes, lzwEncode(indices, 8));
  }
  bytes.push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

function gifGlobalPalette() {
  const palette = new Uint8Array(768);
  for (let red = 0; red < 8; red += 1) {
    for (let green = 0; green < 8; green += 1) {
      for (let blue = 0; blue < 4; blue += 1) {
        const index = (red << 5) | (green << 2) | blue;
        palette[index * 3] = Math.round((red / 7) * 255);
        palette[index * 3 + 1] = Math.round((green / 7) * 255);
        palette[index * 3 + 2] = Math.round((blue / 3) * 255);
      }
    }
  }
  return palette;
}

function lzwEncode(indices, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let dictionary = new Map();
  let nextCode = endCode + 1;
  let codeSize = minCodeSize + 1;
  let bitBuffer = 0;
  let bitLength = 0;
  const bytes = [];
  const resetDictionary = () => {
    dictionary = new Map();
    for (let index = 0; index < clearCode; index += 1) {
      dictionary.set(String.fromCharCode(index), index);
    }
    nextCode = endCode + 1;
    codeSize = minCodeSize + 1;
  };
  const writeCode = (code) => {
    bitBuffer |= code << bitLength;
    bitLength += codeSize;
    while (bitLength >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitLength -= 8;
    }
  };

  resetDictionary();
  writeCode(clearCode);
  let phrase = String.fromCharCode(indices[0] || 0);
  for (let index = 1; index < indices.length; index += 1) {
    const character = String.fromCharCode(indices[index]);
    const combined = phrase + character;
    if (dictionary.has(combined)) {
      phrase = combined;
      continue;
    }
    writeCode(dictionary.get(phrase));
    if (nextCode < 4096) {
      dictionary.set(combined, nextCode);
      nextCode += 1;
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize += 1;
    } else {
      writeCode(clearCode);
      resetDictionary();
    }
    phrase = character;
  }
  writeCode(dictionary.get(phrase));
  writeCode(endCode);
  if (bitLength > 0) bytes.push(bitBuffer & 0xff);
  return new Uint8Array(bytes);
}

function writeGifSubBlocks(bytes, data) {
  for (let offset = 0; offset < data.length; offset += 255) {
    const chunk = data.slice(offset, offset + 255);
    bytes.push(chunk.length, ...chunk);
  }
  bytes.push(0x00);
}

function writeAscii(bytes, value) {
  for (let index = 0; index < value.length; index += 1) {
    bytes.push(value.charCodeAt(index) & 0xff);
  }
}

function writeShort(bytes, value) {
  bytes.push(value & 0xff, (value >> 8) & 0xff);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeDownloadName(value) {
  return String(value || "flow2api-video")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80) || "flow2api-video";
}

function downloadTaskMetadata(task) {
  const body = JSON.stringify(
    {
      title: task.title,
      prompt: task.prompt,
      model: task.model,
      aspectRatio: task.aspectRatio,
      duration: task.duration,
      videoUrl: task.videoUrl,
      createdAt: task.createdAt,
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
  const blob = new Blob([body], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${task.title || "flow2api-video"}-manifest.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function copyShareLink(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) return;
  const text = state.shareIncludeInputs
    ? `${task.videoUrl}\n\n提示词：${task.prompt}\n模型：${modelLabel(task.model)}\n画幅：${task.aspectRatio}\n时长：${task.duration}`
    : task.videoUrl;
  try {
    await navigator.clipboard.writeText(text);
    closeAssetOperation();
    toast(state.shareIncludeInputs ? "分享链接和输入信息已复制。" : "分享链接已复制。");
  } catch {
    toast("复制失败，请手动选择分享链接。");
  }
}

function updateYoutubePublishDraft() {
  state.youtubePublishDraft = {
    title: document.querySelector("[name='youtube-title']")?.value || state.youtubePublishDraft.title,
    description: document.querySelector("[name='youtube-description']")?.value || state.youtubePublishDraft.description,
    visibility: document.querySelector("[name='youtube-visibility']")?.value || state.youtubePublishDraft.visibility,
  };
  persist();
}

function youtubeVisibilityLabel(value) {
  if (value === "public") return "公开";
  if (value === "private") return "私密";
  return "不公开列出";
}

function submitYoutubePublish(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) return;
  updateYoutubePublishDraft();
  addActivity(`已准备 YouTube 发布信息：${state.youtubePublishDraft.title || task.title}`, "complete");
  toast("YouTube 发布信息已保存；还需要连接 YouTube 频道后才能真正上传。");
}

async function shareTask(id) {
  openAssetOperation(id, "share");
  return;
  const task = state.tasks.find((item) => item.id === id);
  if (!task?.videoUrl) return;
  try {
    await navigator.clipboard.writeText(task.videoUrl);
    toast("视频链接已复制。");
  } catch {
    toast("复制失败，请手动打开视频链接。");
  }
}

function stopGeneration() {
  currentAbort?.abort();
  currentAbort = null;
  state.tasks
    .filter((task) => task.status === "running")
    .forEach((task) => {
      task.status = "error";
      task.progress = 100;
      task.message = "任务已停止";
    });
  addActivity("已停止正在运行的任务。", "error");
  persist();
  render();
}

function newProject() {
  const name = `${formatDate(new Date())} 新项目`;
  setState({
    activeProject: name,
    prompt: "",
    uploads: [],
    collections: [],
    activeCollectionId: "",
    selectedTaskId: "",
    activeFilter: "videos",
    searchQuery: "",
    settingsOpen: false,
    flowTvOpen: false,
    generationPanelOpen: false,
    cameraMotionPanelOpen: false,
    generationSessionOpen: false,
    generationHandoffOpen: false,
    activeSessionRootId: "",
    dismissedHandoffRootId: "",
    addMenuOpen: false,
    sceneBuilderOpen: false,
    scenePreviewPlaying: false,
    scenePreviewIndex: 0,
    filterPanelOpen: false,
    assetMenuOpenId: "",
    historyPanelOpen: false,
    projectHomeOpen: false,
    composerError: "",
  });
  toast("已创建新项目。");
}

function clearHistory() {
  setState({ tasks: [], scene: [], collections: [], activeCollectionId: "", selectedTaskId: "", activity: [], flowTvOpen: false, sceneBuilderOpen: false, scenePreviewPlaying: false, scenePreviewIndex: 0, sceneExportState: "", historyPanelOpen: false, generationPanelOpen: false, cameraMotionPanelOpen: false, generationSessionOpen: false, generationHandoffOpen: false, activeSessionRootId: "", dismissedHandoffRootId: "", filterPanelOpen: false, assetMenuOpenId: "" });
  toast("已清空本地记录。");
}

function exportJson() {
  const body = JSON.stringify(
    {
      project: state.activeProject,
      exportedAt: new Date().toISOString(),
      tasks: state.tasks,
      scene: state.scene,
      uploads: state.uploads,
      collections: state.collections,
    },
    null,
    2,
  );
  const blob = new Blob([body], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "flow2api-studio-records.json";
  anchor.click();
  URL.revokeObjectURL(url);
}

function sceneExportManifest() {
  return normalizeScene(state.scene).map((clip, index) => {
    const task = state.tasks.find((item) => item.id === clip.taskId);
    const trimStart = sceneTrimStart(clip);
    const trimEnd = sceneTrimEnd(clip);
    const clipSeconds = sceneClipLength(clip);
    return {
      order: index + 1,
      sceneId: clip.sceneId,
      taskId: clip.taskId,
      title: clip.title,
      aspectRatio: clip.aspectRatio,
      sourceDuration: clip.duration,
      trimStart,
      trimEnd,
      trimLabel: `${formatClipSeconds(trimStart)}-${formatClipSeconds(trimEnd)}`,
      clipSeconds,
      videoUrl: clip.videoUrl,
      prompt: task?.prompt || "",
      model: task ? resolveVideoModel(task) : "",
    };
  });
}

function scenePackagePayload() {
  const manifest = sceneExportManifest();
  return {
    project: state.activeProject,
    exportedAt: new Date().toISOString(),
    totalDuration: formatSceneTotal(state.scene),
    totalSeconds: sceneTotalDuration(state.scene),
    manifest,
    scene: manifest,
  };
}

function downloadScene() {
  const manifest = sceneExportManifest();
  if (!manifest.length) {
    toast("先把已生成视频加入 Scenebuilder，再下载场景包。");
    return;
  }
  const body = JSON.stringify(
    scenePackagePayload(),
    null,
    2,
  );
  const blob = new Blob([body], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "flow2api-scene-package.json";
  anchor.click();
  URL.revokeObjectURL(url);
  const sceneExportState = `已导出 scene manifest：${manifest.length} 段 · ${formatSceneTotal(state.scene)}`;
  setState({ sceneExportState });
  addActivity("Scenebuilder 场景包已下载。", "complete");
}

function exportSceneJson() {
  downloadScene();
}

async function checkHealth() {
  try {
    const response = await fetch("/studio-api/health");
    const data = await response.json();
    toast(data.hasApiKey || data.hasAdminSession ? "API 已连接。" : "API 可访问，但当前会话未确认密钥。");
  } catch {
    toast("API 暂时不可达。");
  }
}

function focusPrompt() {
  requestAnimationFrame(() => document.querySelector("textarea[name='prompt']")?.focus());
}

function generationFocusTargetSelector(id = "") {
  const safeId = id ? (globalThis.CSS?.escape ? CSS.escape(id) : String(id).replace(/"/g, '\\"')) : "";
  return safeId
    ? [
        `.handoff-output-card[data-task-id="${safeId}"]`,
        `.hero-viewer[data-task-id="${safeId}"]`,
        `.result-card[data-task-id="${safeId}"]`,
        "[data-generation-handoff]",
        "[data-generation-anchor]",
      ].join(", ")
    : "[data-generation-current-output], [data-generation-handoff], [data-generation-anchor]";
}

function generationFocusBurst(element) {
  if (!element) return;
  element.classList.remove("is-focus-pulse");
  window.setTimeout(() => element.classList.add("is-focus-pulse"), 0);
  window.setTimeout(() => element.classList.remove("is-focus-pulse"), 1350);
  if (typeof element.focus === "function") element.focus({ preventScroll: true });
}

function focusGenerationResults(id = state.selectedTaskId) {
  const task = state.tasks.find((item) => item.id === id) || selectedTask();
  const needsStateUpdate =
    state.activeFilter !== "videos" ||
    !state.generationHandoffOpen ||
    (task && state.selectedTaskId !== task.id);

  if (needsStateUpdate) {
    pendingGenerationFocus = true;
    setState({
      activeFilter: "videos",
      selectedTaskId: task?.id || state.selectedTaskId,
      activeSessionRootId: task ? taskRootId(task) : state.activeSessionRootId,
      dismissedHandoffRootId: "",
      generationHandoffOpen: Boolean(task || state.tasks.length),
      generationSessionOpen: false,
      filterPanelOpen: false,
      assetMenuOpenId: "",
      historyPanelOpen: false,
    });
    return;
  }

  requestAnimationFrame(() => {
    const workspace = document.querySelector(".workspace");
    const target = document.querySelector(generationFocusTargetSelector(task?.id || state.selectedTaskId));
    if (target) {
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      generationFocusBurst(target);
      return;
    }
    const anchor = document.querySelector("[data-generation-anchor]");
    if (workspace && anchor && workspace.scrollHeight > workspace.clientHeight + 2) {
      workspace.scrollTo({
        top: Math.max(0, anchor.offsetTop - 14),
        behavior: "smooth",
      });
      return;
    }
    if (anchor) {
      const viewportOffset = window.innerWidth <= 720 ? 72 : 14;
      window.scrollTo({
        top: Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - viewportOffset),
        behavior: "smooth",
      });
      return;
    }
    anchor?.scrollIntoView({ block: "start", behavior: "smooth" });
  });
}

function focusPendingGenerationAnchor() {
  if (!pendingGenerationFocus) return;
  pendingGenerationFocus = false;
  focusGenerationResults();
}

function focusPendingTask() {
  if (!pendingFocusTaskId) return;
  const id = pendingFocusTaskId;
  pendingFocusTaskId = "";
  requestAnimationFrame(() => {
    const target = document.querySelector(generationFocusTargetSelector(id));
    target?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
    generationFocusBurst(target);
  });
}

function addActivity(message, kind = "") {
  state.activity = [
    { id: createStableId("activity"), message, kind, time: new Date().toISOString() },
    ...state.activity,
  ].slice(0, 20);
  persist();
}

function toast(message) {
  const host = document.querySelector(".toast-host");
  if (!host) return;
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  host.append(item);
  setTimeout(() => item.remove(), 3800);
}

function statusLabel(task) {
  if (!task) return "等待中";
  if (task.status === "complete") return "已完成";
  if (task.status === "error") return "需要处理";
  if ((task.progress || 0) < 10) return "排队中";
  return "生成中";
}

function modeLabel(id) {
  return modeOptions.find((mode) => mode.id === id)?.label || "文生视频";
}

function modeIcon(id) {
  if (id === "frames") return "compare";
  if (id === "ingredients") return "category";
  if (id === "extend") return "auto_awesome_motion";
  if (id === "edit") return "edit_note";
  return "movie";
}

function normalizeModelProfile(id) {
  if (id === "veo3_fast") return "fast";
  if (id === "veo3") return "quality";
  return modelOptions.find((model) => model.id === id)?.id || DEFAULT_STATE.model;
}

function consumerSafeModelProfile(id) {
  const profile = normalizeModelProfile(id);
  return profile === VERIFIED_VIDEO_MODEL ? profile : VERIFIED_VIDEO_MODEL;
}

function modelLabel(id) {
  return modelOptions.find((model) => model.id === normalizeModelProfile(id))?.label || modelOptions[0].label;
}

function resolveVideoModel(task) {
  const profile = normalizeModelProfile(task.model);
  const orientation = task.aspectRatio === "9:16" ? "portrait" : "landscape";
  const seconds = String(task.duration || "8s").match(/\d+/)?.[0] || "8";
  const timedSuffix = ["4", "6", "8"].includes(seconds) ? `_${seconds}s` : "";

  if (profile === "omni") return orientation === "portrait" ? "omni_portrait" : "omni";

  if (task.mode === "edit") return orientation === "portrait" ? "omni_portrait" : "omni";

  if (task.mode === "frames") {
    if (profile === "lite") return `veo_3_1_interpolation_lite_${orientation}${timedSuffix}`;
    const base = orientation === "portrait" ? "veo_3_1_i2v_s_fast_portrait" : "veo_3_1_i2v_s_fast";
    return seconds === "4" || seconds === "6" ? `${base}_${seconds}s_fl` : `${base}_fl`;
  }

  if (task.mode === "ingredients" || task.mode === "extend") {
    const base = orientation === "portrait" ? "veo_3_1_r2v_fast_portrait" : "veo_3_1_r2v_fast_landscape";
    return seconds === "8" ? `${base}_8s` : base;
  }

  if (profile === "lite") return `veo_3_1_t2v_lite_${orientation}${timedSuffix}`;
  if (profile === "quality") return `veo_3_1_t2v_${orientation}${timedSuffix}`;
  return `veo_3_1_t2v_fast_${orientation}${timedSuffix}`;
}

function titleFromPrompt(prompt) {
  const text = String(prompt || "").replace(/\s+/g, " ").trim();
  return shortText(text, 24) || "未命名镜头";
}

function translateStatus(message) {
  const text = String(message || "").replace(/\s+/g, " ").trim();
  if (!text) return "正在生成视频";
  const lower = text.toLowerCase();
  if (lower.includes("preparing")) return "正在准备视频任务";
  if (lower.includes("queued")) return "任务已排队";
  if (lower.includes("generating")) return "正在生成视频";
  if (lower.includes("video ready")) return "视频已生成";
  if (lower.includes("task completed")) return "任务已完成";
  return text.slice(0, 180);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
  }).format(value);
}

function formatTime(value) {
  if (!value) return "刚刚";
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function shortText(value, max = 42) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}
