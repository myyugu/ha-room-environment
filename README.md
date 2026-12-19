# 家庭环境控制 · Room Environment

独立的 Home Assistant OS 第三方应用。支持分房 PI 控温、夜间限风、人在节电和本地趋势。控制台通过 Ingress 打开。无需 HACS、自定义集成或修改 configuration.yaml。

[在 Home Assistant 中添加应用仓库](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fmyyugu%2Fha-room-environment)

也可以进入「设置 → 应用 → 安装应用 → 右上角 ⋮ → 存储库」，添加下方地址。

```text
https://github.com/myyugu/ha-room-environment
```

1. 在 Room Environment 分组找到「家庭环境控制」，安装并启动。构建镜像需要从设备访问 GitHub 和 Docker Hub。支持 amd64 与 aarch64。
2. 打开 Web 界面，点击「添加房间」。选择 HA 内的空调和独立温湿度计。先暂停其他会写入该空调的自动化。
3. **默认勾选启用，点击「保存并控制」即开始下发。** 空调需处于制热或制冷模式。若要先配置多个房间，可先「全部暂停」，配置完成后「恢复全屋」。应用不主动开关机。
4. 按需要打开侧边栏入口及开机启动。配置与暂停状态会保留，启动时自动接管已启用且未暂停的房间。

[设置与控制细节](room_environment/DOCS.md) · [更新记录](room_environment/CHANGELOG.md)

## 隔离与权限

只使用应用的 /data 目录保存 SQLite。通过 HA Supervisor 的 Core API 代理读取设备和调用空调服务。该代理具有管理员权限，安装前请核对来源。仅接受来自 Supervisor 的 Ingress 连接。不需要填写长期令牌，无主机目录映射、主机端口或远程数据上报。

停止或卸载会阻止后续控制，无法撤销已发出的指令，HA 自有历史和已有备份可能保留。切换控制器前先暂停，核对设温与风档后再启动另一套控制规则。卸载前可导出记录并备份应用。

## 维护

应用代码位于 room_environment。每次发布前运行测试，更新 config.yaml 的 version 与 CHANGELOG.md，然后提交到 main 并打上对应版本标签。保持仓库 URL 和应用 slug 不变。升级前做好 HA 应用备份，避免备份、实体清单或家庭日志进入 Git。

```text
python -m unittest discover -s tests
node --check room_environment/ui.js
docker build -t room-environment:local room_environment
```

在隔离测试环境中验证 HA 代理接口。控制器测试只使用虚构设备。运行时要求 Python 3.13 及系统时区数据库，开发机可用 Python 3.12+ 测试。
