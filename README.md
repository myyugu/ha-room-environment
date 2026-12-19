# 家庭环境控制 · Room Environment

独立的 Home Assistant OS 第三方应用。支持分房 PI 控温、夜间限风、人在节电和本地趋势。控制台通过 Ingress 打开。无需 HACS、自定义集成或修改 configuration.yaml。

[在 Home Assistant 中添加应用仓库](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fmyyugu%2Fha-room-environment)

也可以进入「设置 → 应用 → 安装应用 → 右上角 ⋮ → 存储库」，添加下方地址。

```text
https://github.com/myyugu/ha-room-environment
```

1. 在 Room Environment 分组找到「家庭环境控制」，安装并启动。支持 amd64 与 aarch64。
2. 打开 Web 界面，点击「添加房间」。选择 HA 内的空调和独立温湿度计。先暂停其他会写入该空调的自动化。
3. **默认勾选启用，点击「保存并控制」即开始下发。** 空调需处于制热或制冷模式。若要先配置多个房间，可先「全部暂停」，配置完成后「恢复全屋」。应用不主动开关机。
4. 按需要打开侧边栏入口及开机启动。配置与暂停状态会保留，启动时自动接管已启用且未暂停的房间。

[设置与控制细节](room_environment/DOCS.md) · [更新记录](room_environment/CHANGELOG.md)

## 从 1.0 或 1.1 系列原位升级到 1.2.0

1. 在 HA 创建包含该应用及数据的备份，确认备份可用。保留原仓库和已安装应用，无需卸载、重新绑定或安装本地副本。升级前确认没有其他自动化同时控制相同空调。
2. 在「设置 → 应用」检查更新，打开已安装的「家庭环境控制」，核对版本 1.2.0 并更新。沿用原绑定、目标、启用和暂停状态，保留原有保留期内的日志。新表自动创建，节电时长从升级后开始计。重启会重置临时 PI 积分。
3. 刷新控制台，确认版本、房间、目标和温湿度诊断。已启用且未暂停的房间启动后自动控制。**本版取消根据设温或风档变化猜测手动操作**。使用遥控器前请先暂停相应房间，仅需自行调风时可关闭该房间自动调风。
4. 如需回退，先暂停并停止应用，核对已发指令和设备状态，再从升级前备份恢复应用和数据。确认旧版本、房间和暂停状态。备份之后的新日志和时长不会随旧备份恢复，应提前导出所需数据。

从 1.1.0 起，应用 Dockerfile 从 scratch 构建，最小运行包随 Git 下载，不需要拉取 Python 基础镜像或在线安装依赖。从 1.1.2 起使用普通 tar，避免依赖构建环境中的 xz。三个运行包在仓库检出后共约 37 MB，Git 传输时可压缩。开发用电脑无需开机。HAOS 仍需要能访问此 GitHub 仓库。Supervisor 自己的 Docker 构建工具独立管理，若对应版本不在 HAOS 缓存内，Supervisor 仍可能需要从 Docker Hub 拉取工具。应用无法修改此过程。运行过程中应用仅访问内部 HA API。

## 隔离与权限

只使用应用的 /data 目录保存 SQLite。通过 HA Supervisor 的 Core API 代理读取设备和调用空调服务。该代理具有管理员权限，安装前请核对来源。仅接受来自 Supervisor 的 Ingress 连接。不需要填写长期令牌，无主机目录映射、主机端口或远程数据上报。

停止或卸载会阻止后续控制，无法撤销已发出的指令，HA 自有历史和已有备份可能保留。切换控制器前先暂停，核对设温与风档后再启动另一套控制规则。卸载前可导出记录并备份应用。

## 维护

应用代码位于 room_environment。每次发布前运行测试，更新 config.yaml 的 version 与 CHANGELOG.md，然后提交到 main 并打上对应版本标签。保持仓库 URL 和应用 slug 不变。升级前做好 HA 应用备份，避免备份、实体清单或家庭日志进入 Git。

运行包来源、版本和重建方法见 [运行时说明](notices/README.md)。只修改应用代码时无需重建运行包。

```text
python -m unittest discover -s tests
node --check room_environment/ui.js
node --test tests/test_ui.js
python tools/check_upgrade.py
docker build -t room-environment:local room_environment
```

在隔离测试环境中验证 HA 代理接口。控制器测试只使用虚构设备。升级回退检查需要本地有 v1.0.0、v1.1.0、v1.1.1 和 v1.1.2 的 Git 标签。运行时要求 Python 3.13 及系统时区数据库，开发机可用 Python 3.12+ 测试。
