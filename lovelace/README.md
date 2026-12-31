# 家庭环境控制 · Lovelace 原生面板候选

这个可选面板在 Home Assistant 的 Lovelace 内运行，不使用 iframe；不是独立站点。控制、数据和日志仍来自原 App，现有「家庭环境」入口及 App 管理员路由不受影响。原有 App 安装、升级和备份流程不变。

## 安装和使用（先在隔离 HAOS 验证，不要覆盖已有配置）

1. 通过 HACS 安装并加载 `layout-card`、`card-mod`、`kiosk-mode`、`button-card`、`apexcharts-card` 的前端资源。button-card 显示真实调控状态（只读、无设备操作）；ApexCharts 绘制 App 的近七日节能策略运行时长，引用已绑定的真实温度计作为卡片锚点，不调用 HA 历史或新建实体。插件未能加载时，原生状态文字与无障碍柱图仍可用，不显示两份。
2. 将 `themes/minimal_warm.yaml` 合并到已配置的主题目录；若尚无主题目录，在现有 `frontend:` 中加入 `themes: !include_dir_merge_named themes`，不要覆盖其他条目。校验 HA 配置后重载主题。
3. 将 `www/room-environment-card.js` 放到 HA 配置目录的 `www/`。在 Lovelace 资源页中按 JavaScript 模块加载 `/local/room-environment-card.js`。如果 HA 使用 YAML 资源，按现有资源模式加入，不同时重复添加。
4. 将 `dashboards/ha_minimal_overview.yaml` 放到 HA 配置目录的 `dashboards/`。把面板的 `addon_slug` 替换成 App 详情页 URL 里的已安装 slug（不是显示名；自建仓库通常有前缀）。
5. 把以下面板合并进现有 `lovelace: dashboards:`，保留其余面板及资源配置：
   ```yaml
   lovelace:
     dashboards:
       room-environment:
         mode: yaml
         title: 家庭环境总览
         icon: mdi:home-thermometer-outline
         show_in_sidebar: true
         require_admin: true
         filename: dashboards/ha_minimal_overview.yaml
   ```
   非管理员不应添加此面板。资源文件本身不含凭证、私人实体 ID 或读取到的数据；它不能给普通用户赋权。
6. 确认当前能从「设置 → 应用 → 家庭环境控制 → 打开 Web 界面」打开原 App。启用新面板后，在原 App 详情关闭其「在侧边栏显示」，只保留一处入口；不需要停止、卸载或修改 App。回退时重新打开原 App 的侧栏开关，再把新面板的 `show_in_sidebar` 改为 `false`，不影响运行、绑定或历史。
7. 打开面板前确认原 App 正在运行。面板用 HA 当前用户向 Supervisor 取得拥有权限的、精确匹配 App 的 Ingress 会话，只向同源 Ingress 发出状态、历史和配置请求。生产设备入口不参与试包回归。

## 验收限制

默认的 `supervisor/ingress/info`、`supervisor/ingress/session` 必须在目标 HA Core + Supervisor 组合中可用。若出现 401、403、503 或插件资源无法加载，使用原 App 管理员入口，不要创建公开 Ingress URL、修改权限或复制共享令牌。当前提交仍需在隔离 HAOS 上用管理员与非管理员账户验证，再进行真实 HA Companion 及 Safari 触屏测试；不得将浏览器模拟当作已验证安装。

默认使用日期和房间时长从原 App 获取。温湿度平均受数据新鲜度限定。历史读数、目标温度与空调回报设温始终区分；节能策略运行时长与 HA 回读验证设温时长分别展示，部分记录为已知累计下限；均不是耗电量或设备物理确认。2.0.2 应用需使用同版本生成的 Lovelace 文件，以匹配版本检查和配置请求头。

## 可复现测试

- 当前 2.0.2 固定版本：`node --test tests/test_native_visuals.mjs tests/test_native_ingress.mjs`，`python tools/build_lovelace.py --check`。验证生成后的实际原生卡片使用新版配置请求头、范围限制、同源会话、GET续期和POST不重放。
- 主应用界面在隔离 Chromium 的桌面及手机中英文场景验证。`python tools/check_stable_browser.py browser-evidence`（需配置可用 Chromium），使用虚构设备，不连接实际 HA。
- 1.3.0 的 HACS 插件与屏幕尺寸历史验证保留在提交 `540323e140f0ac67ab50c59c82732706cc616ce3`；不能代替本版本的真实 HAOS、HACS 组合、Safari 或 Companion 验收。若可选面板异常，优先使用 App 原生管理员入口。
