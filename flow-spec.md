# Google Flow 拆解规格书（复刻施工图）

抓取来源：登录态 PRO 账号实时工作台 + `projectInitialData` / `getFlowAppConfig` API 响应。
抓取时间：2026-07-02。账号 tier：SERVICE_TIER_INTERMEDIATE，742 credits，sku G1_TIER1。

## 1. 工作台布局（desktop 1440×900）

```
┌─ 顶栏 navigation ─────────────────────────────────────────────┐
│ ‹返回  [项目名(可编辑)]  more⋮ │ 🔍search  Sort&Filter  +Add Media  Help  Settings  ⋮  [PRO头像] │
├─左栏─┬──────────────────────────────────────────────────────┤
│ All  │                                                        │
│ Med │                                                        │
│ Char │              中央画布 (空态:                          │
│ Scen │   8-bit flower 占位 + "Start creating                 │
│ Tool │   or drop media")                                      │
│ Trash│                                                        │
│ «收 │                                                        │
├─────┴──────────────────────────────────────────────────────┤
│ [底部 composer]                                              │
│  ┌─────────────────────────┐   [+]Create  [Agent]           │
│  │ What do you want to…    │   [🍌 Nano Banana 2 Lite·16:9·x2]  [→Create] │
│  └─────────────────────────┘                                │
│  Google Flow can make mistakes, so double check it          │
└────────────────────────────────────────────────────────────┘
```

左栏 5 tab：`dashboard` All Media / `accessibility_new` Characters / `movie` Scenes / `apps_spark_2` Tools / `delete` Trash，底部 `left_panel_close` Collapse。

## 2. Composer 模型选择面板（核心交互）

点模型 chip 弹 menu，分 4 组 tab：
- **类型**：`image` Image / `play_circle` Video
- **Video 子模式**：`crop_free` Frames / `chrome_extension` Ingredients
- **比例**：Image 有 16:9/4:3/1:1/3:4/9:16；Video 只有 16:9/9:16
- **数量**：1x / x2 / x3 / x4
- **Video 时长**：4s / 6s / 8s / 10s
- 底部 credits 显示（随选项实时算）

## 3. 设计 Token

- **字体**：`Google Sans Text`（正文，body 16px）/ `Google Sans`（标题）/ `Google Symbols`（图标）
- **配色**：纯黑底 `rgb(0,0,0)`，深色主题；body color `rgb(0,0,0)`
- **CSS 变量**：几乎无（仅 swiper/rc-slider 第三方库），token 走 styled-components（class `sc-xxxx`）。
- **字号体系**：11 / 12 / 14 / 16px（nav 16 / composer 14 / 按钮 11 / 模型 chip 11）。
- **圆角体系**：2 / 8 / 12 / 15 / 16 / 17 / 24 / 30px + 9999px（胶囊）。按钮 16px、模型 chip 15px。
- **灰阶（关键）**：`rgba(218,220,224, α)` 带轻微蓝调灰（非纯白透明）：α=0.05 底纹 / 0.1 / 0.15 / 0.25。实体卡 `rgba(22,23,24,0.5/0.9)`；深灰实体 `rgb(48,48,49)`；浅文字态 `rgb(232,234,237)`；高亮 `rgba(255,255,255,0.15)`；次文字 `rgba(218,220,224,0.75)`。
- **动效体系（源码扒自 `_app` bundle 5.3MB，纯 CSS + styled-components keyframes，无 framer-motion/gsap/react-spring）**：
  - **缓动**：主缓动 `cubic-bezier(0.16,1,0.3,1)`（Material emphasized decelerate）；状态切换 `100ms ease-in-out`；进出场 `0.4s/0.3s ease-in-out`。
  - **14 个 @keyframes**（运行时注入，源码已对上）：① `opacity 1→0.2→1` pulse（生成中 tile 脉动）；② `width 0→100%` 进度条填充；③ `rotate 360°` spinner（0.6s / 3.5s 两档）；④ `translateY(-8px)→0 + scale(.9→1) + opacity 0→1` 进出场（toast/面板）；⑤ `translateY(-10px)→0 + opacity` 下拉（菜单/tooltip）；⑥ `translateX(-100%→100%)` 横扫（loading shimmer）；⑦ `background-position 0%→100%→0%` gradient 流动（配 `background-size:400% 400%`，生成 shimmer）；⑧ `opacity 0→1` 纯淡入；⑨ `scale(.8→1)+opacity`（sonner toast 进出）；⑩ `swipe-out-*`（toast 滑出）；⑪ `marching-ants`（裁剪选框）。
  - **transition 矩阵**：nav `opacity/transform/visibility 0.4s`；左栏展开 `padding-top/width/opacity/visibility 0.4s`；按钮 `background-color/color/box-shadow/filter/backdrop-filter 100ms`；tile `scale 0.2s`、`box-shadow 0.2s`；hover `padding 0.2s`。
  - **编排（观察+推断）**：生成中 = pulse① + spinner③ + 进度条② + shimmer⑥⑦；面板展开 = ④⑤ + backdrop-filter 毛玻璃淡入；hover = scale + box-shadow 0.2s。⭐ 完整时序仍建议实机录一次生成过程确认（minified 组件里的状态触发条件不可读）。
- 占位资源：`labs.google/fx/pinhole/flower-placeholder.svg`（代号 **pinhole**）

## 4. API 架构（两套）

**A. tRPC（业务数据）** `https://labs.google/fx/api/trpc/*`（Next.js tRPC，input 用 `{json:...}` 包裹）
- `flow.projectInitialData?input={projectId}` → 项目数据 + 完整 modelConfig + userData
- `videoFx.getFlowAppConfig` → 全局 feature flags + banners
- `general.fetchUserPreferences` / `videoFx.getUserSettings` / `general.fetchUserLocale`
- `general.fetchUserAcknowledgement?acknowledgementVersion=...`（TOS/版本确认）
- `general.submitBatchLog`（埋点）

**B. AI 后端** `https://aisandbox-pa.googleapis.com/v1/*`（Google API key `AIzaSyBtrm0o5ab1c-Ec8ZuLcGt3oJAA5VWt3pY`）
- `:checkAppAvailability`、`/credits?key=...`（余额）
- `/flowCreationAgent/sessions?projectId=...`（创建 agent 会话）
- `/flow/likeness:checkEligibility`（Avatar 形象）
- `:fetchUserRecommendations`
- `/flowAppletAgent/applets` + `/savedSharedApplets`（自定义 Tools）
- `/flow:batchLogFrontendEvents`
- **视频生成端点（已抓）**：`POST https://aisandbox-pa.googleapis.com/v1/video:batchAsyncGenerateVideoText` —— **批量异步**（POST 返回 task，非 SSE；前端轮询状态）。
  - 认证：`Authorization: Bearer ya29.xxx`（**动态 OAuth2 access token**，由 labs.google session 换发，非静态 key；Flow2API-Token-Updater 扩展就负责刷新它）。
  - Chrome 自定义 header：`x-browser-validation`、`x-browser-year:2026`、`x-browser-copyright`、`x-client-data`（服务端校验真实 Chrome）。
  - 请求体（t2v 示例，已脱敏）：
    ```json
    {"mediaGenerationContext":{"batchId":"<uuid>","audioFailurePreference":"BLOCK_SILENCED_VIDEOS"},
     "clientContext":{"projectId":"<uuid>","tool":"PINHOLE","userPaygateTier":"PAYGATE_TIER_ONE","sessionId":";<ts>",
       "recaptchaContext":{"token":"<reCAPTCHA Enterprise token>","applicationType":"RECAPTCHA_APPLICATION_TYPE_WEB"}},
     "requests":[{"aspectRatio":"VIDEO_ASPECT_RATIO_LANDSCAPE",
        "textInput":{"structuredPrompt":{"parts":[{"text":"<prompt>"}]}},
        "videoModelKey":"abra_t2v_8s","seed":24447,"metadata":{}}],
     "useV2ModelConfig":true}
    ```
  - **reCAPTCHA Enterprise 防护**：每请求必带 `recaptchaContext.token`（site key `6LdsFiUsAAAAAIjVDZcuLhaHiDn5nnHVXVRQGeMV`）。失败 → `403 {"error":{"code":403,"message":"reCAPTCHA evaluation failed","status":"PERMISSION_DENIED","details":[{"reason":"PUBLIC_ERROR_UNUSUAL_ACTIVITY"}]}}`。CDP 自动化（autoConnect）被判 unusual activity → 这正是 `Flow2API-Captcha-Worker` 扩展存在的理由：为 flow2api 后端持续供 reCAPTCHA token。
  - `videoModelKey` 直接取 `modelConfig` 的 usage key（`abra_t2v_8s` / `veo_3_1_t2v_fast` 等）。
  - **结果与轮询（已抓，用户手动生成）**：POST 返回 `operation{name:<mediaId>}`。前端**不调单独 operations 端点**，而是定期 `GET flow.projectInitialData` 看 `media.mediaStatus.mediaGenerationStatus` 从 PENDING→SUCCESSFUL。完成后的 media 结构：
  - `mediaMetadata.requestData.promptInputs[0].textInput`：用户原始 prompt（如中文「一个鸭子在天上飞」）。
  - `mediaMetadata.requestData.videoGenerationRequestData.videoModelControlInput`：`videoModelName`(abra_t2v_10s) + `videoGenerationMode`(VIDEO_GENERATION_MODE_TEXT_TO_VIDEO) + `videoAspectRatio` + `videoResolution`(VIDEO_RESOLUTION_720P)。
  - `mediaStatus.mediaGenerationStatus`：`MEDIA_GENERATION_STATUS_SUCCESSFUL`。
  - `video.generatedVideo`：`{seed, prompt, model, aspectRatio, isLooped, baseImageMediaGenerationId}` —— **Flow 自动把中文 prompt 翻译成英文**（「一个鸭子在天上飞」→「A duck is flying in the sky.」）。⭐ flow2api 要决定是否保留这层翻译。
  - `operation.name` = mediaId（生成任务 id）。
  - `mediaBlobSize`：产物字节数。workflow + workflowStep 概念（workflowStepId="CAE"）。
  - Agent 模式：`agentToggleState: AGENT_TOGGLE_STATE_ENABLED`、`creditSpendApprovalPolicy: AUTO_APPROVE`（开启后本次生成花 63 credits，742→679）。

## 5. 模型配置（modelConfig 完整矩阵）

### 图像模型 imageModelFamilies
| 显示名 | id | key | 备注 |
|---|---|---|---|
| 🍌 Nano Banana Pro | `nano_banana_pro` | GEM_PIX_2 | 10 图/10 角色，40s |
| 🍌 Nano Banana 2 | `narwhal_display` | NARWHAL | INTERMEDIATE+ 默认，30s |
| 🍌 Nano Banana 2 Lite | `harbor_seal` | HARBOR_SEAL | ENTRY 默认，40s |
| 2K | `upsample_2k` | GEM_PIX_2_UPSAMPLE_2K | 放大 |
| 4k | `upsample_4k` | GEM_PIX_2_UPSAMPLE_4K | 放大 |

图像比例：`SQUARE / PORTRAIT / LANDSCAPE / PORTRAIT_3_4 / LANDSCAPE_4_3`
图像 requirements：`TEXT`(+可选 `BASE_IMAGE` / `REFERENCES` / `CHARACTERS`)

### 视频模型 videoModelFamilies（核心）
| 显示名 | id | 子模型 key 模式 |
|---|---|---|
| Omni Flash | `abra` | `abra_t2v_{4,6,8,10}s`、`abra_i2v_{4,6,8,10}s`、`abra_r2v_{4,6,8,10}s`、`abra_edit` |
| Veo 3.1 Lite | `veo_3_1_lite` | `veo_3_1_{t2v,i2v,r2v,interpolation,extension}_lite[_4s/_6s]` |
| Veo 3.1 Fast | `veo_3_1_fast` | `veo_3_1_{t2v,i2v,r2v,extend}_fast[_portrait][_ultra][_4s/_6s][_fl]` |
| Veo 3.1 Quality | `veo_3_1_quality` | `veo_3_1_{t2v,i2v,extend}[_portrait][_fl][_4s/_6s]` |
| Veo 3.1 Lite 低优 | `veo_3_1_lite_low_priority` | 同 lite + `_low_priority`，0 credit |
| Upsampler 1080P | `veo_3_1_upsampler_1080p` | 放大 1080p |
| Upsampler 4K | `veo_3_1_upsampler_4k` | 放大 4K |

每个 usage 含：`maxImageInputs`、`outputsAudio`(全 true)、`generationTimeSeconds`、`videoLengthSeconds`、`inputSpec{maxAudioReferences,maxCharacters,maxInputV2vVideoDuration}`、`supportedAspectRatios`、`requirements[][]`、`creditMapping{SERVICE_TIER_*}`。

视频 requirements 枚举：`TEXT / REFERENCES / START_IMAGE / END_IMAGE / AUDIO_REFERENCE / CHARACTERS / VIDEO_EDIT / EXTENSION / UPSAMPLE1080 / UPSAMPLE4K`

**默认**：所有 tier 视频 = `abra`；图像 ENTRY=`harbor_seal`，INTERMEDIATE+/ADVANCED=`narwhal_display`。
**音频模型**：`gemini_v4s_tts_flow`。

### 预设声线 externalReferenceMedia（30 个，卫星命名）
Achernar(女高柔) Achird(男中友) Algenib(男低粗) Algieba(男中低) Alnilam(男中低沉) Aoede(女中清风) Autonoe(女中亮) Callirrhoe(女中随和) Charon(男低博学) Despina(女中顺) Enceladus(男低气声) Erinome(女中清) Fenrir(男年轻激动) Gacrux(女中熟) Iapetus(男中低清) Kore(女中坚定) Laomedeia(女高上扬) Leda(女年轻高) Orus(男中低沉) Puck(男中上扬) Pulcherrima(无性别中高) Rasalgethi(男中博学) Sadachbia(男低活泼) Sadaltager(男中博学) Schedar(男中平稳) Sulafat(女中暖) Umbriel(男低顺) Vindemiatrix(女中柔) Zephyr(女高亮) Zubenelgenubi(男中低随)
样本：`https://gstatic.com/aitestkitchen/voices/samples/{name}.wav`

## 6. Feature Flags（getFlowAppConfig）
`isFreeTierEnabled` `isFlowImageEnabled` `isGemPixProEnabled` `isObjectRemovalEnabled` `isFlowUpsamplingEnabled` `isAudioPresetsEnabled` `isAdEnabled` `isReturnSilentVideosEnabled` `isAbraEnabled`(`onboardingVideoModelId=abra`) `isNewCreditsUiEnabled` `agentModeDefaultState=agent_on_chat_off` `isImageFxAndWhiskDeprecationEnabled`。

## 7. 6 个推广 banner（IO2026）
Omni Flash / Characters(@tag 角色) / Agent / Tools(自定义) / Avatar(形象实验) / Android App。

## 8. 待抓（需消耗 credits 或进一步操作）
- [ ] 真实视频生成 POST 请求体 + SSE 流格式（核心，决定 flow2api 生成接口形状）
- [ ] Add Media 菜单 / Agent 面板 / Tools / Characters / Scenes / Trash
- [ ] Flow TV (`labs.google/flow/tv`)
- [ ] 深层设计 token：间距栅格、圆角、阴影、按钮态、动效曲线（evaluate_script 采点）
- [ ] 移动端 390×844
