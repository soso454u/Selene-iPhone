# 星盘上的人如何选择

这是一套桌游行为设计。以下资料提供设计思路，游戏中的参数、权重和阈值由项目自行设定，不能用来评估现实人物。角色卡和玩家没有心理测评分数。

## 从事件到下一步

1. **每席只保留自己的看法。** 看见公开结果、自己收到的提议和别人说过的话，最多保留八条。对他人的意图只能推测。谁刚帮我牵制了对手，谁打破了暂时的默契，可能改变我下次关注的对象。这里借鉴了[心智理论对他人信念与欲望的区分](https://pmc.ncbi.nlm.nih.gov/articles/PMC13013853/)。任何席位都不能读另一个角色的情绪变量、私有目标或查验结果。
2. **同一件事可以有不同分量。** 本地 NPC 开局产生一组连续倾向，分别影响探索、审慎、亲和、表达、反应和竞争。维度化设计参考 [Soto 与 John 的人格层级研究](https://pubmed.ncbi.nlm.nih.gov/27055049/)。这六个数是游戏参数。受到针对时，压力取决于结果、过往信任和敏感程度。旁观者会考虑被针对者和自己的关系。先前的紧张可以消退，关系记忆则留待后续事件修正。参考 [Mischel 与 Shoda 的认知情感系统](https://pubmed.ncbi.nlm.nih.gov/7740090/)和 [Scherer 的情绪评价过程](https://acousticslab.org/RECA293/293Files/293Downloads/Scherer2001_AppraisalEmotion.pdf)。
3. **可做的事不止一种。** 先由规则视图列出合法行动，再考虑当下压力、保护资源、挑战强者、好奇、信任、对方造成的压力和自己此前行动的反馈。临时合作提高避开盟友的倾向，背约则会迅速降低信任。对自己揭印的判断与亲密度分开。动机设计借鉴 [Ryan 与 Deci 关于自主、能力和关系需求的讨论](https://pubmed.ncbi.nlm.nih.gov/11392867/)，权衡方式参考[多准则决策分析](https://www.gov.uk/government/publications/green-book-supplementary-guidance-use-of-multi-criteria-decision-analysis/use-of-multi-criteria-decision-analysis-in-options-appraisal-of-economic-cases)。
4. **允许选一个已经满意的行动。** 根据当前关注对象和习惯先看部分选项，达到个人接受阈值就可以停下。否则取自身综合评价最高的选项。机会和压力会改变这个阈值。参考[有限理性与满意化](https://plato.stanford.edu/entries/bounded-rationality/)。不以给玩家让路为目标，也不靠随机抛弃合法选择制造失误。反馈只在本局更新，没有训练模型。
5. **发言不等于行动。** 模型根据自己看到的事实、个人经历和当下目标选一个编号，允许沉默。它可以提出暂时合作、向第三席挑战，也能留下短期打算和续行偏好。响应来自私有查验时，只承认合法行动，放弃所有附带文字。模型不接触规则随机源。独立角色、有限视角、自然表达、情绪影响和群像并行的设计吸收了用户提供的「人间月下」相关原则，运行时不加载该写作预设。

## 可复核的位置

- `mini-games-pack/shared/roulette-minds.js` 记录观察、更新关系、计算选项和决定是否开口。
- `roulette-players.js` 构造可选编号、当前席资料和解析器，`roulette-table.js` 管请求上限、视角交接、行动提交与公开记录。
- `src/roulette-preset.cjs` 将人物原则与返回协议分开。角色卡及正文由 `src/main.cjs` 仅为当前请求组装。后续可在这里接入游戏预设管理。
- `test/demon-roulette-table.test.cjs` 固定可见状态，分别改变隐藏构成、收到的提议和先前关系，验证哪些输入应当影响决策。
