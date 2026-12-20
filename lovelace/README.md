# 家庭环境控制 · Lovelace 原生面板候选

这个可选面板在 Home Assistant 的 Lovelace 内运行，不使用 iframe；不是独立站点。控制、数据和日志仍来自原 App，现有「家庭环境」入口及 App 管理员路由不受影响。原有 App 安装、升级和备份流程不变。

## 安装和使用（先在隔离 HAOS 验证，不要覆盖已有配置）

1. 通过 HACS 安装并加载 `layout-card`、`card-mod`、`kiosk-mode`。不再强制 `button-card`、`apexcharts-card`，因为模板占位温度、运行数与节电时间不是真实 HA 实体；本面板直接绘制 App 精确历史，不为了使用插件发布内部数据到 HA 实体。
2. 将 `themes/minimal_warm.yaml` 合并到已配置的主题目录；若尚无主题目录，在现有 `frontend:` 中加入 `themes: !include_dir_merge_named themes`，不要覆盖其他条目。校验 HA 配置后重载主题。
3. 将 `www/room-environment-card.js` 放到 HA 配置目录的 `www/`。在 Lovelace 资源页中按 JavaScript 模块加载 `/local/room-environment-card.js`。如果 HA 使用 YAML 资源，按现有资源模式加入，不同时重复添加。
4. 将 `dashboards/ha_minimal_overview.yaml` 放到 HA 配置目录的 `dashboards/`。把面板的 `addon_slug` 替换成 App 详情页 URL 里的已安装 slug（不是显示名；自建仓库通常有前缀）。
5. 把以下面板合并进现有 `lovelace: dashboards:`，保留其余面板及资源配置：
   ```yaml
   lovelace:
     dashboards:
       room-environment:
         mode: yaml
         title: 家庭环境
         icon: mdi:home-thermometer-outline
         show_in_sidebar: true
         require_admin: true
         filename: dashboards/ha_minimal_overview.yaml
   ```
   非管理员不应添加此面板。资源文件本身不含凭证、私人实体 ID 或读取到的数据；它不能给普通用户赋权。
6. 打开面板前确认原 App 正在运行。面板用 HA 当前用户向 Supervisor 取得拥有权限的、精确匹配 App 的 Ingress 会话，只向同源 Ingress 发出状态、历史和配置请求。生产设备入口不参与试包回归。

## 验收限制

默认的 `supervisor/ingress/info`、`supervisor/ingress/session` 必须在目标 HA Core + Supervisor 组合中可用。若出现 401、403、503 或插件资源无法加载，使用原 App 管理员入口，不要创建公开 Ingress URL、修改权限或复制共享令牌。当前提交仍需在隔离 HAOS 上用管理员与非管理员账户验证，再进行真实 HA Companion 及 Safari 触屏测试；不得将浏览器模拟当作已验证安装。

默认使用日期和房间时长从原 App 获取。温湿度平均受数据新鲜度限定。历史读数、目标温度与空调回报设温始终区分；节电时长不是耗电量。
