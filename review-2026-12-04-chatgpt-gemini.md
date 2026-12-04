# Typesetter's Jam — ChatGPT + Gemini 截图评审（2026-12-04 09:31/09:34 SGT）
Round 1 截止：2026-12-04 11:46 SGT。两场均在 Windows B Chrome 新对话完成，只评审、未改文件。

- ChatGPT：https://chatgpt.com/c/6b121780-9ba4-83ec-85d5-a4fbb6f7625e （标题“Typesetter's Jam — 截图专项评审”）
- Gemini：https://gemini.google.com/app/1ee6a9cc902df4cd

## 共同结论
- 两处已知问题均已修好：结算图 HUD 与弹窗同为 293（236+25+32）；指针不再压 JAM 字。
- 没有 P0、没有单张截图算术错误。ChatGPT 模拟评分 76.9/100，结论 CONDITIONAL PASS（有条件通过）。
- 两家一致的头号问题：4 张裁判图全是 MORNING，TARGET 全是 150，看不出早/中/晚三版的日程弧线，无法证明后续版次存在、难度有递进。

## 两家都指出的问题
1. 日程弧线缺失（头号）：无 AFTERNOON/EVENING 实机图，无 DAY COMPLETE 全天结算。
2. PRESS JAMS 三个实心黑点：开局 0% 就三个实心点，易误读为“已卡 3 次”。改空心或改标签。
3. 跨图压力不一致：连击图 30% + PRIDE +14% = 44%，封面图却是 42%（2 个点偏差）。
4. 接近卡纸图张力不足：88% + JAM 的 +10% = 98%，其实不会爆，与“one more hard print and she blows”文案对不上。
5. TARGET 150 含义不明：186 分已满格仍不结束（要填满 5 行），150 是过关线还是三星线没说；三星标准也没写。
6. 计分公式不透明：字母面值之和与预览分对不上（如 JAM 字母 8+1+3=12，预览 36；PRIDE 字母和 8，2× 却给 80），界面无公式说明。

## ChatGPT 专有（P1-01，核心机制歧义）
- 顶部规则写“A letter that matches the row above in the same column scores 2×”，读起来像“匹配的单个字母得双倍”，实际是整个单词得双倍；PRIDE 有 P、R 两个匹配字母，裁判无法判断 1 个匹配就够还是要 2 个、3 个以上有无额外奖励。最值得核查的规则问题。
- 其余：报纸不像真报纸（5/5 后仍大片空白）；SHARED TYPE 缺直观视觉关联（右侧报纸用比例字体，“same column”无清晰空间结构）；4 张缩略图过于相似；封面建议换成连击图（图 2 机制表达更强）；压力表缺预计压力（88% 时 PRINT JAM→98%、FEED→93%、COOL DOWN→58% 的策略博弈没表现出来）；第一眼印象偏向“复古报纸皮的 Scrabble”（基础拼词创新 5.5/10，主题 9.0、SHARED TYPE 8.0、压力管理 8.0）。
- ChatGPT 优先改单：1) 图 4 改全天 DAY COMPLETE 结算（很高）；2) 图 3 改 EVENING 后期高压（很高）；3) 强化 SHARED TYPE 上下行匹配视觉（很高）；4) 明确 SHARED TYPE 双倍计分规则（高）；5) 压力表显示打印后预计压力（高）；6) 丰富右侧报纸排版（高）；7) 换封面（中高）；8) 明确卡纸圆点/三星/目标分数（中）；9) 核查跨图压力（中）。

## Gemini 专有
- 区分度评价很高：维多利亚排字主题、配色统一、三栏动线清晰，第一眼能认出来；建议补一张晚版或卡纸瞬间截图。
- 目标达标后进度条无打勾/变色反馈。

## 可行性（2026-12-04 09:35 核实）
- 截图是 `game/js/main.js` 的 ?demo= 系统（cover/combo/nearjam/finished），用真实引擎打真实单词，确定性摆拍；`test/play.mjs` 重拍全部 5 张。
- 游戏已有 3 版（MORNING/AFTERNOON/EVENING，editions.js）与 won 状态（engine.js:214-216，完成末版后 status='won'）；加 evening 高压 demo 与 day-complete demo 可行，需在 main.js 加两个 demo 函数并更新 play.mjs 截图列表。
- 圆点是一行改动（render.js:179，`●`→`○` 表示未卡纸）。
- 注意：提交后还要留评分时间，别卡 11:46 才交；硬线：10:45 没验完就交当时已验好的版本，11:00 前必须提交。

## 待 Lyu 定
- 改完再交（加晚版＋全天结算图＋小修，10:45 硬线）/ 只做小修再交 / 先交这一版拿第 1 轮反馈、第 2 轮（12-05 19:53）再改。

## 执行记录（2026-12-04 ~10:00，Lyu 已拍板“改完再交”）
改动文件：`game/js/main.js`、`game/js/render.js`、`game/index.html`、`test/play.mjs`。玩法未动，旧 demo（nearjam/finished）保留未删。

1. **新增 ?demo=evening（晚版高压图）**：main.js 加 `playToEvening()`（早上 5 行＋中午 6 行真实打通，切到晚版）+ `demoEvening()`。晚版 5 行已印（PRESS/PRIDE/TYPE/PRINT/INKED）、压力 88%（晚版红区自 75% 起）、排字架放 EXTRA：5 字母晚版增压 4+2×5+3=17，88+17=105>100——“再印就要炸”这次是真的。断言验过：EVENING EDITION、5/7 行、88%、EXTRA、gain 17。
2. **新增 ?demo=daycomplete（全天结算图）**：`demoDaycomplete()` 真实打通三版（早上 5 行、中午 6 行、晚版 7 行；晚版第 5 行后用一次 COOL DOWN 降压 30 以免第 6 行卡纸），末版完成后 nextEdition → status='won'，弹窗“ALL THREE EDITIONS PRINTED!”，9 星（★★★ ★★★ ★★★）、Final score 1059 pts、18 词、Best word PAPER (90 pts)、Jams 0。断言验过：status won、HUD 1059 = 弹窗 1059 pts、18 词、3 版星。
3. **小修**：(a) PRESS JAMS 未卡纸圆点 ●→○（render.js:179，已卡纸仍为 ✖；index.html 初始值同步改 ○○○）；(b) HOW TO PLAY 规则句改为“If any letter matches the row above in the same column, the whole word scores 2× SHARED TYPE.”——已按 engine.js preview() 核实：sharedCols 长度 ≥1 即整词 ×2，与旧文案“单个字母得 2×”的歧义消除。
4. **42/44 结论**：根因是摆拍压力为手动设定值、不是引擎累计值。引擎增压公式 gainFor(len, bonus)=4+2×len+bonus：早上 5 字母词 +14。连击 demo 印 PRESS 后手动设 30%，PRIDE 预览 +14（引擎算的）→ 印完应为 44%，而封面 demo 手动设的是 42%——差的 2 个点是摆拍值笔误，不是引擎 bug。已把封面 demo 的 _debugSetPressure(42) 改为 44；finished demo 的 68% 是引擎真实累计（14+14+12+14+14），未动。
5. **play.mjs**：裁判截图列表改为 cover、combo、evening、daycomplete；P0 守护断言（finished demo HUD=弹窗 293）原样保留并通过；新增 evening/daycomplete 断言（见上）。
6. **新截图 SHA-256（前 8 位）**：shot-cover.png cee27b93（44%＋空心点＋新文案）、shot-combo.png b58327dc（空心点＋新文案）、shot-evening.png 7b2212b9（新）、shot-daycomplete.png bb476d6c（新）、shot-start.png 88be4213（空心点＋新文案）。旧图 shot-finished.png 0d97668e、shot-nearjam.png 064fdc92 未变（demo 保留、未重拍）。
7. **验证**：`node test/play.mjs` 全过（29/29，含新断言；P0 守护 293=293、cover HUD 115 均通过）；`node test/stress.mjs` 10 种子全胜、无报错。逐张读图核对：晚版 EVENING/88%/JAM WARNING/指针不压 JAM 字/EXTRA +17；全天结算 1059=HUD/9 星/18 词；封面 44%/空心点/新文案。未提交——提交由主助手另行处理。
