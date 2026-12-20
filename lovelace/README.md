# 家庭环境控制 · Lovelace 原生面板候选

这个可选面板在 Home Assistant 的 Lovelace 内运行，不使用 iframe；不是独立站点。控制、数据和日志仍来自原 App，现有「家庭环境」入口及 App 管理员路由不受影响。原有 App 安装、升级和备份流程不变。

## 安装和使用（先在隔离 HAOS 验证，不要覆盖已有配置）

1. 通过 HACS 安装并加载 `layout-card`、`card-mod`、`kiosk-mode`、`button-card`、`apexcharts-card` 的前端资源。button-card 显示真实调控状态（只读、无设备操作）；ApexCharts 绘制 App 确认的近七日节电时长，引用已绑定的真实温度计作为卡片锚点，不调用 HA 历史或新建实体。插件未能加载时，原生状态文字与无障碍柱图仍可用，不显示两份。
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

默认使用日期和房间时长从原 App 获取。温湿度平均受数据新鲜度限定。历史读数、目标温度与空调回报设温始终区分；节电时长不是耗电量。

## 可复现测试基线

- 在隔离 Chromium 中加载了 GitHub 发布的 [button-card v7.1.1](https://github.com/custom-cards/button-card/releases/tag/v7.1.1) 和 [apexcharts-card v3.2.0](https://github.com/RomRider/apexcharts-card/releases/tag/v3.2.0) 原始资源，并核对发布页面 API 给出的 SHA-256。无需把第三方 JS 复制进本仓库。
- 在 1440/393/320px 分别验证三个不同时区：图保留 HA 的七个日历日期，不按浏览器重新分日；当日蓝色、往日暖灰，缺测与已记录零分开显示。
- 复测命令： `node --test tests/test_native_visuals.mjs tests/test_native_ingress.mjs tests/test_ui.js`。将两个已验证插件的 JS 资源放在同一个临时目录，运行 `HACS_ASSETS=/path/to/test-assets node tests/native_lovelace_smoke.cjs /path/to/result`。省略 `HACS_ASSETS` 则测试插件缺失时的可用路径。该复测不是实际 HA 安装，也不设置真实设备。
- 样式与两种统计控件已在测试外壳验证；kiosk-mode、card-mod、layout-card 的组合、Supervisor 实际签发的会话、iPhone Companion/Safari 仍需在隔离 HAOS 验收。
