# FORMA · 程序化汽车展厅

在浏览器里生成、挑选和调整交通车。所有车辆均由本地代码实时建模。无需服务器、图片下载或模型文件。

## 制作记录

- [美术文档](docs/ART.html)（[Markdown](docs/ART.md)） · 用实车照片校准机位和轮廓，检查曲面反光、灯组和远景细节。
- [性能优化文档](docs/OPTIMIZATION.html)（[Markdown](docs/OPTIMIZATION.md)） · 按车型列出三档面数，拆解百车开销，复现 GPU 压测。

## 试玩

双击项目根目录的 `index.html`，用新版 Chrome 或 Edge 打开。可单独复制这个文件到其他电脑离线运行。默认进入百车路口。地址后加 `#100` 进入同一路口，`#studio` 进入单车展厅，`#silver` 进入银车亮棚。

原来的 `src/index.html` 会自动跳转到根目录。开发时修改 `src/page.html.in` 模板并运行 `npm run build`，根目录和 `dist` 下的两个独立网页会同步更新。

- 拖动旋转，滚轮或双指缩放。双击画面或按 H 隐藏界面，Esc 返回。
- 单车展厅中用左右方向键切车。数字键 1–8 依次切到正前、斜前、侧面、斜后、正后、另一侧斜后、另一侧正侧和高位斜前。911 按 9 或 0 查看斜前方或正面的大灯特写，也可在地址后加 `#headlight` 直达。可从[911 斜前](index.html#porsche-2)或[Supra 斜前](index.html#coupe-2)直接打开隐藏界面的照片对照机位，末尾数字可换为 1–8，按 Esc 恢复界面。选择自由混搭、复古街景、街头运动或户外越野，每批七辆。换批会替换当前调整。
- 在「调整造型」中改变光泽度、金属度、车身比例、套件、轮毂和前灯。「原厂参数」恢复这款车的基准造型。「还原这辆车」恢复本批生成时的设置。
- 暗棚强调漆层高光和地面倒影，亮棚方便观察银色车身的明暗变化。切换光照保留视角，点恢复视角可回到该场景的起始机位。

## 百车路口

- 首批用固定种子生成，七款车型各有 14 或 15 辆，车型与车漆的组合不重复。每辆车还可有不同的车顶色和拉花。「换一批」会更新配色、拉花和车辆顺序。切换精度保留同一批车。
- [十字路口](src/intersection.js)在加载后自动通车。每个方向有四条直行车道。左上角显示东西和南北两个方向的灯色、剩余秒数和累计通过辆次。车尾离开中心区后计一次，同一辆车可以重复计数。
- [信号灯](src/signals.js)和[车辆运动](src/traffic.js)共用 60 Hz 模拟时钟。东西、南北交替放行，每组绿灯 9 秒、黄灯 2.5 秒、全红清空 2.5 秒，每周期 28 秒。车辆会跟车、制动和依次起步，驶出 70 米路段后从上游循环进入。车轮按行驶距离和轮胎半径旋转。当前测试只包含直行，不含转弯、变道、行人或碰撞物理。
- 点「暂停」和「继续」控制车流。「路口特写」可近看红绿灯和车辆。滚轮调整远近，拖动旋转，右键拖动平移。点击底部的回转箭头恢复全景。
- 「镜头高度」在 6–180 米间调节透视相机。默认离地 92 米，点「路口特写」降至 42 米。暂停时仍可调节高度并观察细节变化。
- 默认采用[自动 LOD](src/lot.js)。按相机与车身中心的空间距离分档。靠近时，80 米内切换到中精度，30 米内切换到高精度。远离时，分别在 34 米和 88 米退档，避免车辆在分界线附近来回跳变。下拉框也能固定同一档精度。
- 滑杆旁的高、中、低统计覆盖所有 100 辆车。「入镜」显示包围球与相机视锥相交的车辆数，包含画面边缘部分可见及被遮挡的车。视野外的车保持模拟，跳过车身和接触阴影的绘制。
- 「开始压测」保留当前机位，从相同车流状态开始测量 60 秒。每约半秒更新帧率和帧间隔，停止后暂停车流并显示全程平均值。点击停止、暂停或切走标签页可提前结束。暂停时按需绘制。
- 底栏显示实际绘图缓冲区尺寸、每帧提交的三角形与绘制调用，包含地面和阴影。帧间隔来自浏览器动画回调，受刷新率限制，不能直接推算 GPU 占用。
- [低精度](src/simplify.js)精简轮组、内饰和密集曲面，车窗用深色不透明材质。中精度使用展厅预览网格，全精度使用单车展厅的完整几何。三档均保留环境反光、清漆和接触阴影，省去单车暗棚的镜像渲染。测量包含跟车计算、车辆和车轮实例变换、灯色切换以及整个路口的渲染。
- [实例化](src/instances.js)按车型合并使用相同材质的零件，再为每辆车设置位置、车漆、车顶色和拉花。每档生成七组网格，合计 21 组。进入路口时预先生成并缓存，升降镜头时复用，离开路口时释放。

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

本地开发使用 Node.js 22 和 npm。

```sh
npm ci
npm run build
npm test
npm run test:browser
npm run test:performance
```

`npm run test:performance` 在 1920 × 1080 的 Chrome 视口下测试自动 LOD 在 92、42、6 米的表现，并以固定全精度 92 米作为对照。每组预热后采样 28 秒，记录实际提交帧、三角形、绘制调用和静止期绘制次数。浏览器允许时会查询 GPU 计时器。NVIDIA 设备可选在 PowerShell 使用 `$env:LOT_GPU='nvidia'` 后运行，额外记录 0 号显卡整卡的频率、占用与功耗。结果保存在 `output/playwright/performance.json`，全景与特写截图为同目录的 `overview.png` 和 `intersection.png`。

浏览器检查会重新构建，用已安装的 Chrome 断网打开两个入口，检查百车换批、压测启停、暂停时的 LOD 升降、移动端布局、七辆车前后视角、调色、改装还原和批量生成。测试拦截外链跳转，将截图写入 `output/playwright`。使用 Edge 时将环境变量 `BROWSER_CHANNEL` 设为 `msedge`。打开手机尺寸的网页时，调整面板会暂时替换车库。

## 造型和渲染

- [公共建模工具](src/car.js)提供材质、曲面、线条和几何部件。[轿跑和跑车](src/sport.js)、[旅行车和掀背车](src/touring.js)、[轿车](src/sedan.js)、[皮卡和越野车](src/utility.js)分别定义轮廓与外饰。轮拱裁掉下缘，车门缝、车灯和进气口使用车身表面坐标定位。玻璃与座椅用于外部观察，未制作完整驾驶舱。
- [轮组](src/wheels.js)旋转截面生成轮胎和轮圈，将单根轮辐径向复制并合并。同规格的轮组共享几何和材质，911 前后轮圈尺寸分别设置。
- [展厅](src/studio.js)用几何灯板生成环境反射。车漆用清漆层和视角相关的反射高光。暗棚通过镜像相机生成低分辨率地面倒影，地面接触阴影按车底和轮胎位置估算。静止时按需绘制，缩略图复用同一个 WebGL 上下文。
- [批量生成](src/fleet.js)从每个风格的调色板无放回取色，按车型调整尺寸、轮组、车顶、前灯和套件。

## 资源预算

[可读配方](src/recipes.js)只在构建或源码测试时使用。[打包器](src/pack.js)以高位优先写入位流，[浏览器解码器](src/art.js)按同样的顺序读取。两端共用[枚举表](src/schema.js)。

| 数据 | 编码 | 字节数 |
| --- | --- | ---: |
| 7 个车型预设 | 每车 72 位，车型按固定顺序隐含 | 63 |
| 37 种颜色 | 数量占 1 字节，每色 RGB 24 位 | 112 |
| 13 组轮组轮廓 | 每组 4 位点数，每点 11 位横坐标和 10 位纵坐标，末尾补齐 | 204 |
| 合计 | 未做 Base64 包装的原始位流 | 379 |

每辆车的轴距、车宽、车高和轮胎半径用毫米偏移量表示，分别占 11、10、10 和 8 位。轮毂、套件、前灯及车顶各占 2 位，拉花占 1 位，车色占 24 位。光泽度和金属度使用公共初始值。

379 字节仅覆盖这三类数据。几何函数、着色器、Three.js、界面、字形和许可文本也计入完整页面。构建时会报告各部分体积。内嵌的 Barlow Condensed 800 Italic 包含大写字母、数字及少量标点，见 [OFL](src/OFL.txt)。
