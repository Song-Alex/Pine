/* 手冲方案的数据：喝法、冰、器具、磨豆机、分段方案。每项注明来源；查不到可靠来源的标“经验值/未核实”。
   调研记录见 tools/coffee/*.research.md。 */
window.PINE_BREWDATA = (() => {
  // ---------------------------------------------------------------- 冰（tools/coffee/ice.research.md）
  const ice = {
    // 冰密度 0.917 g/cm³、熔化潜热 334 J/g、水比热 4.18、冰比热 ≈2.0（−18~0℃ 平均）J/(g·K)、家用冰箱冷冻 −18℃
    // 来源：Engineering ToolBox《Ice – Thermal Properties》、FAO 冰的物性表、FDA 冷冻温度建议
    constants: { rho: 0.917, L: 334, cw: 4.18, ci: 2.0, freezer: -18 },
    types: [
      { id: 'cube30', name: '3 cm 方冰', shape: 'cube', a: 3, speed: '中' },          // 27 cm³ ≈ 24.8 g
      { id: 'cube25', name: '2.5 cm 方冰', shape: 'cube', a: 2.5, speed: '较快' },    // 15.6 cm³ ≈ 14.3 g
      { id: 'sphere', name: '冰球（6.35 cm）', shape: 'sphere', d: 6.35, speed: '慢' },  // 常见 2.5 英寸冰球模具 ≈ 122.9 g
      // 碎冰堆积密度差异很大（FAO：碎块冰约 0.67–0.71、片冰约 0.44 g/cm³），取中间值，建议直接称重
      { id: 'crushed', name: '碎冰', shape: 'bulk', bulk: 0.6, speed: '最快' },
    ],
  };
  // ---------------------------------------------------------------- 喝法
  // temp：原液倒到冰上时的温度（℃）。刚冲好的手冲原液温度没有找到可靠测量，热冲直落按 80℃ 估算（可在页面里改）
  const serves = [
    { id: 'hot', name: '热饮', iced: false, aroma: 0.5, desc: '常规热冲，趁热喝。香气最完整。' },
    { id: 'flash', name: '冰饮 · 直接滴在冰上', iced: true, temp: 80, hotRatio: 11, aroma: 0,
      desc: '日式冰手冲：分享壶里先放冰，咖啡边滴边降温，热水减少的部分由冰补上。',
      note: '冷的时候苦味和甜味感受下降、酸味强度不变，所以酸质相对更明显；香气释放在 40℃ 以下明显减弱（Green & Frankmann 1987；Steen 等 2017）。' },
    { id: 'server', name: '冰饮 · 冲好再倒入冰杯', iced: true, temp: 75, hotRatio: 11, aroma: 0,
      desc: '先正常滴到分享壶，滴完再倒进装冰的杯子。原液在壶里会先降一点温，冰化得比直落略少。',
      note: '和直落冰上一样按热冲浓缩、冰来稀释；倒入前在壶里停留越久，香气散失越多。' },
    { id: 'cool', name: '放凉后加冰', iced: true, temp: 25, hotRatio: 15, aroma: -1,
      desc: '冲好放到室温再加冰：冰几乎只用来降温、化得很少，所以热冲就按正常比例冲，不用做浓。',
      note: '室温放置期间香气物质持续变化、散失（Pérez-Martínez 等 2008 比较了 4℃ 与 25℃ 储存），放得越久越平。' },
    { id: 'fridge', name: '冷藏后加冰', iced: true, temp: 4, hotRatio: 15, aroma: -0.8,
      desc: '冲好密封冷藏，喝时加冰：冰基本不化，稀释很少，按正常比例冲。',
      note: '冷藏比室温放置更能延缓香气劣变（Pérez-Martínez 等 2008），但仍不如现冲现喝；尽量密封、当天喝完。' },
  ];
  // ---------------------------------------------------------------- 器具（tools/coffee/recipes.research.md 第 1 节；粒径区间取自咖啡知识库“研磨对照”）
  // flow：fast / medium / slow / immersion，只用来估算接触时间的方向；time：知识库或官方给出的总时间（秒）
  const drippers = [
    { id: 'v60', name: 'V60', method: 'v60', type: 'cone', flow: 'fast', microns: [400, 600], time: [135, 165], grind: '中细（白砂糖）',
      desc: '60° 锥形、单个大孔、螺旋肋：阻力主要来自粉层，研磨度是控制流速的主要手段。官方配方 15 g / 250 g、92–96℃，闷蒸约 30 秒后绕圈注到 250 g，约 2.5 分钟。',
      src: 'Hario UK 官方冲煮指南' },
    { id: 'kalita', name: 'Kalita 蛋糕杯', method: 'kalita', type: 'flat', flow: 'medium', microns: [600, 800], time: [150, 210], grind: '中（粗砂糖）',
      desc: '平底三孔、波浪滤纸：粉层容易均匀润湿，滤纸与杯壁接触少、不积水。官方网站没有文字配方，这里按知识库与平底杯常用参数。',
      src: 'Kalita 官方产品页（结构）；配方为第三方参考' },
    { id: 'origami-cone', name: 'Origami · 锥形滤纸', method: 'origami', type: 'cone', flow: 'fast', microns: [450, 650], time: [150, 210], grind: '中（略细）',
      desc: '20 道竖肋、滤纸不贴壁，流速快。官方：15 g / 250 g、91℃、中略细，5 × 50 g 每 30 秒一注；粉层厚，风味明亮、酸、复杂。',
      src: 'ORIGAMI 官方《How to choose filter》' },
    { id: 'origami-wave', name: 'Origami · 波浪滤纸', method: 'origami', type: 'flat', flow: 'medium', microns: [550, 750], time: [150, 200], grind: '中（略粗）', bodyAdj: 0.2,
      desc: '同一个滤杯换波浪滤纸：粉层薄、上下萃取更一致。官方：15 g、91℃、中略粗，60 / 90 / 90 每 30 秒一注；流动稳定，甜感与醇厚更多。',
      src: 'ORIGAMI 官方；Kurasu Kyoto 对比测试' },
    { id: 'clever', name: '聪明杯', method: 'clever', type: 'immersion', flow: 'immersion', microns: [800, 1000], time: [150, 180], grind: '中粗（海盐）', bodyAdj: 0.2,
      desc: '浸泡后放液：萃取几乎不受注水手法影响，主要看粉水比、研磨、浸泡时间和水温。常见做法浸泡约 2 分钟后放液。',
      src: '官网无冲煮参数；配方为第三方参考（Honest Coffee Guide）' },
    { id: 'switch', name: 'Hario Switch', method: 'v60', type: 'hybrid', flow: 'immersion', microns: [500, 700], time: [150, 210], grind: '中细',
      desc: 'V60 锥体加底部阀门：关阀浸泡、开阀滴滤，可以在同一杯里切换。Hario 配方（经 Kurasu 转述）：20 g / 240 ml，关阀一次注入，浸泡 2 分钟后开阀。',
      src: 'Hario 配方经 Kurasu Kyoto 转述' },
    { id: 'chemex', name: 'Chemex', method: 'chemex', type: 'cone', flow: 'slow', microns: [700, 1000], time: [240, 270], grind: '中粗',
      desc: '厚的 Bonded 滤纸，出品干净；敞口、排水慢，粉床容易降温。三层滤纸一侧对准出水嘴。官网没有文字配方，常见 30 g / 500 g、约 4–4.5 分钟（第三方）。',
      src: 'Chemex 官方（滤纸用法）；配方为第三方参考' },
    { id: 'melitta', name: 'Melitta 一孔', method: 'melitta', type: 'flat', flow: 'slow', microns: [600, 800], time: [150, 240], grind: '中',
      desc: '一孔梯形，兼具滴滤与浸泡性质。官方：每杯约 8 g 粉、140 cc 水；先用与粉等量的水闷 20–30 秒，然后一次注完，由单孔控制流速。',
      src: 'Melitta Japan 官方店《メリタ式おいしいコーヒーの淹れ方》' },
    { id: 'kono', name: 'Kono 名门', method: 'kono', type: 'cone', flow: 'slow', microns: [450, 650], time: [180, 240], grind: '中细',
      desc: '锥形、肋只到中部：上半部滤纸贴壁，比 V60 流速更慢更稳，对手法不敏感，风格公认柔和偏甜。官方配方未找到。',
      src: 'Kurasu Kyoto 介绍（第三方）' },
  ];
  // ---------------------------------------------------------------- 分段方案（recipes.research.md 第 2 节）
  // build(W 总热水, bloom, n 主注水段数) → 各主段水量；不给 build 的按 weights 分摊（闷蒸之外的水）
  // bright / sweet：对“酸·果香”“甜感”的方向修正（只用于有一手来源支持的方案：Kasuya 4:6 前两注规则）
  const split = (total, k) => Array.from({ length: k }, () => total / k);
  const kasuya = first => (W, bloom, n) => {
    // 4:6：总水量前 40% 分两注（第一注就是闷蒸），后 60% 分 1–3 注；这里第一注 = 闷蒸
    const f40 = W * 0.4, f2 = f40 - bloom, rest = W * 0.6;
    return [f2, ...split(rest, Math.max(1, n - 1))];
  };
  const presets = [
    { id: 'even', name: '均分', note: '闷蒸后每段水量相同，节奏最好掌握。段数越多，扰动和接触时间越多，萃取越高。' },
    { id: 'k46-sweet', name: '4:6 偏甜', fixedNs: [2, 3, 4], bloomX: 2.5, bloomSec: 45, gap: 45, build: kasuya(), sweet: 0.5, bright: -0.3,
      firstShare: 5 / 12, src: 'Kasuya 4:6（Philocoffea、Hario UK；2016 世界咖啡冲煮大赛冠军）',
      note: '粕谷哲 4:6：总水量前 40% 分两注调酸甜，第一注（闷蒸）少于第二注 → 更甜（冠军配方 50 / 70）；后 60% 分 1–3 注调浓淡，注数越多越浓。每注等上一注几乎滴完再注，研磨偏粗。' },
    { id: 'k46-bright', name: '4:6 偏亮', fixedNs: [2, 3, 4], bloomX: 3.5, bloomSec: 45, gap: 45, build: kasuya(), sweet: -0.3, bright: 0.5,
      firstShare: 7 / 12, src: 'Kasuya 4:6（Philocoffea、Hario UK）',
      note: '4:6 的另一种分法：第一注多于第二注 → 酸更明显、更亮（Hario UK：“More water = more acidity, less water = more sweetness”）。后 60% 的注数同样决定浓淡。' },
    { id: 'hoffmann', name: 'Hoffmann V60', only: ['v60', 'origami-cone', 'kono'], fixedN: 2, bloomX: 2, bloomSec: 45, gap: 30,
      build: (W, bloom) => [W * 0.6 - bloom, W * 0.4], src: 'James Hoffmann《Ultimate V60》（Hario USA 转载）',
      note: '闷蒸 2 倍粉重并摇匀，最多 45 秒；0:45 起 30 秒内注到总水量的 60%（满杯有助保温），再 30 秒注完；最后正反各搅一圈、轻摇使粉床变平，3:30 前滴完。水温越高越好（浅烘尤其）。' },
    { id: 'rao', name: 'Rao 两段', only: ['v60', 'origami-cone', 'kono', 'kalita'], fixedN: 2, bloomX: 3, bloomSec: 40, gap: 60,
      build: (W, bloom) => [W * 0.606 - bloom, W * 0.394], src: 'Scott Rao（Hario UK 访谈、个人博客）',
      note: 'Scott Rao：闷蒸用 3 倍粉重并用力转圈，等 40 秒；注到约 60%，滴掉约七成时注完，每次注完轻转一下。他反对多段注水：分段会让浆体降温，容易偏酸（个人经验，无实验数据）。' },
    { id: 'winton', name: 'Winton 五段', only: ['v60', 'origami-cone', 'kono'], fixedN: 4, bloomX: 3, bloomSec: 30, gap: 30,
      build: (W, bloom, n) => split(W - bloom, n), src: 'Matt Winton（2021 世界咖啡冲煮大赛冠军，第三方整理）',
      note: '总水量分成 5 次等量（20 g / 300 g 时每次 60 g，第一次兼闷蒸），约 30 秒一注或上一注快滴空时再注，不搅拌，约 3:30 结束。' },
    { id: 'hario', name: 'Hario 官方', only: ['v60', 'switch'], fixedN: 1, bloomX: 2, bloomSec: 30, gap: 30, src: 'Hario UK 官方冲煮指南',
      note: '闷蒸约 30 秒（注到粉层全部湿透即可），之后慢速绕圈一段注完，避开滤纸边缘，约 2.5 分钟。太淡就磨细，滴得太慢就磨粗。' },
    { id: 'origami-c', name: 'Origami 官方', only: ['origami-cone'], fixedN: 4, gap: 30, bloomSec: 30, bloomX: 0, build: (W, bloom, n) => split(W - bloom, n), equalFirst: true, src: 'ORIGAMI 官方',
      note: '官方锥形滤纸配方：总水量 5 等分（15 g / 250 g 时每次 50 g），每 30 秒一注；前三注绕小圈，后两注在中心轻注。' },
    { id: 'origami-w', name: 'Origami 官方', only: ['origami-wave'], fixedN: 2, gap: 30, bloomSec: 30, bloomX: 0, shares: [0.25, 0.375, 0.375], src: 'ORIGAMI 官方',
      note: '官方波浪滤纸配方：60 / 90 / 90（第一注兼闷蒸），每 30 秒一注；前两注大范围，第三注在中心轻注。' },
    { id: 'melitta', name: 'Melitta 官方', only: ['melitta'], fixedN: 1, bloomX: 1, bloomSec: 25, gap: 25, src: 'Melitta Japan 官方',
      note: '先注与粉等量的热水闷 20–30 秒，然后把全部水量一次均匀注入，由单孔控制流速。' },
    { id: 'immersion', name: '浸泡 2 分钟', only: ['clever', 'switch'], fixedN: 1, bloomX: 0, bloomSec: 0, gap: 0, immersion: 120, src: 'Hario Switch 配方（经 Kurasu 转述）；聪明杯常见做法',
      note: '关阀（聪明杯放在桌上）一次注入全部热水，浸泡约 2 分钟后放液。浸泡阶段萃取几乎不受手法影响。' },
    { id: 'kurasu-iced', name: '冰手冲三段', serves: ['flash', 'server'], fixedN: 2, bloomSec: 30, gap: 35, shares: [40 / 150, 60 / 150, 50 / 150], src: 'Kurasu Kyoto 冰手冲配方',
      note: 'Kurasu Kyoto 的冰手冲：热水 150 g 分 40 / 60 / 50 三注（第一注后搅 2–3 下），分享壶预先放 70 g 冰（约占总液量 32%），约 2:10 完成；确认壶里的冰全化了再倒到新冰上。' },
  ];
  // 冷饮的感受变化（ice.research.md 第 4 节）：苦与甜的感受随舌头变冷下降，酸的强度基本不变，所以酸相对更突出；40℃ 以下香气释放明显减弱
  const coldNote = '冷的时候苦味和甜味的感受下降、酸的强度基本不变，所以酸相对更突出；40℃ 以下香气释放明显减弱（Green & Frankmann 1987；Steen 等 2017）。冰化开主要降低浓度（TDS），不改变萃取率。';
  // ---------------------------------------------------------------- 磨豆机（tools/coffee/grinders.research.md）
  // 设置一律存成“从零点起算的格数”（数字越大越粗）；fmt 决定怎么显示成机器上的读数。
  // ranges.pourover：手冲参考区间；byDripper / byRoast：官方按器具或烘焙度给的值。lvl：数据等级，界面上照写
  // 注意：厂商标的“每格微米数”是刀盘的轴向位移，不等于粉粒变化，不能拿来换算粒径（CoffeeGeek、Honest Coffee Guide）
  const grinders = [
    { id: 'tm-c5esp', name: '泰摩 栗子 C5 ESP', brand: '泰摩', max: 150, ranges: null, lvl: '刻度体系未能确认',
      note: '查到的官方规格都是 C5 ESP Pro（每圈 10 个数字 × 5 格 = 50 格）。如果你的调节盘也是这样，请改选“C5 ESP Pro”；否则这里不给参考区间，按你自己的记录推荐（同一型号个体零点也会差 ±2 格）。' },
    { id: 'tm-c5esp-pro', name: '泰摩 栗子 C5 ESP Pro', brand: '泰摩', fmt: 'rnc', perRot: 50, perNum: 5, max: 150, ranges: { pourover: [75, 100] }, lvl: '官方（经零售商转载）',
      note: '读数“圈.数字.格”：手冲 1.5.0–2.0.0，意式 0.5.0–1.2.0，法压 2.0.0–2.4.0；顺时针更细。官方说明同型号 ±2 格属正常。' },
    { id: 'tm-c5pro', name: '泰摩 栗子 C5 Pro', brand: '泰摩', max: 48, ranges: { pourover: [10, 14] }, lvl: '官方（经零售商转载）', note: '每圈 48 格；手冲 10–14 格，意式 5–8 格。' },
    { id: 'tm-c3esp', name: '泰摩 C3 ESP / ESP Pro', brand: '泰摩', fmt: 'rot', perRot: 30, max: 90, ranges: { pourover: [42, 60] }, lvl: '官方（经零售商转载）', note: '每圈 30 格；手冲 1.4–2.0 圈（ESP Pro），意式 0.8–1.1 圈。' },
    { id: 'tm-c3s', name: '泰摩 C3S / C3S Pro', brand: '泰摩', max: 36, ranges: { pourover: [13, 16] }, lvl: '官方（经零售商转载）', note: '每圈 12 格；手冲 13–16 格，意式 7–8 格。' },
    { id: 'tm-c2', name: '泰摩 C2', brand: '泰摩', max: 36, ranges: { pourover: [18, 24] }, lvl: '第三方手册镜像，低可信', note: '内调；手冲 18–24 格只见于第三方手册镜像，请以自己的记录为准。' },
    { id: 'tm-xlite', name: '泰摩 栗子 X Lite', brand: '泰摩', max: 36, step: 0.5, ranges: { pourover: [13, 16] }, rec: 15, lvl: '官方（泰摩说明书）', note: '外调、半格设计；手冲 13–16 格，推荐 15。' },
    { id: '1z-kultra', name: '1Zpresso K-Ultra', brand: '1Zpresso', fmt: 'dec10', max: 150, ranges: { pourover: [80, 90] }, lvl: '官方（官方图表目测，±半个数字）', note: '外调，每圈 10 个数字 × 10 格；手冲 8.0–9.0，意式 3.0–4.5。' },
    { id: '1z-kplus', name: '1Zpresso K-Plus / K-Pro / K-Max', brand: '1Zpresso', fmt: 'dec10', max: 135, ranges: { pourover: [80, 90] }, lvl: '官方（官方图表目测）', note: '外调，每圈 9 个数字 × 10 格；手冲 8.0–9.0。' },
    { id: '1z-zp6', name: '1Zpresso ZP6 Special', brand: '1Zpresso', fmt: 'dec10', max: 90, ranges: { pourover: [40, 50] }, lvl: '官方（官方图表目测）', note: '手冲专用；手冲 4.0–5.0。' },
    { id: '1z-jmax', name: '1Zpresso J-Max', brand: '1Zpresso', max: 450, ranges: { pourover: [240, 300] }, lvl: '官方（官方图表目测）', note: '每圈 90 格；手冲 240–300 格，意式 90–150 格。' },
    { id: '1z-q2', name: '1Zpresso Q2', brand: '1Zpresso', fmt: 'rn', perRot: 30, perNum: 3, max: 120, ranges: { pourover: [54, 96] }, lvl: '官方（官方图表目测）', note: '内调，每圈 10 个数字 × 3 格；手冲 1.8–3.2 圈。' },
    { id: '1z-xpro', name: '1Zpresso X-Pro / X-Ultra', brand: '1Zpresso', max: 240, ranges: { pourover: [120, 160] }, lvl: '官方（官方图表目测）', note: '每圈 60 格；手冲 120–160 格，意式 40–70 格。' },
    { id: 'comandante', name: 'Comandante C40', brand: 'Comandante', max: 45, ranges: { pourover: [18, 35] }, lvl: '官方 FAQ', note: '从零点数格；手冲 18–35 格（官方范围很宽），意式 7–13 格。' },
    { id: 'kg-k6', name: 'KINGrinder K6', brand: 'KINGrinder', max: 180, ranges: { pourover: [80, 100] }, lvl: '官方（两份官方文件不一致）', note: '每圈 60 格；说明书写手冲 80–100 格、意式 40–60 格，官网图只分粗细等级。' },
    { id: 'kg-k4', name: 'KINGrinder K4', brand: 'KINGrinder', max: 180, ranges: { pourover: [80, 100] }, lvl: '官方', note: '每圈 60 格；手冲 80–100 格，意式 50–60 格。' },
    { id: 'kg-p2', name: 'KINGrinder P2', brand: 'KINGrinder', max: 90, ranges: { pourover: [30, 60] }, lvl: '官方（只分粗细等级）', note: '官网：中细 30–40、中 45–60（没有对应到冲煮方式）。' },
    { id: 'hario-mss1', name: 'Hario 陶瓷 Slim MSS-1', brand: 'Hario', max: 20, ranges: { pourover: [9, 11] }, rec: 10, lvl: '官方 FAQ', note: '官方：中细约 10 格。' },
    { id: 'baratza-encore', name: 'Baratza Encore', brand: 'Baratza', min: 1, max: 40, ranges: { pourover: [15, 20] }, byDripper: { v60: 15, 'origami-cone': 15, kono: 15, chemex: 20 }, lvl: '官方说明书', note: '1–40 档；说明书：V60 15、Chemex 20、意式 8。' },
    { id: 'baratza-encore-esp', name: 'Baratza Encore ESP', brand: 'Baratza', min: 1, max: 40, ranges: { pourover: [25, 30] }, byDripper: { v60: 25, 'origami-cone': 25, kono: 25, chemex: 30 }, lvl: '官方说明书', note: '1–20 为意式微调档；说明书：V60 25、Chemex 30、意式 15。' },
    { id: 'fellow-ode2', name: 'Fellow Ode Gen 2', brand: 'Fellow', min: 1, max: 11, step: 1 / 3, ranges: { pourover: [4, 8] }, lvl: '官方（Fellow 指南，经零售商托管）', note: '1–11（共 31 档）；手冲 4–8，不支持意式。' },
    { id: 'fellow-opus2', name: 'Fellow Opus 2', brand: 'Fellow', min: 0, max: 10, step: 0.25, ranges: { pourover: [5, 9] }, lvl: '官方（Fellow 图表，经零售商托管）', note: '0–10 加内圈微调；手冲 5–9，意式 0–2。' },
    { id: 'wilfa-uniform', name: 'Wilfa Uniform', brand: 'Wilfa', min: 1, max: 41, ranges: { pourover: [14, 28] }, lvl: '官方说明书', note: '41 档；手冲 14–28，意式 3–7（起点 5）。' },
    { id: 'df64', name: 'DF64（64mm 平刀）', brand: 'DF', min: 0, max: 90, ranges: { pourover: [50, 80] }, byRoast: { light: [50, 60], mlight: [55, 65], medium: [60, 70], mdark: [65, 75], dark: [70, 80] }, lvl: '官方（DF Grinders 图表）', note: '无级；官方图表按烘焙度给手冲：浅 50–60、中 60–70、深 70–80；意式 5–30。' },
    { id: 'custom', name: '其他 / 自定义', brand: '', min: 0, max: 100, ranges: null, lvl: '无资料', note: '没有这台机器的可靠资料：按你自己的读数记录，冲几杯后会按“流速正常、评分高”的记录推荐。' },
  ];
  return {
    ice, serves, drippers, grinders, presets,
    icedGrindNote: '多数烘焙商冰手冲会比热冲磨细一点（热水少、接触时间短），也有人用同样的研磨；没有找到给出具体幅度的权威来源，所以这里不自动调整，先用热冲的刻度，看流速再改。',
    // 冰饮没有权威的浓度目标：按热饮金杯 1.15–1.35% 作参考（SCA，经转载核实）
    tdsIced: [1.15, 1.35],
    // “冰占 30–40%”没有一手来源；唯一一手案例（Kurasu Kyoto）冰约占总液量 32%，这里按“约三分之一”推荐
    icedRec: { share: [0.3, 0.36], why: '常见做法是冰约占总液量的三分之一（Kurasu Kyoto 冰手冲配方约 32%）；“30–40%”的说法没有找到权威来源' },
    coldNote,
    // 烘焙度 × 水温：Kasuya 4:6（Philocoffea，一手）浅 93、中 88、深 83℃
    kasuyaTemp: { light: 93, mlight: 91, medium: 88, mdark: 86, dark: 83 },
  };
})();
