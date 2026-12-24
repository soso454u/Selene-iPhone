const { PLAYER, clip, threadKey } = require('./domain.cjs');
const { contactDeleted } = require('./conversations.cjs');
const { extraItems } = require('./extra-data.cjs');
const { replyJson } = require('./api.cjs');

const BROWSER_PROTOCOL = `你是虚构手机里的公开搜索引擎。根据用户搜索词和当前世界观公开信息，模拟生成“公开网页”的搜索结果。
红线：
1. 只能展示公开可见的资料、新闻报道、百科词条和网友讨论/谣言，绝不泄露角色的私聊内容、隐藏身份、内心独白或未公开秘密。
2. 所有人名、地点、机构必须遵循当前剧情和世界观，不要编造现实网站URL或电话号码。
3. 严格只返回 JSON 对象，不要输出 Markdown 围栏或解释：
{"encyclopedia":{"title":"词条名","subtitle":"一句话简介","summary":"100-220字公开介绍","facts":[{"label":"标签","value":"内容"}]},"forum":{"board":"如：同城吃瓜 / 校园贴吧 / 娱乐闲聊","title":"帖子标题","author":"楼主匿名ID","body":"楼主正文（80-220字）","replies":[{"floor":"1L","user":"网友A","text":"回复正文","likes":12},{"floor":"2L","user":"网友B","text":"回复正文","likes":5}]},"results":[{"title":"网页/资讯标题","site":"站点名","snippet":"摘要（40-90字）","content":"展开后的正文（120-280字）","time":"相对时间或留空"}],"related":["相关搜索词1","相关搜索词2","相关搜索词3"]}
其中 encyclopedia、forum 均可按搜索词性质自然留 null（比如纯八卦可无百科），但 results 至少给 2–3 条，forum 建议给 3–6 条有趣、口语化、立场不一的楼层回复。`;

function cleanBrowserQuery(raw) {
    return clip(String(raw || '').replace(/[\r\n\t]+/g, ' ').trim(), 80);
}

function parseBrowserResult(raw, query, rpTime = '') {
    const parsed = replyJson(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('搜索结果格式无效，未保存。');
    }
    const cleanText = (val, max) => typeof val === 'string' ? clip(val.trim(), max) : '';
    const enc = parsed.encyclopedia && typeof parsed.encyclopedia === 'object' && !Array.isArray(parsed.encyclopedia) ? {
        title: cleanText(parsed.encyclopedia.title, 80) || query,
        subtitle: cleanText(parsed.encyclopedia.subtitle, 100),
        summary: cleanText(parsed.encyclopedia.summary, 600),
        facts: Array.isArray(parsed.encyclopedia.facts)
            ? parsed.encyclopedia.facts.slice(0, 8).map(f => f && typeof f === 'object' ? { label: cleanText(f.label, 30), value: cleanText(f.value, 100) } : null).filter(f => f && f.label && f.value)
            : [],
    } : null;
    const forum = parsed.forum && typeof parsed.forum === 'object' && !Array.isArray(parsed.forum) ? {
        board: cleanText(parsed.forum.board, 40) || '综合讨论',
        title: cleanText(parsed.forum.title, 100),
        author: cleanText(parsed.forum.author, 40) || '匿名网友',
        body: cleanText(parsed.forum.body, 800),
        replies: Array.isArray(parsed.forum.replies)
            ? parsed.forum.replies.slice(0, 20).map((r, i) => r && typeof r === 'object' ? {
                floor: cleanText(r.floor, 12) || `${i + 1}L`,
                user: cleanText(r.user, 40) || `网友${i + 1}`,
                text: cleanText(r.text, 400),
                likes: Math.max(0, Math.min(999999, Math.floor(Number(r.likes) || 0))),
            } : null).filter(r => r && r.text)
            : [],
    } : null;
    const results = Array.isArray(parsed.results)
        ? parsed.results.slice(0, 10).map(r => r && typeof r === 'object' ? {
            title: cleanText(r.title, 100),
            site: cleanText(r.site, 50) || '公开资讯',
            snippet: cleanText(r.snippet, 300),
            content: cleanText(r.content, 1200),
            time: cleanText(r.time, 40),
        } : null).filter(r => r && r.title)
        : [];
    const related = Array.isArray(parsed.related)
        ? parsed.related.slice(0, 8).map(s => cleanText(s, 40)).filter(Boolean)
        : [];
    if (!enc?.summary && !forum?.title && !results.length) {
        throw new Error('未返回可读的搜索结果，请换个关键词再试。');
    }
    return {
        id: `bp:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
        query,
        createdAt: Date.now(),
        rpTime: cleanText(rpTime, 80),
        encyclopedia: enc?.summary ? enc : null,
        forum: forum && (forum.title || forum.body || forum.replies.length) ? forum : null,
        results,
        related,
    };
}

function browserSuggestions(state) {
    const out = [];
    const push = value => {
        const clean = cleanBrowserQuery(value);
        if (clean && !out.includes(clean)) out.push(clean);
    };
    for (const person of (state?.people || []).filter(p => p.id !== PLAYER && !contactDeleted(p, state?.prefs)).slice(0, 4)) {
        push(person.name);
    }
    if (state?.weather?.location) push(state.weather.location);
    try {
        const hot = extraItems(state?.prefs?.extra, 'hotsearch', state?.trail);
        for (const item of hot.slice(0, 3)) push(item.title || item.topic || '');
    } catch {}
    if (!out.length) ['近期热点', '同城探店', '校园八卦'].forEach(push);
    return out.slice(0, 8);
}

const BROWSER_VIEW = {
    browserView(state) {
        const history = Array.isArray(state?.prefs?.browserPages) ? state.prefs.browserPages : [];
        const active = this.browserPageId
            ? history.find(item => item.id === this.browserPageId) || (this.browserCurrent?.id === this.browserPageId ? this.browserCurrent : null)
            : null;
        this.browserTab ||= 'all';
        this.browserExpanded ||= new Set();

        const searchInput = this.input('search', this.browserDraft || active?.query || '', '搜索人物、地点、公司或八卦…');
        searchInput.className = 'br-address-input';
        searchInput.setAttribute('aria-label', '搜索词');
        searchInput.dataset.keep = 'browser-query';
        searchInput.oninput = () => { this.browserDraft = searchInput.value; };

        const submitSearch = async rawQuery => {
            const query = cleanBrowserQuery(rawQuery ?? searchInput.value);
            if (!query || this.browserLoading) return;
            this.browserDraft = query;
            const cached = history.find(item => item.query === query && !rawQuery?.force);
            if (cached && rawQuery?.force !== true && !this.browserForceRefresh) {
                this.browserPageId = cached.id;
                this.browserCurrent = cached;
                this.browserTab = 'all';
                this.render(this.state);
                return;
            }
            this.browserLoading = true;
            this.render(this.state);
            try {
                const page = await this.action('browserSearch', { query });
                if (page?.id) {
                    this.browserPageId = page.id;
                    this.browserCurrent = page;
                    this.browserTab = 'all';
                }
            } finally {
                this.browserLoading = false;
                if (this.visible && this.view === 'browser') this.render(this.state);
            }
        };

        const form = this.el('form', 'br-address-form',
            active ? this.iconButton('back', '返回搜索首页', () => {
                this.browserPageId = '';
                this.browserCurrent = null;
                this.browserDraft = '';
                this.render(this.state);
            }, 'br-back-btn') : null,
            this.el('div', 'br-address-pill',
                this.icon('browser'),
                searchInput,
                searchInput.value ? this.button('×', () => {
                    this.browserDraft = '';
                    searchInput.value = '';
                    searchInput.focus();
                }, 'br-clear-btn', '清空') : null
            ),
            this.button(this.browserLoading ? '搜索中' : '搜索', () => {}, 'br-go-btn')
        );
        form.lastElementChild.type = 'submit';
        form.lastElementChild.disabled = !!this.browserLoading;
        form.addEventListener('submit', event => {
            event.preventDefault();
            submitSearch(searchInput.value);
        });

        const topBar = this.el('div', 'br-topbar', form);

        if (this.browserLoading) {
            return this.el('div', 'screen br-screen', topBar,
                this.el('div', 'br-loading',
                    this.el('div', 'skeleton-hero skeleton-shimmer'),
                    this.el('div', 'skeleton-line w-80 skeleton-shimmer'),
                    this.el('div', 'skeleton-line w-60 skeleton-shimmer'),
                    this.small(`正在全网检索「${this.browserDraft || ''}」…`)
                )
            );
        }

        if (!active) {
            const suggestions = browserSuggestions(state);
            const suggestCard = this.el('section', 'br-section',
                this.el('div', 'br-section-head', this.el('strong', '', '猜你想搜')),
                this.el('div', 'br-chips', ...suggestions.map(term =>
                    this.button(term, () => submitSearch(term), 'br-chip')
                ))
            );
            const histSection = this.el('section', 'br-section',
                this.el('div', 'br-section-head',
                    this.el('strong', '', '最近搜索'),
                    history.length ? this.small(`${history.length} 条已缓存`) : null
                ),
                history.length
                    ? this.el('div', 'br-history-list', ...history.map(item =>
                        this.el('div', 'br-history-row',
                            this.button('', () => {
                                this.browserPageId = item.id;
                                this.browserCurrent = item;
                                this.browserDraft = item.query;
                                this.browserTab = 'all';
                                this.render(this.state);
                            }, 'br-history-open', `打开「${item.query}」搜索结果`),
                            this.iconButton('trash', '删除记录', () => {
                                this.action('browserDelete', { id: item.id });
                            }, 'br-history-del')
                        )
                    ))
                    : this.el('div', 'br-empty',
                        this.icon('browser'),
                        this.el('strong', '', '搜点剧情里的事'),
                        this.small('搜角色名字、学校、公司或城市传闻，会生成百科词条、论坛吃瓜帖和公开新闻。')
                    )
            );
            // Populate history open buttons
            histSection.querySelectorAll('.br-history-open').forEach((btn, i) => {
                const item = history[i];
                if (!item) return;
                btn.append(
                    this.el('strong', '', item.query),
                    this.el('small', '', item.encyclopedia?.subtitle || item.forum?.title || item.results?.[0]?.title || '已缓存结果')
                );
            });
            return this.el('div', 'screen br-screen', topBar,
                this.el('div', 'br-hero',
                    this.el('span', 'br-hero-icon', this.icon('browser')),
                    this.el('strong', '', '浏览器'),
                    this.small('只检索公开资料与网友传闻')
                ),
                suggestCard,
                histSection
            );
        }

        const tabs = [
            ['all', '全部'],
            ...(active.encyclopedia ? [['enc', '百科']] : []),
            ...(active.forum ? [['forum', '论坛热议']] : []),
            ...(active.results?.length ? [['news', '资讯']] : []),
        ];
        if (!tabs.some(([key]) => key === this.browserTab)) this.browserTab = 'all';
        const tabBar = this.el('div', 'br-tabs', ...tabs.map(([key, label]) =>
            this.button(label, () => { this.browserTab = key; this.render(this.state); }, `br-tab${this.browserTab === key ? ' is-active' : ''}`)
        ));

        const showEnc = active.encyclopedia && ['all', 'enc'].includes(this.browserTab);
        const showForum = active.forum && ['all', 'forum'].includes(this.browserTab);
        const showNews = active.results?.length && ['all', 'news'].includes(this.browserTab);

        const encCard = showEnc ? this.el('article', 'br-card br-enc-card',
            this.el('div', 'br-card-kicker', '公开百科'),
            this.el('h3', 'br-enc-title', active.encyclopedia.title),
            active.encyclopedia.subtitle ? this.el('p', 'br-enc-sub', active.encyclopedia.subtitle) : null,
            this.el('p', 'br-enc-body', active.encyclopedia.summary),
            active.encyclopedia.facts?.length ? this.el('div', 'br-facts', ...active.encyclopedia.facts.map(f =>
                this.el('div', 'br-fact', this.el('small', '', f.label), this.el('span', '', f.value))
            )) : null
        ) : null;

        const forumCard = showForum ? this.el('article', 'br-card br-forum-card',
            this.el('div', 'br-card-kicker', `讨论帖 · ${active.forum.board || '综合'}`),
            this.el('h3', 'br-forum-title', active.forum.title),
            this.el('small', 'br-forum-meta', `楼主：${active.forum.author || '匿名网友'}`),
            active.forum.body ? this.el('p', 'br-forum-body', active.forum.body) : null,
            active.forum.replies?.length ? this.el('div', 'br-replies', ...active.forum.replies.map(r =>
                this.el('div', 'br-reply',
                    this.el('div', 'br-reply-head',
                        this.el('span', 'br-floor', r.floor),
                        this.el('strong', '', r.user),
                        r.likes ? this.el('small', '', `赞 ${r.likes}`) : null
                    ),
                    this.el('p', '', r.text)
                )
            )) : null
        ) : null;

        const newsList = showNews ? this.el('div', 'br-news-list', ...active.results.map((item, idx) => {
            const key = `${active.id}:${idx}`;
            const expanded = this.browserExpanded.has(key);
            const card = this.el('article', `br-card br-news-card${expanded ? ' is-open' : ''}`,
                this.el('div', 'br-news-meta', this.el('span', '', item.site), item.time ? this.el('small', '', item.time) : null),
                this.button(item.title, () => {
                    if (this.browserExpanded.has(key)) this.browserExpanded.delete(key);
                    else this.browserExpanded.add(key);
                    this.render(this.state);
                }, 'br-news-title'),
                this.el('p', 'br-news-body', expanded && item.content ? item.content : item.snippet),
                item.content && item.content !== item.snippet
                    ? this.button(expanded ? '收起正文' : '展开全文', () => {
                        if (this.browserExpanded.has(key)) this.browserExpanded.delete(key);
                        else this.browserExpanded.add(key);
                        this.render(this.state);
                    }, 'link br-expand-btn')
                    : null
            );
            return card;
        })) : null;

        const related = active.related?.length ? this.el('section', 'br-section',
            this.el('div', 'br-section-head', this.el('strong', '', '相关搜索')),
            this.el('div', 'br-chips', ...active.related.map(term =>
                this.button(term, () => submitSearch(term), 'br-chip')
            ))
        ) : null;

        const footerActions = this.el('div', 'br-footer-actions',
            this.button('发给 TA', () => this.shareBrowserPage(state, active), 'primary'),
            this.button('带入故事', () => this.action('browserStageStory', { id: active.id, query: active.query }), 'outline'),
            this.button('重新检索', () => {
                this.browserForceRefresh = true;
                submitSearch(active.query).finally(() => { this.browserForceRefresh = false; });
            }, 'outline'),
            this.button('返回首页', () => {
                this.browserPageId = '';
                this.browserCurrent = null;
                this.browserDraft = '';
                this.render(this.state);
            }, 'outline')
        );

        return this.el('div', 'screen br-screen', topBar, tabBar, encCard, forumCard, newsList, related, footerActions);
    },

    shareBrowserPage(state, page) {
        const contacts = (state?.people || []).filter(person => person.id !== PLAYER && !contactDeleted(person, state?.prefs));
        const threads = (state?.threads || []).filter(thread => thread.members.includes(PLAYER));
        const choices = threads.map(thread => ({
            threadId: thread.id,
            actorId: thread.members.length === 2 ? thread.members.find(id => id !== PLAYER) || '' : '',
            label: thread.name,
        }));
        const existingIds = new Set(choices.map(item => item.threadId));
        for (const person of contacts) {
            const id = threadKey([PLAYER, person.id]);
            if (!existingIds.has(id)) {
                choices.push({ threadId: id, actorId: person.id, label: person.name });
                existingIds.add(id);
            }
        }
        if (!choices.length) {
            this.notice('先创建一位联系人的聊天，再分享网页链接。', true);
            return;
        }
        const target = this.select(choices.map(c => [c.threadId, c.label]), choices[0].threadId);
        const note = this.input('text', '', '附一句话（如：你看这个帖子是不是在说你？）');
        note.maxLength = 200;
        const summary = page.encyclopedia?.title || page.forum?.title || page.results?.[0]?.title || page.query;
        const send = this.button('发送链接卡片', async () => {
            send.disabled = true;
            const chosen = choices.find(c => c.threadId === target.value) || choices[0];
            try {
                const ok = await this.action('send', {
                    thread: chosen.threadId,
                    actor: chosen.actorId,
                    text: note.value.trim() || `搜到了「${page.query}」：${summary}`,
                    payload: {
                        components: [{
                            type: 'link',
                            text: summary,
                            fields: { title: summary, desc: page.encyclopedia?.subtitle || page.forum?.title || page.results?.[0]?.snippet || '', source: '浏览器搜索' },
                        }],
                    },
                });
                if (ok) {
                    this.closeDialog();
                    this.navigate('chat', chosen.threadId);
                }
            } finally { send.disabled = false; }
        }, 'primary');
        this.dialog('分享网页给 TA', this.el('div', 'form',
            this.el('label', 'field', '发送给', target),
            this.el('label', 'field', '附言', note),
            this.small(`卡片标题：${summary}`),
            send
        ));
    },
};

module.exports = { BROWSER_VIEW, BROWSER_PROTOCOL, parseBrowserResult, cleanBrowserQuery, browserSuggestions };
