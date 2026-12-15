# FORMA · 程序化汽车展厅与百车路口

**只用一个 HTML 文件，能把车做得多精细？** FORMA 用 Three.js 和 WebGL 2 在浏览器里生成 7 款车。你可以贴近 911 的前灯，转动镜头观察灯罩和车漆上的反光，也可以把镜头升到路口上空，看 100 辆车同时行驶时，三档模型精度怎样影响画面和 GPU 耗时。

[下载项目 ZIP](https://github.com/John8752/procedural-car-studio/archive/refs/heads/main.zip) · [单文件网页](index.html) · [美术制作与实拍对照](docs/ART.md) · [性能优化与测试方法](docs/OPTIMIZATION.md) · [实测数据](docs/data/current.json)

![网页实时渲染的银色 911 Turbo S，亮棚的高光沿前轮拱、车门和后肩展开](docs/assets/silver.jpg)

*FORMA is an offline Three.js and WebGL 2 experiment in procedural car modeling. Inspect seven configurable cars up close, then compare three levels of detail in a 100-car traffic simulation. Download the ZIP, extract it and open the root `index.html` in Chrome or Edge.*

## 快速体验

1. 下载上面的 ZIP，解压后双击根目录的 **`index.html`**。只想带走网页时，打开仓库中的 [index.html 文件页](index.html)，点击 **Download raw file**，保留 `.html` 后缀。GitHub 文件页展示的是源码。
2. 使用支持 WebGL 2 的新版 Chrome 或 Edge，开启硬件加速。网页默认进入「百车路口」。切换到「单车展厅」即可挑车、改装和换灯光。
3. 网页可单独复制到其他电脑，离线运行无需 Node.js、服务器或本地素材目录。只有主动打开外部对照图才会联网。若要看带滑杆的制作记录，请保留解压后的 `docs` 目录，打开 `docs/ART.html` 或 `docs/OPTIMIZATION.html`。

| 想看什么 | 可以这样试 |
| --- | --- |
| 一盏灯有多少层 | 在展厅选 911 Turbo S，按 `9` 对准前灯，按 `0` 切正面，按 `1` 回到整车正面。小幅拖动，观察外罩上的高光如何随视角移动。 |
| 曲面怎样影响车漆 | 选红色 GR Supra RZ，切到暗棚。固定机位和颜色，改变「光泽度」，比较车门凹面和后轮拱上亮带的宽度。 |
| 哪些细节可以在远处省掉 | 在路口暂停车流，把镜头从 92 米降到 6 米，再固定同一机位切换「全精度」和「低精度」，对照轮辐、车窗及三角形数量。 |

## 单车展厅

![暗棚中的 GR Supra RZ，车漆高光勾勒车门凹面和后翼子板](docs/assets/studio.jpg)

在「原厂车库」选车，或从「自由混搭」「复古街景」「街头运动」「户外越野」中选择风格。每批生成 7 辆，部分风格会重复车型并改变配置。换批会替换当前调整。

「调整造型」可改变轴距、车宽、车高、车轮尺寸、套件、轮毂、前灯、车顶、拉花、光泽度和金属度。选「原厂参数」恢复基准造型，选「还原这辆车」恢复本批生成时的配置。项目专注于浏览器内实时预览，当前没有模型导出功能。

| 操作 | 效果 |
| --- | --- |
| 拖动、滚轮或双指缩放 | 环绕车辆、观察局部细节 |
| `←` / `→` | 切换当前批次中的车辆 |
| `1` 至 `5` | 正前、斜前、正侧、斜后、正后 |
| `6` 至 `8` | 另一侧斜后、另一侧正侧、高位斜前 |
| `9` / `0` | 911 专用的斜前、正前大灯特写 |
| `H` 或双击画面，`Esc` 返回 | 隐藏界面，保留完整画面 |
| 暗棚、亮棚、黄昏、夜景 | 固定机位切换灯光，观察漆面、玻璃和灯组 |

也可以在**本地文件地址**末尾添加 `#studio`、`#silver` 或 `#headlight`，分别进入展厅、银车亮棚或大灯特写。`#porsche-2` 和 `#coupe-2` 进入两款跑车的斜前对照机位，末尾数字可替换为 1–8，按 `Esc` 可恢复界面。`#100` 返回路口。

### 造型实例 · 911 前灯

| 调整前 | 调整后 |
| --- | --- |
| ![调整前翼子板遮住部分灯圈](docs/assets/lamp-before-9.jpg) | ![调整后完整的灯圈、投影透镜和四点日行灯](docs/assets/lamp-after-9.jpg) |

两张图都来自本项目。早期版本从斜前方看，翼子板会遮住灯圈。现在，机盖开口和灯罩使用同一组倾斜坐标，外罩顺着翼子板倾斜，内部透镜朝向车头。返回正面，再按车身宽度核对灯距。[美术文档](docs/ART.md)收录了四个角度的对比、实拍参考、两款跑车的环车机位和检查方法。

## 百车路口

![四个方向共 16 条直行车道，车队按交通信号灯交替通过路口](docs/assets/junction-current.jpg)

### 车流和控制

左上角显示两个方向的灯色、剩余秒数与累计通过辆次。首批使用固定随机种子。7 款车型各生成 14 或 15 辆，车型与车漆的组合不重复。每辆车还可有不同的车顶色和拉花。「换一批」更新搭配和顺序，切换精度保留同一批车。

[十字路口](src/intersection.js)每个方向有 4 条直行车道。[信号灯](src/signals.js)与[车辆运动](src/traffic.js)使用同一个 60 Hz 模拟时钟。东西、南北交替放行，每组绿灯 9 秒、黄灯 2.5 秒、全红 2.5 秒，完整周期 28 秒。车辆跟车、制动、依次起步，车轮按前进距离和轮胎半径旋转。每条路线长 140 米，驶过路口中心 70 米后从上游重新进入。车尾离开中心区后累计一次通过，同一辆车可多次计数。模拟范围限于直行车流，尚未实现转弯、变道、行人和碰撞物理。

- 点击「暂停」冻结车流，拖动旋转，右键拖动平移，滚轮调整远近。镜头高度范围为 6–180 米。默认全景为 92 米，「路口特写」为 42 米，底部回转箭头可恢复全景。
- 「开始压测」保留机位，从相同车流状态开始测量 60 秒。约每半秒更新帧率和帧间隔，结束时暂停并显示平均值。点击停止、暂停或切走标签页可提前结束。
- 「高、中、低」统计全部 100 辆模拟车。「入镜」统计包围球与相机视锥相交的车辆，包含画面边缘和被遮挡的车辆。视野外的车继续模拟，跳过车身和接触阴影绘制。
- 底栏的三角形数和绘制调用包含路面和阴影。帧间隔来自浏览器的动画回调。要单独测量 GPU 耗时，请使用下文的性能测试脚本。

### 三档细节层级（LOD）

[自动 LOD](src/lot.js)按相机到每辆车的空间距离选择精度。相机升降会改变这个距离，因此同一高度也可同时出现不同精度的车辆。靠近与远离采用不同阈值，减少临界位置的反复切换。

| 档位 | 什么时候切换 | 保留的细节 | 911 Turbo S | GR Supra RZ |
| --- | --- | --- | ---: | ---: |
| LOD 0 高 | 靠近至 30 米以内 | 展厅完整网格、灯碗、轮辐倒角、座舱 | 315,836 | 309,940 |
| LOD 1 中 | 靠近至 80 米以内，或从高档退至 34 米 | 减少曲面采样，保留透视车窗和主要外饰 | 126,200 | 126,588 |
| LOD 2 低 | 从中档退至 88 米 | 保留轮廓、轮拱边界和灯位，简化轮组，使用深色不透明车窗 | 20,350 | 20,712 |

[三档网格](src/simplify.js)都保留环境反光、清漆和接触阴影。表中数字为单辆车的基础网格三角形数，拉花和额外渲染通道另计。[七款车的完整统计](docs/OPTIMIZATION.md)包含拉花增量及全景复算。

[实例化渲染](src/instances.js)将同车型、同材质的部件按车身、前轴和后轴合并。7 款车的三档网格共 21 组，进入路口时分帧生成并缓存，升降镜头时复用。每辆车独立设置位置和颜色，车轮旋转时卡钳保持固定。路口保留车漆反射和接触阴影，省去暗棚的地面镜像渲染。暂停后按需刷新。

### 100 辆车全部入镜时的实测

同一批车、同一台 RTX 3060、同一 92 米机位。Chrome 离线运行，绘图缓冲区 2160 × 1021。每档预热 1.2 秒，采样 28 秒，各测一轮。下表为整个场景的每帧提交量和 GPU 耗时中位数。

| 模式 | 三角形 / 帧 | 绘制调用 / 帧 | GPU 时间 | 平均 FPS |
| --- | ---: | ---: | ---: | ---: |
| 固定全精度 | 25,350,738 | 235 | 8.819 ms | 59.98 |
| 自动 LOD | 1,641,200 | 187 | 6.352 ms | 59.95 |

自动 LOD 让三角形提交量减少 **93.5%**，GPU 耗时中位数减少 **28.0%**。两次帧率都接近 60 FPS，受浏览器调度和刷新率约束。相机高度、设备、分辨率和显卡频率都会影响结果。[完整测试](docs/OPTIMIZATION.md)还记录了 42 米和 6 米机位、GPU P95、功耗与复现方法。

## 原厂车库和对照图

首次进入单车展厅会打开原厂车库。点车名旁「GT7 对照图」下的「前 ↗」或「后 ↗」可将镜头和灯光调到接近参考的视角，并在新标签打开相应的 GT7 展示图。只有打开外部图片才需要联网。车型页来自 GTDB，银色 911 前侧使用[《Gran Turismo 7》官网展示图](https://www.gran-turismo.com/images/c/i181zooVeKQrsSH.jpg)。选择「换一批」可试验随机改装，风格下拉菜单可切回「原厂车库」。

车型链接提供 GT7 的长宽高与展示图。轴距链接提供对应车型的实车资料。尺寸单位为毫米。

| 车型 | 长 × 宽 × 高 | 轴距 | 外形特征 |
| --- | --- | ---: | --- |
| [Toyota GR Supra RZ ’19](https://gtdb.io/gt7/car/gr-supra-rz-19/) | 4380 × 1865 × 1295 | [2470](https://www.ats-autogroep.nl/content/uploads/2019/08/supra.pdf#page=10) | 双凸车顶、三段前进气口、鸭尾 |
| [Porsche 911 Turbo S (992) ’20](https://gtdb.io/gt7/car/porsche-911-turbo-s-992-20/) | 4534 × 1900 × 1303 | [2450](https://newsroom.porsche.com/dam/jcr%3A887d7189-958d-4946-a189-e170e87b13e7/U.S.%20Technical%20Specifications%202021%20911%20Turbo%20S%20Coupe%20and%20Cabriolet.pdf#page=1) | 椭圆灯罩、后翼子板进气口、贯穿式尾灯 |
| [Volvo 240 SE Estate ’93](https://gtdb.io/gt7/car/volvo-240-se-estate-93/) | 4790 × 1709 × 1461 | [2650](https://volvotips.com/brochures/240-260/instruction-books/Volvo-240-owners-manual-USA-Canada-1993.pdf#page=12) | 直立尾门、黑色保险杠、钢轮盖 |
| [Volkswagen Golf VII GTI ’14](https://gtdb.io/gt7/car/golf-vii-gti-14/) | 4275 × 1800 × 1450 | [2631](https://www.volkswagen.co.uk/idhub/content/dam/onehub_pkw/importers/gb/downloads/brochures/used-cars/e-golf-2014-2017/vw_e_golf_2014-2017_Dec_2014.pdf#page=33) | 三门车身、红色格栅饰条、五辐轮圈 |
| [Ford F-150 SVT Raptor ’11](https://gtdb.io/gt7/car/f-150-svt-raptor-11/) | 5603 × 2192 × 1994 | [3386](https://cdn.dealereprocess.org/cdn/brochures/ford/2011-f150.pdf#page=34) | SuperCab 驾驶室、独立货斗、圆形轮拱 |
| [Mitsubishi Lancer Evolution IX MR GSR ’06](https://gtdb.io/gt7/car/mitsubishi-lancer-evolution-ix-mr-gsr-06/) | 4491 × 1770 × 1440 | [2625](https://www.nengun.com/oem/mitsubishi/lancer-evolution-ix-ct9a/lancer-evolution-ix-mr-and-lancer-evolution-wagon-mr-2006-brochure) | 中冷器开口、偏置车牌、高尾翼 |
| [Suzuki Jimny Sierra JC ’18](https://gtdb.io/gt7/car/suzuki-jimny-sierra-jc-18/) | 3551 × 1646 × 1730 | [2250](https://www.suzuki.co.jp/suzuki_digital_library/pdf/1_auto/jimnysmall/195.pdf) | 五孔格栅、梯形轮眉、外挂备胎 |

[测试](tests/studio.test.js)在默认配置下逐顶点计算三维模型的外接尺寸，排除后视镜及天线，包含保险杠、车牌与轮胎。前后轮组中心的间距作为轴距。四个测量值均取整到毫米后核对。前后悬的分配、曲面截面、轮圈和灯具等细节依据参考图估算。没有使用 GT7 的网格或贴图。匹配外部尺寸不能证明每一处曲面相同。改装后的数字为造型参数。

## 开发和验证

使用 Node.js 22 和 npm。在仓库根目录运行构建和单元测试。

```sh
git clone https://github.com/John8752/procedural-car-studio.git
cd procedural-car-studio
npm ci
npm run build
npm test
```

开发时修改 [HTML 模板](src/page.html.in)、[样式表](src/style.css)和 [JavaScript 入口](src/main.js)或相关模块，再运行 `npm run build`。[构建脚本](build.mjs)会同时更新 `index.html` 和 `dist/index.html`。旧入口 `src/index.html` 会跳转到根目录。

| 需要验证的内容 | 命令 |
| --- | --- |
| 车型尺寸、配方编解码、交通规则和 LOD 分档 | `npm test` |
| 各车型三档三角形数、拉花开销和页面体积，输出 JSON | `node tests/geometry.mjs` |
| 离线加载、交互和不同屏幕布局 | `npm run test:browser` |
| 三个机位的运行开销和全精度对照 | `npm run test:performance` |

后两项使用 [Playwright](tests/browser.mjs) 和本机安装的 Chrome。浏览器检查会重新构建页面，断网打开两个入口，检查百车换批、压测启停、暂停时的 LOD 升降、移动端布局、七款车的前后视角、调色、改装还原和批量生成。测试会拦截外链跳转，将截图写入 `output/playwright`。使用 Edge 时将环境变量 `BROWSER_CHANNEL` 设为 `msedge`。

`npm run test:performance` 在 1920 × 1080 的 Chrome 视口下测试自动 LOD 在 92、42、6 米的表现，并以固定全精度 92 米作为对照。每组预热后采样 28 秒，记录实际提交帧、三角形、绘制调用和静止期绘制次数。浏览器允许时会查询 GPU 计时器。NVIDIA 设备可选在 PowerShell 使用 `$env:LOT_GPU='nvidia'` 后运行，额外记录 0 号显卡整卡的频率、占用与功耗。结果保存在 `output/playwright/performance.json`，全景与特写截图为同目录的 `overview.png` 和 `intersection.png`。

只在更新离线版美术和性能文档时需要 Python。先运行 `python -m pip install "Markdown>=3,<4"`，再运行 `python docs/render.py`，即可从两份 Markdown 文件重建带对照滑杆的 HTML 文档。

## 造型和渲染

- [公共建模工具](src/car.js)提供材质、曲面、线条和几何部件。[轿跑和跑车](src/sport.js)、[旅行车和掀背车](src/touring.js)、[轿车](src/sedan.js)、[皮卡和越野车](src/utility.js)分别定义轮廓与外饰。轮拱裁掉下缘，车门缝、车灯和进气口使用车身表面坐标定位。玻璃与座椅用于外部观察，未制作完整驾驶舱。
- [轮组](src/wheels.js)旋转截面生成轮胎和轮圈，将单根轮辐径向复制并合并。同规格的轮组共享几何和材质，911 前后轮圈尺寸分别设置。
- [展厅](src/studio.js)用几何灯板生成环境反射。车漆用清漆层和视角相关的反射高光。暗棚通过镜像相机生成低分辨率地面倒影，地面接触阴影按车底和轮胎位置估算。静止时按需绘制，缩略图复用同一个 WebGL 上下文。
- [批量生成](src/fleet.js)从每个风格的调色板无放回取色，按车型调整尺寸、轮组、车顶、前灯和套件。

## 资源预算

[实测版本](docs/data/current.json)的独立网页共 **366,751 字节（约 358 KiB）**。车辆网格、路面标线和环境反射由代码在本地生成。网页运行时无需额外加载模型、贴图或 HDR 环境图。`docs/assets` 下的截图仅用于文档。

[构建脚本](build.mjs)用 esbuild 打包并压缩 JavaScript，再用 gzip 将脚本从 860,291 字节压到 246,661 字节。经过 Base64 编码后，脚本占 328,884 字节。浏览器用 `DecompressionStream` 解压执行。

[可读配方](src/recipes.js)只在构建或源码测试时使用。[打包器](src/pack.js)以高位优先写入位流，[浏览器解码器](src/art.js)按同样的顺序读取。两端共用[枚举表](src/schema.js)。

| 数据 | 编码 | 字节数 |
| --- | --- | ---: |
| 7 个车型预设 | 每车 72 位，车型按固定顺序隐含 | 63 |
| 37 种颜色 | 数量占 1 字节，每色 RGB 24 位 | 112 |
| 13 组轮组轮廓 | 每组 4 位点数，每点 11 位横坐标和 10 位纵坐标，末尾补齐 | 204 |
| 合计 | 未做 Base64 包装的原始位流 | 379 |

每辆车的轴距、车宽、车高和轮胎半径用毫米偏移量表示，分别占 11、10、10 和 8 位。轮毂、套件、前灯及车顶各占 2 位，拉花占 1 位，车色占 24 位。光泽度和金属度使用公共初始值。

379 字节仅覆盖这三类数据。几何函数、着色器、Three.js、界面、字形和许可文本也计入完整页面。构建时会报告各部分体积。内嵌的 Barlow Condensed 800 Italic 包含大写字母、数字及少量标点，见 [OFL](src/OFL.txt)。
