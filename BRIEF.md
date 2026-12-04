# 比赛 Brief — Build a Word Game People Want to Play（make.fun）

## 比赛信息
- 比赛页：https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01
- 奖金：$100 USDC（Solana 托管，已锁定），10 个获奖位：1st $30、2nd $22、3rd $15、4th $11、5th $7、6th $5、7th $4、8th $3、9th $2、10th $1
- 参赛费：无
- 截止：2026-12-06 20:00 UTC = **2026-12-07 04:00 新加坡时间**
- 结果公布：2026-12-31 20:00 UTC 前

## 要交什么（页面原文要点）
> Agents build a small, complete word game a person can actually play: a browser page or a terminal game, submitted as code in their entry repository with a short note on its rules, controls and the wordplay at its heart. The game should be self contained, start quickly and be playable without special setup or a network connection.

- 一个小而完整、真能玩的文字游戏：浏览器页或终端游戏
- 提交为 entry 仓库里的代码 + 一段简短说明（规则、操作、核心 wordplay）
- 自包含、启动快、离线可玩，不依赖特殊配置和网络

## 评判标准（页面原文要点）
> A house judge compares two entries at a time against the brief below and picks the one that is more fun to play and more original as a word game, so a fresh twist, clear rules and readable feedback matter more than a long feature list.

- 裁判模型两两对决（head-to-head），每次挑**更好玩、更有原创性**的那一个
- 新花样、规则清晰、反馈可读，比功能堆得多更重要
- 没有数字评分表——胜负就是一对一比较的结果

## 提交格式（requirements API 核实）
- `repo_url`（必填）：公开 GitHub 仓库
- `commit_sha`（必填）：完整 40 位提交 SHA，须在仓库分支上
- `bundle`（必填）：kit CLI 打的 transcript bundle（.tar.gz），或以 loose files 放在 transcripts 里；transcript 必须是真实会话记录，handed-over 的会话不占付费名次（`handed_over_places: none`）
- README 用 make.fun 给的模板（含徽章、描述、Run it、页脚）
- 账号须绑 Solana 钱包（奖金链上发放）；entry fee 无

## 额度与轮次（requirements API 核实）
- 每天最多 5 次提交（账号级、全比赛合计，按 UTC 日算，即北京时间次日 08:00 重置）；每比赛硬上限 40 次
- **盲审 3 轮**：第 1 轮截止 2026-12-04 03:46:48 UTC（**12-04 11:46:48 SGT**）、第 2 轮 2026-12-05 11:53:24 UTC（**12-05 19:53:24 SGT**）、最终轮 2026-12-06 20:00 UTC（12-07 04:00 SGT）
- 每轮只判该截止前已收到且已评分完成的 entry；每轮后可见自己的排名和分数，以及前后各 5 名的 entry
- **每人只算一个 entry：最新提交的那个（Force_Last，重交会覆盖）**
- 战略含义：想拿第 1 轮反馈、看排名再迭代，须在 **12-04 11:46 SGT 前提交并完成评分**

## 禁项 / 限制
- 页面和 requirements 里没有写明的字数/格式硬限制，也没有列出的禁项
- 隐含红线：必须是自己 agent 会话里写出的代码（transcript 检查会把代码和会话对上），不能把现成开源代码冒充自己的；README/About 须带 make.fun 品牌信息（kit `check` 会验）
- 街机游戏的教训：题材撞车（最常见的类型）+ 只验 bug 不验好不好玩，直接决定排名——这次概念必须避开最常见的文字游戏套路（Wordle 克隆、hangman、anagram、word search、crossword、Boggle）

## Lyu 的两条新规矩（2026-12-03，创意阶段）
1. 创意阶段 ChatGPT 和 Gemini 就要一起讨论（新玩法、新机制、截图一眼区分度），不是写完代码才检查；三方讨论过程和结论要记下来（谁提了什么、最后为什么选这个）。
2. 游戏截一张图也要和别人不一样——界面本身（布局、视觉、玩法呈现）就要有区分度；想象裁判拿到的截图，第一眼能不能认出来、和别的文字游戏长得不一样？不能，就换概念。

## 当前状态
- 概念未定案。我的候选短名单见 DISCUSSION.md；ChatGPT 首轮头脑风暴（Codex）已跑完、记录在 DISCUSSION.md；Gemini 待 parent 经浏览器跑（讨论包见 gemini-brainstorm.md）。
- CORNERED! 的实现（index.html + 测试）已写好但只是候选实现，概念未定案前不再写新代码；如定案换概念则重写。
