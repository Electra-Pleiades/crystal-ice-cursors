# Crystal Ice Cursors

蓝白水晶发光的 Windows 鼠标指针方案，以及一个只在 **DeepSeek Harness Desktop（DSH）页面内**绘制
水晶残影、星芒拖尾和静止小星芒的 Client 插件。

**当前版本：v1.0.2（低占用优化 · 离开 DSH 页面即停）。**

![Crystal Ice 光标图鉴](cursor-skin/preview.png)

## 先读：哪些地方有拖尾，哪些地方没有

> **English at a glance:** Residues, star trails and idle sparkles are drawn **only inside DSH Desktop's
> own pages**. Other apps and websites get **no trail, afterimage or sparkle** from this repository.
> The Windows `.cur` pack is only a static cursor appearance. This project contains **no global hooks,
> screen overlay or background process**.

| 应用 / 场景 | 水晶外观 | 残影、拖尾、静止小星芒 |
|---|---|---|
| **DSH Desktop 当前客户端内**的对话、其他会话、设置等页面 | 有 | **有（仅正常显示页面时）** |
| **其他所有应用和网页**：Edge／Chrome 的其他网站、记事本、资源管理器、QQ、Office、终端、游戏等 | Windows 标准指针角色有静态水晶发光外观；浏览器自绘的 CSS 专用指针不受系统方案控制 | **没有** |
| DSH 窗口最小化、隐藏或被遮挡 | — | 看不到，动画可能暂停 |
| 截图、长截图、录屏 | 按工具自身显示 | 不保证进入成品；属于页面内 canvas，没有系统级捕获覆盖层 |

### 为什么 DSH 页面和其他页面不一样

1. **动态效果是一段运行在 DSH 页面里的 JavaScript。** 插件在 DSH Web 客户端页面里创建一个透明
   `pointer-events: none` 的 canvas，监听页面内的指针事件并逐帧绘制。它由 DSH profile 的 Client bundle
   加载，只能影响 DSH 自己的页面进程，不能注入记事本、QQ、桌面或其他应用。
2. **Windows 的 `.cur` 光标文件是静态位图。** 它可以把水晶图案和蓝白外缘烘焙进系统标准指针角色，
   但不能播放逐帧动画，所以没有移动残影、拖尾或随机星芒。
3. **网页 CSS 专用指针由浏览器自己绘制。** `col-resize`、`grab`、`grabbing`、`zoom-in` 等不是 Windows
   系统光标槽位；只有 DSH 内的 Client 插件会临时替换它们，其他浏览器页面没有这个插件。
4. **本项目没有全桌面覆盖层。** 外部透明窗口虽然看起来能覆盖所有应用，但会干扰部分截图／录屏工具的
   窗口识别和选区，也可能拖慢指针；该实验已撤回，不包含在本仓库中，也不会随项目安装或开机启动。

因此：**不要把 Windows `.cur` 想成能在其他软件里播放动画；也不要把 DSH 页面内的动效理解为全桌面特效。**

## 效果预览（DSH 页面内）

| 慢速移动：较长的水晶残影与星芒 | 快速移动：更短的残影和拖尾 |
|---|---|
| ![慢速拖尾](cursor-skin/starlight-slow.png) | ![快速拖尾](cursor-skin/starlight-fast.png) |

完全静止约 135 ms 后，指针周围会持续随机生成并淡出蓝白小星芒：

![静止星芒](cursor-skin/starlight-idle.png)

- **移动**：沿采样路径留下水晶残影与四角星芒拖尾；速度越快，尾迹越短，高速时的可见长度约为慢速的 1/3。
- **停止**：约 45 ms 后残影进入额外淡出，约 0.37 秒内消散。
- **静止**：持续生成小星芒；透明 canvas 不拦截点击、选中、拖动或滚动。
- **轨迹保真**：优先使用 `pointerrawupdate`，回退时展开 `getCoalescedEvents()`；位移异常超过 80 px
  不画连接线，直接在新位置重新起笔。
- **最短寿命**：残影／星芒寿命不短于 34 ms，避免在两次动画帧之间就消失。

## v1.0.2：低占用优化，离开 DSH 即停

- **静止时不再刷新整块视口**：残影与拖尾消散、只剩静止小星芒后，透明 canvas 从整个视口缩成指针周围 **192×192 CSS px** 的局部表面；鼠标再次移动会立刻恢复全视口并继续画拖尾，停下后自动重新收缩。
- **静止星芒约 30 fps**：静止小星芒从每个 rAF 都重绘改为约 30fps（正常移动仍用显示刷新率）。星芒大小、位置、出现概率、拖尾的逆速度规则和消散时间都没有改变。
- **移动只擦脏区**：不再每帧 `clearRect` 清空整张全屏透明画布，只清除上一帧粒子真正覆盖的区域，再画当前粒子。
- **实测**：1200×700、DPR1 的真实 Chromium 测试页，静止时 canvas backing 从 `1200×700` 收缩到 `192×192`，约 26 次清屏/秒（原为每个显示帧）；移动后立即恢复全视口并绘制残影，再次停手后重新收缩到新指针位置周围。不会启动全桌面覆盖程序，也没有全局输入钩子。
- **v1.0.2 新增离开即停**：鼠标移出 DSH 页面、窗口失焦或页面隐藏后，立即停止生成新的静止小星芒；已生成的粒子最长约 1.3 秒自然淡完，随后 rAF 绘制循环停止。重新进入页面、窗口重新获得焦点或页面恢复可见时，空闲计时重置并继续生成；用 `Alt+Tab` 返回时即使鼠标不动也会恢复。
- **回归验证**：真实 Chromium 测试页中，移出、失焦、隐藏后绘制次数停止增长且画布清零；重新聚焦（不移动鼠标）、重新进入、恢复可见后星芒重新出现，控制台无异常。

## 安装：Windows 水晶指针方案

适用于 Windows 10/11，只修改当前用户的 `HKCU\Control Panel\Cursors`，不需要管理员权限，不需要联网。

1. 下载或克隆本仓库。
2. 双击 `cursor-skin\install.cmd`。安装器会把 13 个系统指针角色指向水晶 `.cur`，并注册名为
   **Crystal Ice** 的光标方案。
3. 如 Windows 没有立刻刷新全部指针，注销后重新登录即可。

13 个系统角色：正常选择、帮助、后台运行、忙、精确选择／文本输入、不可用、四向移动、垂直／水平／
两种对角线调整大小、链接手形。`NWPen`、`UpArrow`、`Pin`、`Person` 等没有设计稿的槽位沿用系统原有指针。

**恢复原设置**：运行 `%LOCALAPPDATA%\CrystalCursorSkin\restore-original.cmd`，或运行克隆仓库里的
`cursor-skin\restore-original.cmd`。安装前会把当前注册表项备份到
`%LOCALAPPDATA%\CrystalCursorSkin\backup\original-windows-cursors.reg`；恢复脚本读取的是该备份。
重新运行安装脚本不会覆盖已经保存的原始备份。

**只卸载**：在 Windows 鼠标设置中切回原方案，或删除 `%LOCALAPPDATA%\CrystalCursorSkin`。动态效果不受
Windows `.cur` 方案影响，见下一节。

## 安装：DSH Desktop 页面内动效插件

插件目录是 [`crystal-app-cursors`](crystal-app-cursors)，包名 `@local/crystal-ice-cursors`。
仓库已包含构建好的 `client.js`（内嵌透明背景的 32 px 指针帧及热点），用户安装不需要 Node.js 或构建。

1. 确认已安装能加载本地 Client bundle 的 Windows 版 DSH Desktop，并先启动过一次。
2. 打开 DSH 的 **插件 / Plugins** 界面，选择 **添加插件 / Add plugin**，选中克隆仓库中的
   `crystal-app-cursors` 文件夹。
3. 启用 **Crystal Ice app cursors**，打开或刷新一个有对话的 DSH 页面。

对应的本地 bundle 安装目标是 `crystal-app-cursors` 的**绝对目录**。插件同时注册：

- DSH 页面内 `col-resize`、`grab`、`grabbing`、`zoom-in` 四种指针的水晶 PNG 外观与正确热点；
- DSH 页面内的残影、星芒拖尾与静止小星芒画布。

不想使用时在 **插件** 中禁用或移除该 bundle 即可；它不修改全局指针、注册表、Host 服务，也不发起网络请求。
截图、录屏或其他应用中的效果边界见[上面的适用范围](#先读哪些地方有拖尾哪些地方没有)。

OS 光标方案和 DSH 页面动效相互独立：只装前者得到静态发光指针；只装后者得到 DSH 页面内特效及四种
专用指针外观；两者都装才同时拥有完整外观与页面内动效。

## 故障与边界

- **其他应用没有拖尾**：这是设计边界，不是安装失败，详见上面的原因。全桌面版本已撤回。
- **Windows 指针是静态的**：`.cur`／`.ani` 格式中的自定义 `.cur` 是单帧；页面内动效不会离开 DSH。
- **浏览器专用指针仍是旧外观**：如果禁用了 DSH 插件，`col-resize`、`grab`、`grabbing`、`zoom-in`
  会回到浏览器原生指针；Windows `HKCU\Control Panel\Cursors` 无法接管它们。
- **截图／录屏中不一定有运动画面**：取决于工具捕获页面 canvas 的方式；不要把它当全屏录屏特效。
- **长截图重复**：在静态记事本上使用联想截图的长截图也会出现，属于该截图工具自身的拼接问题，
  与本插件无关；本项目不修改第三方截图工具。

## 仓库结构

```text
crystal-app-cursors/      DSH Desktop Client 插件（package.json、client.js、locale、图标）
cursor-skin/
  cursors/                17 个 Windows 指针文件（13 个系统角色 + 4 个 DSH 专用指针）
  preview.png             光标图鉴
  install.ps1 / .cmd      安装并备份当前方案
  restore-original.ps1/.cmd  恢复安装前备份
  tools/                  指针生成、Client 插件构建与页面内动效测试工具
```

重建 Client 插件（仅维护者需要）：

```powershell
python cursor-skin\tools\build_app_cursor_plugin.py
```

动效规则与实现说明见 [`crystal-app-cursors/README.md`](crystal-app-cursors/README.md)。
`cursor-skin/tools/client-template.js` 中的 `ENABLE_IN_PAGE_MOTION` 当前为 `true`。

## 隐私

- 全部指针与动效资产都打包在本地，没有遥测、统计、联网请求或外部字体。
- DSH 插件只读取 DSH 页面内的指针事件来绘制特效；不读取屏幕内容，不模拟输入，不执行系统级钩子。
- Windows 安装脚本只写入 `%LOCALAPPDATA%\CrystalCursorSkin` 和当前用户的
  `HKCU\Control Panel\Cursors`；恢复脚本会还原安装前保存的注册表备份。

## License

[MIT](LICENSE)
