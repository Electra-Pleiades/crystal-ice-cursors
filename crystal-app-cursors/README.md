# Crystal Ice · DSH 页面内鼠标指针插件

包名 `@local/crystal-ice-cursors`。它只在 **DSH Desktop 的 Web 客户端页面内**运行，同时提供：

1. 四种浏览器专用指针的水晶外观覆盖；
2. 页面内的水晶残影、蓝白星芒拖尾和静止小星芒。

## 适用范围：哪里有拖尾，哪里没有

| 场景 | 拖尾 / 残影 / 静止星芒 | 原因 |
|---|---|---|
| **DSH Desktop 当前客户端内的所有页面**（对话、切换其他会话、设置等同一 Web 页面） | **有** | 插件由 DSH profile bundle 注入到客户端页面，在 `document` 上建立自己的透明 canvas；指针移动和停止都由页面内 JS 实时绘制。仅在页面正常显示时可见。 |
| **其他应用与网页**：Edge / Chrome 的其他网站、记事本、资源管理器、QQ、Office、终端、游戏等 | **没有** | Client 插件只在 DSH 的渲染进程加载，不能跨应用绘制；其他应用没有这层 canvas。 |
| Windows 标准指针角色的外观（任何使用系统指针的窗口） | 只有**静态**蓝白发光水晶 `.cur` | `CrystalCursorSkin` 是 Windows 系统光标方案，只能切换静态位图，不能做逐帧透明动画或粒子。 |
| 浏览器自绘的 CSS 专用指针（DSH 之外） | 通常没有水晶外观，也没有拖尾 | `col-resize`、`grab`、`grabbing`、`zoom-in` 等由浏览器自己画，Windows 方案管不到；本 DSH 插件也不在其他应用中运行。 |
| DSH 窗口最小化、隐藏或被完全遮挡 | 不可见；动画可能随页面暂停 | 动效属于 DSH 页面，不是全局桌面覆盖层。 |
| 截图、长截图、录屏 | 不保证进入最终图片/视频 | 取决于截图/录屏工具是否捕获 DSH 页面的实时 canvas；不是全桌面覆盖层，也不会修改第三方截图工具的输出。 |

**全桌面星芒实验已撤回**：它曾尝试把拖尾带到所有应用，但造成鼠标卡顿、高速尾迹消失，并干扰联想截图的
选区、录屏与长截图，因此已经卸载、移除开机启动并删除安装副本。当前只有 DSH 页面内会有拖尾。
本项目不包含全桌面覆盖程序，也不会在后台运行任何全局钩子。

## 四种指针外观

Windows 方案只能替换系统指针角色。网页里 `col-resize`、`grab`、`grabbing`、`zoom-in` 是浏览器专用指针，
因此插件在 DSH 页面监听指针事件：计算样式命中这四种时给当前元素临时设置
`data-dsh-crystal-cursor`，由插件样式表换成 `cursor-skin` 导出的 32 px 水晶 PNG 和正确热点；离开、
释放拖动或热更新时恢复原状。

- `col-resize`：分隔栏左右拖动
- `grab` / `grabbing`：可拖动对象与拖动中（包括溢出图片平移、轨迹视图平移）
- `zoom-in`：可点击放大的图片和附件

## 页面内动态效果

- **移动**：沿指针经过的真实路径留下逐渐淡出的水晶残影 + 蓝白四角星芒拖尾。
- **速度越快，尾迹越长**：实拍里快速移动的拖尾更长，约为慢速的 3 倍；慢速尾迹更短、更利落。残影/星芒的最短寿命限制为 34 ms，
  避免移动时在两次动画帧之间消失。
- **停止后快速消散**：停手约 45 ms 后水晶残影进入额外淡出，约 0.37 秒内消失。
- **完全静止**：约 135 ms 没有位移后围绕指针持续随机生成、闪烁并淡出小星芒。
- **轨迹保真**：优先 `pointerrawupdate`；回退 `pointermove` 时展开 `getCoalescedEvents()`；单步跳点超过
  80 px 不连接直线，直接重新起笔；暂停后重置速度和余量。
- 透明 canvas 使用 `pointer-events:none`，不拦截点击、选中、拖动或滚动；`ctx.effect` 清理函数会移除
  canvas、requestAnimationFrame 和所有监听器。

## 维护

`../cursor-skin/tools/client-template.js` 是模板，`../cursor-skin/tools/build_app_cursor_plugin.py` 从
实际导出的光标帧生成 `client.js` 并内嵌所需 PNG、热点。模板开关：

```js
const ENABLE_IN_PAGE_MOTION = true; // 当前已启用，只在 DSH 页面内绘制
```

`package.json` 的 `dsh.bundle.patch` 指向 `cordis.patch.yml`，把本插件插入 DSH profile bundle 列表。
它不注册页面控件，也不修改 Host 侧服务。卸载或禁用后 DSH 恢复浏览器原生指针，Windows 系统级
Crystal Ice 方案不受影响。
