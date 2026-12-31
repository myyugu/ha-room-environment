# 家庭环境控制 · Room Environment

独立的 Home Assistant OS 第三方应用。支持分房 PI 控温、夜间限风、人在节电和本地趋势。控制台通过 Ingress 打开。无需 HACS、自定义集成或修改 configuration.yaml。

[在 Home Assistant 中添加应用仓库](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fmyyugu%2Fha-room-environment)

也可以进入「设置 → 应用 → 安装应用 → 右上角 ⋮ → 存储库」，添加下方地址。

```text
https://github.com/myyugu/ha-room-environment
```

## 2.0.2 正式版

本次修复节能统计：独立展示节能策略运行时长与 HA 回读验证设温时长；缺测、旧策略历史及部分覆盖明确标示。仅调整统计与界面，不改变温控、风档、自动启停或设备调用逻辑。HA 回读不代表设备物理确认，两个时长均不是实测省电量。可选 Lovelace 面板须使用同版本生成文件。

1. 在 HAOS 设置 → 应用 → 安装应用中选择 Room Environment 分组的「家庭环境控制」，核对版本 2.0.2，安装并启动，打开 Web 界面。支持 amd64 与 aarch64。选择每房空调与独立温度计，或先从 HA 区域批量导入并逐房核对。湿度计可选。先暂停其他控制同一设备的自动化，包括 Beta。
2. 新房间默认观察，核对 HA 实际回报、设备身份冲突、温度建议和固定风档后手动启用。
3. 正式版只允许下发设温和固定风档，**永不自动开启、关闭或切换空调运行模式**。自动启停不属于此正式版功能。
4. 原位升级保留现有 slug、sqlite 数据库路径、配置、绑定和历史；旧版首次升级自动全屋暂停且各房进入观察。请先创建完整备份，升级后手动恢复全屋，再逐房确认启用。不得使用旧版本直接读取升级后数据库；回退时恢复升级前完整备份。

本版本仅有离线合成数据的测试证据，不保证每个实际 HA 集成、设备及系统均兼容，不承诺节电比例。实际 HAOS 安装和机型逐项验证尚未完成。

[设置和使用说明](room_environment/DOCS.md) · [更新记录](room_environment/CHANGELOG.md) · [可选 Lovelace](lovelace/README.md)

## 隔离与权限

只使用应用的 /data 目录保存 SQLite。通过 HA Supervisor 的 Core API 代理读取设备和调用空调服务。该代理具有管理员权限，安装前请核对来源。仅接受来自 Supervisor 的 Ingress 连接。不需要填写长期令牌，无主机目录映射、主机端口或远程数据上报。

停止或卸载会阻止后续控制，无法撤销已发出的指令，HA 自有历史和已有备份可能保留。切换控制器前先暂停，核对设温与风档后再启动另一套控制规则。卸载前可导出记录并备份应用。

## 维护

应用代码位于 room_environment。每次发布前运行测试，更新 config.yaml 的 version 与 CHANGELOG.md，然后提交到 main 并打上对应版本标签。保持仓库 URL 和应用 slug 不变。升级前做好 HA 应用备份，避免备份、实体清单或家庭日志进入 Git。

运行包来源、版本和重建方法见 [运行时说明](notices/README.md)。只修改应用代码时无需重建运行包。

```text
python -m unittest discover -s tests
node --check room_environment/ui.js
node --test tests/test_native_ingress.mjs tests/test_native_visuals.mjs
python tools/build_lovelace.py --check
docker build -t room-environment:local room_environment
```

在隔离测试环境中验证 HA 代理接口。控制器测试只使用虚构设备。旧版历史回归以原固定1.3.0提交为准；不要在升级后的数据库上直接降级。运行时要求 Python 3.13 及系统时区数据库，开发机可用 Python 3.12+ 测试。

## 离线测试

运行 `python -m unittest discover -s tests -q` 和 `python tools/build_lovelace.py --check`。可使用 Playwright 和 Chromium 运行 `python tools/check_stable_browser.py browser-evidence`（需可用 Chromium，设置 CHROMIUM_PATH）。旧 1.3.0 契约测试作为历史基线留存，不等同新版验收。
