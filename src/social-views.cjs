const { postLikes } = require('./social-counts.cjs');
const { PLAYER, digest, active } = require('./domain.cjs');
const { PLATFORMS, SocialIndex, xHandle, xSideStory } = require('./media.cjs');
const { postSyncEnabled } = require('./sync.cjs');
const { photoSource, visualUrl } = require('./photos.cjs');
const { wallpaperSource } = require('./wallpapers.cjs');
const { extraItems } = require('./extra-data.cjs');
const { extraAction } = require('./extra-apps.cjs');
const { stageButton } = require('./life-apps.cjs');

const SOCIAL_VIEWS = {
    resetSocialFilter(platform) {
        this.feedTabs.delete(platform);
        if (platform === 'x') {
            this.xSearch = '';
            this.xSearchOpen = false;
            this.xExpanded?.clear();
        }
    },

    bindSocialPullRefresh(container, state, getScrollTop) {
        if (!container?.addEventListener) return container;
        const indicator = this.el('div', 'social-pull-refresh', this.icon('spark'), this.el('span', '', '下拉刷新新动态'));
        indicator.hidden = true;
        container.prepend(indicator);
        let pull = null;
        container.addEventListener('pointerdown', event => {
            if (event.button !== 0 || event.isPrimary === false) return;
            if (event.target.closest('button,input,textarea,select,a,details,.douyin-visual-track')) return;
            if (getScrollTop() > 2) return;
            pull = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
        });
        container.addEventListener('pointermove', event => {
            if (pull?.id !== event.pointerId) return;
            const scale = this.displayScale || 1;
            const dy = (event.clientY - pull.y) / scale;
            const dx = Math.abs((event.clientX - pull.x) / scale);
            if (!pull.active) {
                if (getScrollTop() > 2 || dy < -4 || dx > 14 && dx > dy) { pull = null; return; }
                if (dy < 16) return;
                pull.active = true;
            }
            const reach = Math.max(0, Math.min(64, dy));
            indicator.hidden = false;
            indicator.style.height = `${Math.min(42, reach * 0.72)}px`;
            indicator.classList.toggle('ready', dy >= 48);
            indicator.lastElementChild.textContent = dy >= 48 ? '松手刷出新动态' : '下拉刷新新动态';
        });
        const finish = event => {
            if (pull?.id !== event.pointerId) return;
            const dy = (event.clientY - pull.y) / (this.displayScale || 1);
            const active = pull.active;
            pull = null;
            indicator.hidden = true;
            indicator.style.removeProperty('height');
            indicator.classList.remove('ready');
            if (event.type === 'pointerup' && active && dy >= 48) this.postEditor(state, true);
        };
        for (const type of ['pointerup', 'pointercancel']) container.addEventListener(type, finish);
        return container;
    },

    socialIndex(state) {
        // Refresh publishes a new rows array; local tab changes reuse it.
        if (!this.socialIndexes) this.socialIndexes = new WeakMap();
        if (!this.socialIndexes.has(state.rows)) this.socialIndexes.set(state.rows, new SocialIndex(state.rows));
        return this.socialIndexes.get(state.rows);
    },

    socialCount(state, post, kind) {
        if (kind === 'like') {
            const index = this.socialIndex(state);
            const reactions = index.reactions(post,kind);
            const likes = postLikes(post.payload,reactions).count;
            const recent = index.related(post,'comment').reduce((n,row)=>Math.max(n,Number(row.payload?.simulatedLikes)||0),0);
            return recent ? Math.max(likes,recent+reactions.length) : likes;
        }
        const label = { comment: '评论', collect: '收藏', share: '分享', repost: '转发' }[kind];
        const known = post.payload?.counts?.find?.(item => item?.kind === label)?.text;
        if (kind === 'comment') {
            const actual = this.socialIndex(state).related(post, 'comment').length;
            if (actual && (post.payload?.visibility === 'public' && post.origin === 'phone' || Number(known ?? post.payload?.commentCount) < actual)) return actual;
        }
        if (known != null) return known;
        if (kind === 'comment' && /^\d+$/.test(post.payload?.commentCount ?? '')) return post.payload.commentCount;
        if (post.origin === 'tavern' && post.payload?.raw != null) return undefined;
        return kind === 'comment' ? this.socialInfo(state, post).replies.length : this.socialIndex(state).reactions(post, kind).length;
    },

    socialScreenDetails(post) {
        const payload = post.payload;
        if (!payload?.raw) return null;
        const counts = Array.isArray(payload.counts) ? payload.counts.filter(row => row && row.kind !== '点赞') : [];
        if (post.thread === 'weibo') counts.sort((a, b) => ['转发', '评论', '点赞'].indexOf(a.kind) - ['转发', '评论', '点赞'].indexOf(b.kind));
        return this.el('div', 'social-known-details',
            payload.repost ? this.el('div', 'social-known-repost', payload.repostName ? this.el('strong', '', payload.repostName) : null, this.el('p', 'post-text', payload.repost)) : null,
            payload.location ? this.small(payload.location) : null,
            counts.length ? this.small(counts.map(item => `${item.kind} ${item.text}`).join(' · ')) : null,
            postLikes(payload).names.length ? this.el('p', 'social-known-likes', `赞：${payload.likes}`) : null);
    },

    socialInfo(state, post) {
        const replies = this.socialIndex(state).related(post, 'comment').reverse();
        return { replies, person: { ...(state.people.find(person => person.id === post.speakerId) || { name: post.speaker }), ...(post.payload?.avatar ? { avatar: post.payload.avatar } : {}) },
            title: post.payload?.title || post.text.split('\n')[0].slice(0, 60), time: post.rpTime || post.payload?.postedAt || '时间未注明',
            topic: String(post.payload?.community || post.payload?.tags || '综合讨论').split(/[,，#\s]+/).find(Boolean) || '综合讨论',
            likes: this.socialCount(state, post, 'like'), has: kind => this.socialIndex(state).reactions(post, kind).some(row => row.speakerId === PLAYER) };
    },

    socialMedia(state, post) {
        const media = post.payload?.media || [];
        if (!media.length) return null;
        const grid = this.el('div', 'post-media-grid'); grid.dataset.count = String(media.length);
        for (const [index, part] of media.entries()) {
            const saved = state.albumRows?.find(row => row.sourceId === post.id && row.index === index && row.generated);
            const photo = { sourceId: post.id, index, ownerId: post.speakerId, title: post.payload?.title, description: part.text || post.text, prompt: part.fields?.prompt, url: photoSource(saved?.url || visualUrl(part)) };
            const tile = this.bindPhotoGesture(this.button('', () => {}, 'post-media-tile', '单击查看，双击生图'), photo);
            if (photo.url) { const image = this.el('img'); image.src = photo.url; image.alt = part.text || '帖子配图'; image.loading = 'lazy'; tile.append(image); }
            else tile.append(this.icon(part.type === 's-video' ? 'video' : 'photo'), this.el('span', '', part.text || '暂无画面描述'), this.el('small', '', part.type === 's-video' ? '视频画面 · 点按查看' : '画面描述 · 单击查看'));
            grid.append(tile);
        }
        return grid;
    },

    async updateSocial(post, kind, enabled) {
        const opened = this.pop;
        const top = opened?.querySelector('.social-detail-scroll')?.scrollTop || 0;
        const ok = await this.action(kind, { id: post.id, ...(typeof enabled === 'boolean' ? { enabled } : {}) });
        if (ok && this.pop === opened && opened?.querySelector('.social-detail')) {
            this.socialDetail(this.state, this.state.rows.find(row => row.id === post.id) || post);
            this.pop.querySelector('.social-detail-scroll').scrollTop = top;
        }
        return ok;
    },

    postSyncPanel(state, post, update) {
        if (!active(post, state.trail)) return this.small('已保留在本聊天。原剧情已变化，本帖和新互动不会自动带进正文');
        const enabledFor = current => postSyncEnabled(post, this.settings, current?.prefs);
        const enabled = enabledFor(state);
        const toggle = this.input('checkbox', enabled); toggle.setAttribute('aria-label', '正文同步'); toggle.setAttribute('role', 'switch');
        const status = this.el('small', 'post-sync-status', enabled ? '已开启' : '已关闭');
        const hint = this.el('small', 'post-sync-hint', enabled ? '本帖和评论会带进正文' : '本帖和评论不会带进正文');
        const historical = (state.rows || []).some(row => (row.id === post.id || row.target === post.id || post.reference && row.target === post.reference) && state.trail?.byEvent.has(row.id));
        toggle.onchange = async () => {
            toggle.disabled = true;
            try { await update(toggle.checked); }
            finally { toggle.checked = enabledFor(this.state || state); toggle.disabled = false; status.textContent = toggle.checked ? '已开启' : '已关闭'; hint.textContent = toggle.checked ? '本帖和评论会带进正文' : '本帖和评论不会带进正文'; }
        };
        return this.el('details', 'post-sync-panel',this.el('summary','post-sync-summary',`正文联动 · ${enabled?'已开启':'已关闭'}`),
            this.el('label', 'field switch post-sync-toggle', this.el('span', 'post-sync-title', this.icon('sync'), '正文同步'), this.el('span', 'post-sync-control', status, toggle)),
            hint, post.thread === 'x' ? this.small('关闭时只留在 X 里当番外，开启后本帖和评论会带进正文。') : null, historical ? this.el('small', 'post-sync-hint', '本帖或互动已经写进正文，关闭也不会删掉。') : null,
            this.el('div', 'post-sync-meta', this.el('small', 'post-sync-audience', `可见：${post.payload?.visibility === 'public' ? '公开 · 包括陌生网友' : post.audienceNames.join('、')}`),
                this.el('details', 'post-sync-help', this.el('summary', '', '说明'), this.el('div', 'post-sync-content',
                    this.small('开启：下次在酒馆发消息时带上本帖和评论。关闭：以后不再带。已经写进正文的不会删除；收藏只有你自己能看到。'),
                    post.origin === 'tavern' ? this.small('正文里已有的帖子不会重复带，只同步手机里的新互动。') : null,
                    this.settings.sync !== 'auto' ? this.small('什么时候带进正文，按设置 → 正文同步里的选项来。') : null))));
    },

    socialPostMenu(state, post) {
        const info = this.socialInfo(state, post);
        const apply = async (kind, enabled) => {
            const opened = this.pop;
            if (!(await this.updateSocial(post, kind, enabled))) return;
            if (this.pop === opened) {
                if (opened?.querySelector('.social-detail')) opened.querySelector('.note-inline-layer')?.remove(); else this.closeDialog();
            }
        };
        const body = this.el('div', 'form',
            post.thread==='moments' ? this.generateCommentsButton(post) : null,
            this.regeneratePostImages(post), this.button(info.has('follow') ? '取消关注作者' : '关注作者', () => apply('follow'), 'outline'),
            this.button(info.has('collect') ? '取消收藏' : '收藏这篇帖子', () => apply('collect'), 'outline'),
            this.postSyncPanel(state, post, enabled => apply('toggleSync', enabled)), this.button('转发给角色 / 群聊', () => this.forwardEditor(this.state, post), 'outline'), this.button('删除帖子', () => this.deleteSocial(post), 'outline danger'));
        if (this.pop?.querySelector('.social-detail')) this.noteSheet('帖子操作', body); else this.dialog('帖子操作', body);
    },

    socialMetric(icon, title, text, run, active = false) {
        const button = this.button('', run, `post-metric ${active ? 'active' : ''}`, title);
        button.append(this.icon(icon)); if (text !== undefined) button.append(this.el('span', '', String(text)));
        if (icon === 'heart' || icon === 'bookmark') button.setAttribute('aria-pressed', String(active)); return button;
    },

    discussionFeed(state, platform) {
        const forum = platform === 'forum';
        const tab = this.feedTabs.get(platform) || 'all';
        const all = state.rows.filter(row => row.kind === 'post');
        const posts = all.filter(post => { const info = this.socialInfo(state, post); return tab === 'mine' ? post.speakerId === PLAYER : tab === 'saved' ? info.has('collect') : tab === 'following' ? info.has('follow') : true; });
        const list = this.el('div', forum ? 'forum-post-list' : 'weibo-post-list');
        for (const post of posts) {
            const info = this.socialInfo(state, post);
            const card = this.el('article', forum ? 'forum-post-card' : 'weibo-post-card'); card.dataset.search = `${info.title} ${post.text} ${post.speaker} ${post.payload?.tags || ''}`;
            const header = this.el('div', 'discussion-author', this.avatar(info.person), this.el('div', 'discussion-author-info', this.el('strong', '', post.speaker), this.el('small', '', info.time)),
                forum ? this.el('span', 'forum-topic', info.topic) : null, this.iconButton('more', '帖子更多操作', () => this.socialPostMenu(this.state, post)));
            const open = this.button('', () => this.socialDetail(this.state, post), 'discussion-open', `打开帖子：${info.title}`);
            if (forum || post.payload?.title) open.append(this.el('h2', '', info.title));
            open.append(this.el('p', forum ? 'forum-excerpt' : 'weibo-text', post.text));
            card.append(header, open);
            if (!forum) { if (post.payload?.tags) card.append(this.el('p', 'weibo-tags', post.payload.tags)); const media = this.socialMedia(state, post); if (media) card.append(media); }
            const actions = this.el('div', 'discussion-actions',
                this.socialMetric('share', '分享帖子', '转发', () => this.forwardEditor(this.state, post)),
                this.socialMetric('messages', forum ? '查看帖子回复' : '查看微博评论', info.replies.length ? `${info.replies.length} ${forum ? '回复' : '评论'}` : forum ? '回复' : '评论', () => this.socialDetail(this.state, post, true)),
                this.socialMetric('heart', '点赞帖子', info.likes, () => this.updateSocial(post, 'like'), info.has('like')));
            if (forum) actions.prepend(this.el('small', 'forum-attachment-count', post.payload?.media?.length ? `${post.payload.media.length} 张配图` : '文字帖'));
            const details = this.socialScreenDetails(post); if (details) card.append(details);
            card.append(actions);
            if (!forum && info.replies.length) card.append(this.button(`${info.replies[0].speaker}：${info.replies[0].text}`, () => this.socialDetail(this.state, post, true), 'weibo-comment-preview'));
            list.append(card);
        }
        if (!posts.length) list.append(this.el('div', 'discussion-empty', this.icon(platform), this.el('strong', '', tab === 'saved' ? '还没有收藏的帖子' : tab === 'following' ? '关注感兴趣的作者' : tab === 'mine' ? '这里是你发布的帖子' : '还没有帖子，来聊个话题吧')));
        if (state.next) list.append(this.button('载入更早的帖子', () => this.action('more'), 'outline discussion-load'));
        const hotItems = !forum ? extraItems(state.prefs?.extra, 'hotsearch', state.trail) : [];
        const tabs = this.el('div', 'discussion-tabs', ...[['all', forum ? '最新' : '广场'], ...(!forum ? [['hotsearch', '热搜'], ['following', '关注']] : []), ['mine', '我的'], ['saved', '收藏']].map(([value, title]) => this.button(title, () => { this.feedTabs.set(platform, value); this.render(this.state); }, value === tab ? 'active' : '')));
        const search = this.input('search', '', forum ? '搜索话题、帖子或作者' : '搜索博文或作者'); search.className = 'search'; search.setAttribute('aria-label', '搜索当前应用内容');
        search.oninput = () => { const query = search.value.trim().toLowerCase(); for (const card of list.children) if (card.dataset.search) card.hidden = !card.dataset.search.toLowerCase().includes(query); };
        if (!forum && tab === 'hotsearch') {
            const hotList = this.el('div', 'hotsearch-list weibo-hot-panel');
            if (!this.settings.extraApps) {
                hotList.append(this.el('div', 'card weibo-hot-enable',
                    this.el('strong', '', '启用热搜编辑与生成'),
                    this.small('开启后可一键刷新剧情热搜、新增词条，并在微博内带话题讨论。'),
                    this.button('一键开启', () => this.action('settings', { extraApps: true }), 'primary')));
            } else {
                const openAdd = () => {
                    const title = this.input('text', '', '热搜词条标题');
                    const badge = this.select([['爆', '爆'], ['热', '热'], ['新', '新'], ['沸', '沸'], ['', '无角标']], '热');
                    const heat = this.input('text', '186万', '热度值，如 248万');
                    const summary = this.el('textarea'); summary.rows = 2; summary.placeholder = '简短事件梗概';
                    const comment = this.input('text', '', '可选：一条路人热评');
                    this.dialog('新增热搜词条', this.el('div', 'form', title, badge, heat, summary, comment), async () => {
                        if (!title.value.trim()) return;
                        const next = [{ id: this.host.crypto.randomUUID(), title: title.value.trim(), badge: badge.value, heat: heat.value.trim() || '120万', summary: summary.value.trim(), comments: comment.value.trim() ? [{ nickname: '吃瓜群众', text: comment.value.trim() }] : [], rpTime: state.rpTime || '' }, ...hotItems];
                        await extraAction(this, state, 'saveHotsearch', { items: next });
                    });
                };
                hotList.append(this.el('div', 'actions weibo-hot-actions',
                    this.button('一键刷新热搜', () => this.batchPhoneEditor(this.state, ['hotsearch']), 'outline'),
                    this.button('新增词条', openAdd, 'primary')));
            }
            hotItems.slice(0, 10).forEach((item, index) => {
                const rank = index + 1;
                const badgeClass = item.badge === '爆' ? 'boom' : item.badge === '新' ? 'new' : item.badge === '沸' ? 'boil' : 'hot';
                hotList.append(this.el('details', 'hotsearch-item',
                    this.el('summary', 'hotsearch-head',
                        this.el('span', `hotsearch-rank${rank <= 3 ? ` top-${rank}` : ''}`, String(rank)),
                        this.el('span', 'hotsearch-title', item.title),
                        item.badge ? this.el('span', `hotsearch-badge ${badgeClass}`, item.badge) : null,
                        this.el('small', 'hotsearch-heat', item.heat || '')),
                    this.el('div', 'hotsearch-body',
                        item.summary ? this.el('p', 'hotsearch-summary', item.summary) : null,
                        ...(item.comments || []).map(c => this.el('div', 'hotsearch-comment', this.el('strong', '', `${c.nickname}：`), this.el('span', '', c.text))),
                        this.el('div', 'hotsearch-foot',
                            this.button('搜微博', () => {
                                this.feedTabs.set('weibo', 'all');
                                this.weiboInitialSearch = item.title;
                                this.render(this.state);
                            }, 'link'),
                            this.button('带话题发博', () => this.postEditor(this.state, false, `#${item.title}#`), 'link'),
                            stageButton(this, state, 'hotsearch', item.id),
                            this.settings.extraApps ? this.button('移除', () => extraAction(this, state, 'saveHotsearch', { items: hotItems.filter(entry => entry.id !== item.id) }), 'link danger') : null))));
            });
            if (!hotItems.length) hotList.append(this.el('p', 'empty', '暂无热搜词条，可点上方刷新或新增。'));
            return this.el('div', `screen discussion-screen ${platform}-screen`,
                this.el('div', 'discussion-toolbar', tabs, this.iconButton('spark', '生成角色动态', () => this.postEditor(state, true)), this.iconButton('edit', '发布动态', () => this.postEditor(state))),
                hotList);
        }
        const ticker = !forum && tab === 'all' && hotItems.length
            ? this.button('', () => { this.feedTabs.set('weibo', 'hotsearch'); this.render(this.state); }, 'weibo-hot-ticker', '查看微博热搜榜')
            : null;
        if (ticker) ticker.append(this.el('span', 'hotsearch-badge hot', '热搜'), this.el('strong', '', `1. ${hotItems[0].title}`), this.el('small', '', hotItems[0].heat || `${hotItems.length} 条`));
        if (!forum && this.weiboInitialSearch) {
            search.value = this.weiboInitialSearch;
            this.weiboInitialSearch = '';
            search.oninput();
        }
        const screen = this.el('div', `screen discussion-screen ${platform}-screen`,
            forum ? this.el('div', 'forum-banner', this.el('span', 'forum-banner-icon', this.icon('forum')), this.el('div', '', this.el('strong', '', '话题广场'), this.el('small', '', '有话题，就有回响'))) : null,
            this.el('div', 'discussion-toolbar', tabs, this.iconButton('spark', '生成角色动态', () => this.postEditor(state, true)), this.iconButton('edit', '发布动态', () => this.postEditor(state))),
            ticker,
            this.el('label', 'discussion-search', this.icon('search'), search), list);
        return this.bindSocialPullRefresh(screen, state, () => this.content?.scrollTop || 0);
    },

    generateCommentsButton(post) {
        const button = this.button('AI 生成评论', async () => {
            const opened = this.pop;
            button.disabled = true;
            try {
                if (await this.action('generateComments', { id: post.id }) && this.pop === opened) {
                    if (post.thread === 'moments' || post.thread === 'x') this.closeDialog();
                    else this.socialDetail(this.state, this.state.rows.find(row => row.id === post.id) || post, true);
                }
            } finally { button.disabled = false; }
        }, 'link generate-comments', '为原帖补充模拟评论（调用当前平台 API）');
        button.prepend(this.icon('spark')); return button;
    },

    socialReplies(state, post, onlyAuthor = false) {
        const info = this.socialInfo(state, post);
        const list = this.el('div', 'social-replies-list');
        for (const [index, row] of info.replies.entries()) {
            const author = row.speakerId === post.speakerId || row.speaker === post.speaker;
            if (onlyAuthor && !author) continue;
            const person = state.people.find(person => person.id === row.speakerId) || { name: row.speaker };
            const head = this.el('div', 'social-reply-head', this.el('strong', '', row.speaker), author ? this.el('span', 'author-badge', post.thread === 'forum' ? '楼主' : '作者') : null,
                this.el('small', '', post.thread === 'forum' ? `#${index + 1}` : row.rpTime || ''));
            list.append(this.el('article', 'social-reply', this.avatar(person), this.el('div', 'social-reply-content', head,
                row.quote && row.quote !== post.text ? this.el('div', 'comment-quote', row.quote) : null, this.el('p', '', row.text),
                this.el('div', 'social-reply-bottom', this.el('small', '', post.thread === 'forum' ? row.rpTime || '' : ''), this.button('回复', () => this.commentEditor(post, row.text), 'link'),
                    row.origin === 'phone' ? this.iconButton('more', '楼层回复操作', () => this.deleteSocial(row, post)) : null))));
        }
        if (!list.children.length) list.append(this.el('p', 'discussion-empty-replies', onlyAuthor ? '楼主还没有追加回复' : '还没有回复，来说两句'));
        return list;
    },

    socialDetail(state, post, focusReplies = false) {
        if (post.thread === 'redbook') {
            this.noteDetail(state, post);
            if (focusReplies) { const scroll = this.pop.querySelector('.note-detail-scroll'); scroll.scrollTop += (this.pop.querySelector('.note-comments').getBoundingClientRect().top - scroll.getBoundingClientRect().top) / (this.displayScale || 1); }
            return;
        }
        if (!['forum', 'weibo', 'douyin'].includes(post.thread)) return this.socialPreview(post);
        const info = this.socialInfo(state, post); const forum = post.thread === 'forum'; const douyin = post.thread === 'douyin';
        const title = forum ? '帖子详情' : douyin ? (this.socialCount(state, post, 'comment') != null ? `${this.socialCount(state, post, 'comment')} 条评论` : '评论') : '微博正文';
        const header = this.el('div', 'social-detail-head', this.iconButton('back', `返回${PLATFORMS[post.thread]}`, () => this.closeDialog()), this.el('strong', '', title), this.iconButton('more', '帖子更多操作', () => this.socialPostMenu(this.state, post)));
        const body = this.el('div', 'social-detail-scroll');
        if (douyin) body.append(this.el('div', 'douyin-thread-preview', this.el('strong', '', `@${post.speaker}`), this.el('p', '', post.text)));
        else {
            const main = this.el('article', 'discussion-main-post', forum ? this.el('span', 'forum-topic', info.topic) : null,
                forum || post.payload?.title ? this.el('h1', 'discussion-title', info.title) : null,
                this.el('div', 'discussion-author', this.avatar(info.person), this.el('div', 'discussion-author-info', this.el('strong', '', post.speaker), this.el('small', '', info.time)), forum ? this.el('span', 'author-badge', '楼主 · 主楼') : null),
                post.payload?.title===post.text||forum&&!post.payload?.title&&info.title===post.text ? null : this.el('p', 'discussion-body-text', post.text), this.socialMedia(state, post), post.payload?.tags ? this.el('p', 'discussion-tags', post.payload.tags) : null);
            body.append(main);
        }
        const details = this.socialScreenDetails(post); if (details) body.append(details);
        body.append(this.postSyncPanel(state, post, enabled => this.updateSocial(post, 'toggleSync', enabled)));
        this.forumAuthorOnly ||= new Set(); const onlyAuthor = forum && this.forumAuthorOnly.has(post.id);
        const replyHead = this.el('div', 'social-replies-heading', this.el('strong', '', this.socialCount(state, post, 'comment') != null ? `${this.socialCount(state, post, 'comment')} 条${forum ? '回复' : '评论'}` : `已展示 ${info.replies.length} 条评论`), forum ? this.button(onlyAuthor ? '查看全部' : '只看楼主', () => {
            if (onlyAuthor) this.forumAuthorOnly.delete(post.id); else this.forumAuthorOnly.add(post.id); this.socialDetail(this.state, post, true);
        }, 'link') : null, this.generateCommentsButton(post));
        const replies = this.el('section', 'social-detail-replies', replyHead, this.socialReplies(state, post, onlyAuthor)); body.append(replies);
        const footer = this.el('div', 'social-detail-footer', this.button(forum ? '回帖，参与讨论…' : '说点什么…', () => this.commentEditor(post), 'social-reply-prompt'),
            this.socialMetric('heart', '点赞帖子', info.likes, () => this.updateSocial(post, 'like'), info.has('like')),
            this.socialMetric('bookmark', '收藏帖子', undefined, () => this.updateSocial(post, 'collect'), info.has('collect')),
            this.socialMetric('share', '分享帖子', undefined, () => this.forwardEditor(this.state, post)));
        this.dialog(title, this.el('div', `social-detail ${post.thread}-detail`, header, body, footer));
        this.pop.classList.add('social-detail-dialog'); if (douyin) this.pop.classList.add('douyin-comments-dialog');
        this.pop.dataset.postId = post.id;
        if (focusReplies) body.scrollTop += (replies.getBoundingClientRect().top - body.getBoundingClientRect().top) / (this.displayScale || 1);
    },

    douyinFeed(state) {
        const tab = this.feedTabs.get('douyin') || 'all';
        const reels = this.el('div', 'douyin-reels');
        const posts = state.rows.filter(row => row.kind === 'post' && (tab === 'mine' ? row.speakerId === PLAYER : tab === 'saved' ? this.socialInfo(state, row).has('collect') : tab === 'following' ? this.socialInfo(state, row).has('follow') : true));
        for (const post of posts) {
            const info = this.socialInfo(state, post); const media = post.payload?.media?.length ? post.payload.media : post.payload?.raw ? [] : [{ type: 's-video', text: post.payload?.title || post.text }];
            const track = this.el('div', 'douyin-visual-track');
            const gallery = [];
            for (const [index, part] of media.entries()) {
                const saved = state.albumRows?.find(row => row.sourceId === post.id && row.index === index && row.generated);
                const photo = { sourceId: post.id, index, ownerId: post.speakerId, title: post.payload?.title, description: part.text || post.text, prompt: part.fields?.prompt, url: photoSource(saved?.url || visualUrl(part)) };
                gallery.push(photo);
                const visual = this.el('div','douyin-visual');
                if (photo.url) { const image = this.el('img'); image.src = photo.url; image.alt = part.text || '画面'; image.loading = 'lazy'; visual.append(image); }
                else visual.append(this.icon(part.type === 's-video' ? 'video' : 'photo'), this.el('span', '', part.text || '暂无画面描述'));
                track.append(visual);
            }
            const currentIndex = () => Math.max(0,Math.min(gallery.length-1,Math.round(track.scrollLeft/(track.clientWidth||1))));
            const count = this.button('配图', () => this.photoViewer(gallery[currentIndex()],gallery), 'douyin-media-count', '配图查看与生图');
            count.hidden = !gallery.length;
            if (gallery.length > 1) {
                track.onscroll = () => { count.textContent = `配图 ${currentIndex()+1} / ${gallery.length}`; };
                track.onscroll();
            }
            const followed = info.has('follow');
            const avatar = this.avatar(info.person);
            let author = avatar;
            if (post.speakerId !== PLAYER) {
                author = this.button('', async () => {
                    author.disabled = true;
                    try { await this.updateSocial(post, 'follow'); } finally { author.disabled = false; }
                }, 'douyin-follow', `${followed ? '取消关注' : '关注'}${post.speaker}`);
                author.setAttribute('aria-pressed', String(followed));
                author.append(avatar, this.el('span', 'douyin-follow-mark', followed ? '✓' : '+'));
            }
            const disc = this.el('span', 'douyin-disc', this.avatar(info.person));
            disc.title = `${post.speaker} 的原声`;
            const rail = this.el('div', 'douyin-action-rail', author,
                this.socialMetric('heart', '点赞抖音动态', info.likes, () => this.updateSocial(post, 'like'), info.has('like')),
                this.socialMetric('messages', '查看抖音评论', this.socialCount(state, post, 'comment'), () => this.socialDetail(this.state, post, true)),
                this.socialMetric('bookmark', '收藏抖音动态', '收藏', () => this.updateSocial(post, 'collect'), info.has('collect')),
                this.socialMetric('share', '分享抖音动态', '分享', () => this.forwardEditor(this.state, post)),
                this.iconButton('more', '抖音动态更多操作', () => this.socialPostMenu(this.state, post)),
                disc);
            const caption = this.el('div', 'douyin-caption');
            caption.append(this.el('strong', '', `@${post.speaker}`), this.el('small', '', info.time), this.el('p', '', post.text));
            const details = this.socialScreenDetails(post); if (details) caption.append(details);
            if (post.payload?.tags) caption.append(this.el('span', 'douyin-tags', post.payload.tags));
            caption.append(this.el('div', 'douyin-audio-ticker', this.icon('music'), this.el('span', '', `${post.speaker} 创作的原声 · 剧情短视频`)));
            reels.append(this.el('article', 'douyin-reel', track, this.el('div', 'douyin-scrim'), count, rail, caption));
        }
        if (!posts.length) reels.append(this.el('div', 'douyin-empty', this.icon('douyin'), this.el('strong', '', tab === 'saved' ? '收藏你喜欢的内容' : tab === 'following' ? '关注感兴趣的作者' : tab === 'mine' ? '记录你的生活' : '看看故事的另一种画面'), this.button('生成角色动态', () => this.postEditor(state, true), 'outline')));
        if (state.next) reels.append(this.button('载入更早的内容', () => this.action('more'), 'douyin-load'));
        const tabs = this.el('div', 'douyin-feed-tabs', ...[['all', '推荐'], ['following', '关注'], ['mine', '我的'], ['saved', '收藏']].map(([value, title]) => this.button(title, () => { this.feedTabs.set('douyin', value); this.render(this.state); this.content.querySelector('.douyin-reels').scrollTop = 0; }, tab === value ? 'active' : '')));
        return this.el('div', 'douyin-screen', this.el('div', 'douyin-feed-toolbar', tabs, this.iconButton('spark', '生成角色动态', () => this.postEditor(state, true)), this.iconButton('edit', '发布动态', () => this.postEditor(state))), reels);
    },

    xFeed(state) {
        const tab = this.feedTabs.get('x') || 'all';
        const people = new Map(state.people.map(person => [person.id, person]));
        const has = (post, kind) => this.socialIndex(state).reactions(post, kind).some(row => row.speakerId === PLAYER);
        const handle = post => xHandle(post.payload?.handle) || `@user_${digest(post.speakerId).replace(/[^A-Za-z0-9_]/g, '').slice(0, 8)}`;
        const changeTab = value => {
            this.feedTabs.set('x', value); this.render(this.state);
            const timeline = this.content.querySelector('.x-timeline'); if (timeline) timeline.scrollTop = 0;
        };
        const timeline = this.el('div', 'x-timeline');
        const posts = state.rows.filter(row => row.kind === 'post' && (tab === 'mine' ? row.speakerId === PLAYER : tab === 'saved' ? has(row, 'collect') : tab === 'following' ? has(row, 'follow') : true));
        this.xExpanded ||= new Set();
        const authorProfile = post => this.dialog(post.speaker, this.el('div', 'form x-author-profile', this.avatar(people.get(post.speakerId) || { name: post.speaker }, 'large'),
            this.el('strong', '', post.speaker), this.small(handle(post)),
            this.button(has(post, 'follow') ? '取消关注' : '关注', async () => { if (await this.action('follow', { id: post.id })) this.closeDialog(); }, 'outline'),
            ...state.rows.filter(row => row.kind === 'post' && row.speakerId === post.speakerId).map(row => this.el('p', 'post-text', row.text))));
        for (const post of posts) {
            const sideStory = xSideStory(post);
            const counts = Array.isArray(post.payload?.counts) ? post.payload.counts : [];
            const simulatedCount = kind => {
                const value = counts.find(entry => entry?.kind === kind)?.text;
                return typeof value === 'string' && /^\d{1,7}$/.test(value) ? Number(value) : 0;
            };
            const replies = this.socialIndex(state).related(post, 'comment').reverse();
            const card = this.el('article', 'x-post'); card.dataset.search = `${post.speaker} ${handle(post)} ${post.text} ${post.payload?.title || ''}`;
            const avatar = this.button('', () => authorProfile(post), 'x-avatar', `${post.speaker}的主页`); avatar.append(this.avatar(people.get(post.speakerId) || { name: post.speaker }));
            const time = post.rpTime || post.payload?.postedAt || (post.origin === 'tavern' ? `正文 #${post.floor}` : '时间未注明');
            const menu = () => this.dialog('帖子操作', this.el('div', 'form',
                this.generateCommentsButton(post),
                this.button(has(post, 'follow') ? '取消关注作者' : '关注作者', async () => { if (await this.action('follow', { id: post.id })) this.closeDialog(); }, 'outline'),
                this.postSyncPanel(state, post, async enabled => { if (await this.action('toggleSync', { id: post.id, enabled })) this.closeDialog(); }),
                sideStory ? null : this.button('转发给角色 / 群聊', () => this.forwardEditor(this.state, post), 'outline'), this.button('删除帖子', () => this.deleteSocial(post), 'outline danger')));
            const header = this.el('div', 'x-post-head', this.button(post.speaker, () => authorProfile(post), 'x-author-name'), this.el('span', 'x-handle', handle(post)), this.el('span', 'x-time', `· ${time}`), this.iconButton('more', 'X 帖子更多操作', menu));
            header.querySelector('.x-time').title = time;
            const content = this.el('div', 'x-post-content', header, this.el('p', 'x-post-text', post.text));
            if (post.payload?.tags) content.append(this.el('p', 'x-tags', post.payload.tags));
            const media = post.payload?.media || [];
            if (media.length) {
                const grid = this.el('div', 'x-media-grid'); grid.dataset.count = String(media.length);
                for (const [index, part] of media.entries()) {
                    const generated = state.albumRows?.find(row => row.sourceId === post.id && row.index === index && row.generated);
                    const photo = { sourceId: post.id, index, ownerId: post.speakerId, title: post.payload?.title, description: part.text || post.text, prompt: part.fields?.prompt, url: photoSource(generated?.url || visualUrl(part)) };
                    const tile = this.bindPhotoGesture(this.button('', () => {}, 'x-media-tile', '单击查看，双击生图'), photo);
                    if (photo.url) { const image = this.el('img'); image.src = photo.url; image.alt = part.text || '帖子配图'; image.loading = 'lazy'; tile.append(image); }
                    else tile.append(this.icon(part.type === 's-video' ? 'video' : 'photo'), this.el('span', 'x-media-description', part.text || '暂无画面描述'), this.el('small', '', part.type === 's-video' ? '视频画面描述' : '画面描述 · 单击查看'));
                    grid.append(tile);
                }
                content.append(grid);
            }
            const metric = (icon, title, run, value, active = false, kind = '') => {
                const button = this.button('', run, `x-action ${kind} ${active ? 'active' : ''}`, title);
                button.append(this.icon(icon)); if (value !== undefined) button.append(this.el('span', '', String(value)));
                if (kind === 'x-like' || kind === 'x-bookmark') button.setAttribute('aria-pressed', String(active));
                return button;
            };
            content.append(this.el('div', 'x-post-actions',
                metric('messages', '评论 X 帖子', () => this.commentEditor(post), replies.length),
                sideStory ? metric('sync', '在 X 内转发', () => this.action('repost', { id: post.id }), simulatedCount('转发') + this.socialIndex(state).reactions(post, 'repost').length)
                    : metric('sync', '转发给联系人', () => this.forwardEditor(this.state, post)),
                metric('heart', '点赞 X 帖子', () => this.action('like', { id: post.id }), this.socialCount(state, post, 'like'), has(post, 'like'), 'x-like'),
                metric('bookmark', '收藏 X 帖子', () => this.action('collect', { id: post.id }), undefined, has(post, 'collect'), 'x-bookmark'),
                sideStory ? null : metric('share', '分享 X 动态', () => this.forwardEditor(this.state, post))));
            if (replies.length) {
                const expanded = this.xExpanded.has(post.id);
                const toggle = this.button(expanded ? '收起回复' : `查看 ${replies.length} 条回复`, () => {
                    if (expanded) this.xExpanded.delete(post.id); else this.xExpanded.add(post.id);
                    this.render(this.state);
                }, 'x-replies-toggle'); toggle.setAttribute('aria-expanded', String(expanded)); content.append(toggle);
                if (expanded) content.append(this.el('div', 'x-replies', ...replies.map(row => this.el('div', 'x-reply',
                    this.avatar(people.get(row.speakerId) || { name: row.speaker }),
                    this.el('div', 'x-reply-content', this.el('div', 'x-reply-head', this.el('strong', '', row.speaker), row.rpTime ? this.el('small', '', row.rpTime) : null),
                        row.quote && row.quote !== post.text ? this.el('span', 'comment-quote', row.quote) : null,
                        this.button(row.text, () => this.commentEditor(post, row.text), 'x-reply-text'),
                        this.button('回复', () => this.commentEditor(post, row.text), 'x-reply-link')),
                    row.speakerId === PLAYER || row.origin === 'phone' ? this.iconButton('more', '回复操作', () => this.deleteSocial(row, post), 'x-reply-more') : null))));
            }
            card.append(avatar, content); timeline.append(card);
        }
        if (!posts.length) timeline.append(this.el('div', 'x-empty', this.el('strong', '', tab === 'saved' ? '保存喜欢的帖子' : tab === 'following' ? '关注你感兴趣的人' : tab === 'mine' ? '这里是你的帖子' : '看看此刻有哪些新想法'),
            this.el('p', '', tab === 'following' ? '在帖子右上角的菜单里关注作者' : '可以发布内容，或按需生成角色动态')));
        if (state.next) timeline.append(this.button('载入更早的帖子', () => this.action('more'), 'x-load'));
        const search = this.input('search', this.xSearch || '', '搜索帖子或账号'); search.className = 'search'; search.setAttribute('aria-label', '搜索 X 帖子');
        const filter = () => { const query = (this.xSearch || '').trim().toLowerCase(); for (const card of timeline.children) if (card.dataset.search) card.hidden = !card.dataset.search.toLowerCase().includes(query); };
        search.oninput = () => { this.xSearch = search.value; filter(); }; filter();
        const searchBox = this.el('label', 'x-search', this.icon('search'), search); searchBox.hidden = !this.xSearchOpen;
        const tabs = this.el('div', 'x-tabs', ...[['all', '为你推荐'], ['following', '正在关注']].map(([value, title]) => this.button(title, () => changeTab(value), tab === value ? 'active' : '')));
        const navButton = (icon, title, run, active) => { const button = this.iconButton(icon, title, run, active ? 'active' : ''); button.setAttribute('aria-pressed', String(!!active)); return button; };
        const bottom = this.el('nav', 'x-bottom-nav',
            navButton('home', 'X 主页', () => changeTab('all'), tab === 'all' || tab === 'following'),
            navButton('search', '搜索 X', () => { this.xSearchOpen = !this.xSearchOpen; if (!this.xSearchOpen) this.xSearch = ''; this.render(this.state); if (this.xSearchOpen) this.content.querySelector('[aria-label="搜索 X 帖子"]')?.focus(); }, this.xSearchOpen),
            navButton('bookmark', 'X 书签', () => changeTab('saved'), tab === 'saved'), navButton('user', '我的 X 帖子', () => changeTab('mine'), tab === 'mine'));
        bottom.setAttribute('aria-label', 'X 导航');
        const xScreen = this.el('div', 'x-screen', this.el('div', 'x-toolbar', tabs, this.iconButton('spark', '生成 X 角色动态', () => this.postEditor(state, true))), searchBox,
            tab === 'mine' || tab === 'saved' ? this.el('div', 'x-filter-title', tab === 'mine' ? '我的帖子' : '书签') : null, timeline,
            this.iconButton('edit', '发布 X 动态', () => this.postEditor(state), 'x-compose'), bottom);
        this.bindSocialPullRefresh(timeline, state, () => timeline.scrollTop);
        return xScreen;
    },

    momentsMedia(state, post) {
        const parts = post.payload?.media || [];
        if (!parts.length) return null;
        const gallery = this.el('div', 'moments-gallery'); gallery.dataset.count = String(parts.length);
        for (const [index, part] of parts.entries()) {
            const saved = state.albumRows?.find(row => row.sourceId === post.id && row.index === index && row.generated);
            const photo = { sourceId: post.id, index, ownerId: post.speakerId, description: part.text, prompt: part.fields?.prompt, url: photoSource(saved?.url || visualUrl(part)) };
            const tile = this.bindPhotoGesture(this.button('', () => {}, 'moments-media-tile', '单击查看，双击生图'), photo);
            if (photo.url) { const image = this.el('img'); image.src = photo.url; image.alt = part.text || ''; image.loading = 'lazy'; tile.append(image); }
            else tile.append(this.icon(part.type === 's-video' ? 'video' : 'photo'), this.el('span', 'moments-media-description', part.text));
            if (part.type === 's-video') tile.append(this.el('span', 'moments-video-mark', this.icon('play')));
            gallery.append(tile);
        }
        return gallery;
    },

    momentsFeed(state) {
        const tab = this.feedTabs.get('moments') || 'all';
        const people = new Map(state.people.map(person => [person.id, person]));
        const player = people.get(PLAYER) || { name: state.context.name1 || '玩家' };
        const profileAvatar = this.button('', () => this.socialNicknameEditor(this.state, PLAYER), 'moments-profile-avatar', '设置我的网名'); profileAvatar.append(this.avatar(player, 'large'));
        const coverSetting = this.settings.momentsCover || '';
        const coverGradients = {
            'preset:twilight': 'linear-gradient(135deg, #2b3358 0%, #5c4d7d 52%, #c88b7a 100%)',
            'preset:sakura': 'linear-gradient(135deg, #dca6b4 0%, #f1d4d4 55%, #c9b6e4 100%)',
            'preset:forest': 'linear-gradient(135deg, #243b35 0%, #44685e 55%, #9ab3a6 100%)',
            'preset:noir': 'linear-gradient(135deg, #1c1f26 0%, #343b48 60%, #545e70 100%)',
        };
        const coverEditBtn = this.iconButton ? this.iconButton('palette', '更换封面与个性签名', () => this.momentsProfileEditor?.(), 'moments-hero-edit') : null;
        const cover = this.el('div', 'moments-hero', coverEditBtn, this.el('div', 'moments-profile', this.el('div', '', this.el('strong', '', player.name), this.el('small', '', '朋友圈')), profileAvatar));
        if (coverGradients[coverSetting]) {
            cover.style.background = coverGradients[coverSetting];
        } else {
            const image = coverSetting || wallpaperSource(this.settings);
            if (image) { const photo = this.wallpaperPreview(image, 'moments-hero-image'); photo.alt = ''; photo.onerror = () => photo.remove(); cover.prepend(photo); }
        }
        const bioBar = this.button(this.settings.wechatBio || '轻点添加个性签名…', () => this.momentsProfileEditor?.(), `moments-bio-bar${this.settings.wechatBio ? '' : ' is-empty'}`, '编辑个性签名与封面');
        const list = this.el('div', 'moments-timeline');
        const posts = state.rows.filter(row => row.kind === 'post' && (tab === 'all' || (tab === 'mine' ? row.speakerId === PLAYER : this.socialIndex(state).reactions(row, 'collect').some(item => item.speakerId === PLAYER))));
        for (const post of posts) {
            const info = this.socialInfo(state, post);
            const replies = info.replies;
            const item = this.el('article', 'moments-entry'); item.dataset.search = `${post.speaker} ${post.text} ${post.payload?.title || ''}`;
            const author = this.button(post.speaker, () => this.dialog(post.speaker, this.el('div', 'form', this.avatar(info.person, 'large'), this.button('设置网名 / 绑定身份', () => this.socialNicknameEditor(this.state, post.speakerId, post.speaker), 'outline'), ...state.rows.filter(row => row.kind === 'post' && row.speakerId === post.speakerId).map(row => this.small(row.text)))), 'moments-author');
            const body = this.el('div', 'moments-entry-body', author, post.payload?.title ? this.el('strong', 'moments-post-title', post.payload.title) : null, this.el('p', 'post-text', post.text));
            if (post.payload?.media?.length) body.append(this.momentsMedia(state, post));
            if (post.payload?.tags) body.append(this.el('p', 'moments-tags', post.payload.tags));
            const footer = this.el('div', 'moments-post-footer', this.el('small', '', post.rpTime || post.payload?.postedAt || ''), this.el('span', 'moments-post-actions',
                this.socialMetric('heart', info.has('like') ? '取消点赞' : '点赞', info.likes, () => this.action('like', { id: post.id }), info.has('like')),
                this.iconButton('messages', '评论动态', () => this.commentEditor(post)), this.iconButton('more', '动态更多操作', () => this.socialPostMenu(this.state, post))));
            if (post.payload?.location) body.append(this.el('p', 'moments-location', this.icon('location'), post.payload.location));
            const otherCounts = Array.isArray(post.payload?.counts) ? post.payload.counts.filter(row => row && row.kind !== '点赞') : [];
            if (otherCounts.length) body.append(this.el('p', 'moments-known-counts', otherCounts.map(item => `${item.kind} ${item.text}`).join(' · ')));
            body.append(footer);
            const reactionsBox = this.el('div', 'moments-reactions');
            const likes = postLikes(post.payload, this.socialIndex(state).reactions(post, 'like')).names;
            if (likes.length) reactionsBox.append(this.el('div', 'moments-likes', this.icon('heart'), this.el('span', '', likes.join('、'))));
            for (const row of replies) {
                const reply = this.button('', () => this.commentEditor(post, row.text), 'moments-reply');
                reply.append(this.el('strong', '', row.quote ? `${row.speaker} 回复 ${row.quote}` : row.speaker), this.el('span', '', `：${row.text}`)); reactionsBox.append(reply);
            }
            if (reactionsBox.childElementCount) body.append(reactionsBox);
            item.append(this.avatar(info.person), body); list.append(item);
        }
        if (!posts.length) list.append(this.el('div', 'moments-empty', this.el('span', '', this.icon('moments')), this.el('h2', '', tab === 'saved' ? '收藏值得回看的瞬间' : tab === 'mine' ? '写下你的第一条近况' : '生活的片刻，慢慢收集'), this.el('p', '', '发布近况，或看看角色的新动态'),
            this.el('div', '', this.button('发布动态', () => this.postEditor(state), 'moments-primary'), this.button('生成角色动态', () => this.postEditor(state, true), 'moments-secondary'))));
        if (state.next) list.append(this.button('更早的动态', () => this.action('more'), 'moments-load'));
        const rangeLabels = { '3d': '朋友仅展示最近三天的朋友圈', '1m': '朋友仅展示最近一个月的朋友圈', '6m': '朋友仅展示最近半年的朋友圈' };
        if (this.settings.momentsRange && rangeLabels[this.settings.momentsRange]) {
            list.append(this.el('div', 'moments-range-divider', this.el('span', '', rangeLabels[this.settings.momentsRange])));
        }
        const tabs = this.el('div', 'moments-segments', ...[['all', '动态'], ['mine', '我的'], ['saved', '收藏']].map(([key, name]) => this.button(name, () => { this.feedTabs.set('moments', key); this.render(this.state); }, tab === key ? 'selected' : '')));
        const search = this.input('search', '', '搜索朋友圈'); search.setAttribute('aria-label', '搜索朋友圈');
        search.oninput = () => { const query = search.value.trim().toLowerCase(); for (const item of list.children) if (item.dataset.search) item.hidden = !item.dataset.search.toLowerCase().includes(query); };
        const screen = this.el('div', 'moments-screen', cover, bioBar, this.el('div', 'moments-toolbar', tabs, this.iconButton('spark', '生成角色动态', () => this.postEditor(state, true)), this.iconButton('camera', '发布动态', () => this.postEditor(state))), this.el('label', 'moments-search', this.icon('search'), search), list);
        this.bindSocialPullRefresh(screen, state, () => screen.scrollTop);
        return this.wechatTabBar ? this.el('div', 'wechat-tab-shell', screen, this.wechatTabBar(state, 'moments')) : screen;
    },

    moments(state) {
        const platform = PLATFORMS[this.view] ? this.view : 'moments';
        if (platform === 'moments') return this.momentsFeed(state);
        if (platform === 'x') return this.xFeed(state);
        if (platform === 'forum' || platform === 'weibo') return this.discussionFeed(state, platform);
        if (platform === 'douyin') return this.douyinFeed(state);
        const items = this.el('div', `moments-list feed-${platform}`);
        const people = new Map(state.people.map(person => [person.id, person]));
        const tab = this.feedTabs.get(platform) || 'all';
        const posts = state.rows.filter(row => row.kind === 'post');
        const selected = posts.filter(post => tab === 'all' || (tab === 'mine' ? post.speakerId === PLAYER : this.socialIndex(state).reactions(post, 'collect').some(row => row.speakerId === PLAYER)));
        for (const post of selected) {
            const interactions = this.socialIndex(state).related(post);
            const replies = interactions.filter(row => row.kind === 'comment').reverse();
            const likes = this.socialIndex(state).reactions(post, 'like').map(row => row.speaker);
            const reply = quote => this.commentEditor(post, quote);
            const author = this.button(post.speaker, () => this.dialog(`${post.speaker} · ${PLATFORMS[platform]}`, this.el('div', 'form', this.avatar(people.get(post.speakerId), 'large'),
                ...state.rows.filter(row => row.kind === 'post' && row.speakerId === post.speakerId).map(row => this.small(row.text)), this.button('关注作者', () => this.action('follow', { id: post.id }), 'outline'))), 'link');
            items.append(this.section('', this.el('div', 'post-head', this.avatar(people.get(post.speakerId)), this.el('div', '', author, platform === 'x' && /^@[A-Za-z0-9_]{1,15}$/.test(post.payload?.handle || '') ? this.el('small', 'x-handle', post.payload.handle) : null, this.el('small', '', post.rpTime || post.payload?.postedAt || (post.origin === 'tavern' ? `正文 #${post.floor}` : '发布时间未注明')))),
                post.payload?.title ? this.el('h3', '', post.payload.title) : null,
                ...((post.payload?.media || []).map((part, index) => this.messageComponent(part, { sourceId: post.id, index, ownerId: post.speakerId }))),
                this.el('p', 'post-text', post.text), post.payload?.tags ? this.small(post.payload.tags) : null, this.postSyncPanel(state, post, enabled => this.action('toggleSync', { id: post.id, enabled })),
                this.el('div', 'chat-tools', this.button(`${this.socialIndex(state).reactions(post, 'like').some(row => row.speakerId === PLAYER) ? '♥ 已赞' : '♡ 赞'} ${this.socialCount(state,post,'like')}`, () => this.action('like', { id: post.id }), 'link'), this.button('评论', () => reply(''), 'link'),
                    this.button(this.socialIndex(state).reactions(post, 'collect').some(row => row.speakerId === PLAYER) ? '取消收藏' : '收藏', () => this.action('collect', { id: post.id }), 'link'), this.iconButton('share', `分享${PLATFORMS[platform]}动态`, () => this.forwardEditor(this.state, post), 'social-share'), this.button('删除', () => this.deleteSocial(post), 'link')),
                likes.length ? this.el('div', 'moment-response', `♡ ${likes.join('、')}`) : null,
                ...replies.map(row => this.button(`${row.speaker}：${row.text}`, () => reply(row.text), 'moment-response'))));
            const card = items.lastElementChild;
            const media = post.payload?.media?.[0];
            if (media && platform !== 'redbook') card.append(this.photoActions({ sourceId: post.id, index: 0, ownerId: post.speakerId, title: post.payload?.title, description: media.text, url: visualUrl(media) }));
            card.classList.add('social-post'); card.dataset.search = `${post.payload?.title || ''} ${post.text} ${post.speaker}`;
            if (platform === 'redbook') {
                const ratioClasses = ['ratio-tall', 'ratio-portrait', 'ratio-square', 'ratio-portrait', 'ratio-tall'];
                const ratioClass = ratioClasses[items.children.length % ratioClasses.length];
                const compact = this.el('article', `note-tile ${ratioClass}`); compact.dataset.search = card.dataset.search;
                const cover = this.socialCover(post, platform);
                const firstTag = String(post.payload?.tags || '').match(/#[^\s#]+/)?.[0] || '';
                const mediaCount = (post.payload?.media || []).length;
                const coverWrap = this.el('div', 'note-cover-wrap', cover,
                    firstTag ? this.el('span', 'note-tag-pill', firstTag.slice(0, 12)) : null,
                    mediaCount > 1 ? this.el('span', 'note-media-pill', `${mediaCount} 图`) : null
                );
                const open = this.button('', () => this.noteDetail(state, post), 'note-open');
                open.append(coverWrap, this.el('strong', 'note-title', post.payload?.title || post.text));
                compact.append(open, this.el('div', 'note-author', this.avatar(people.get(post.speakerId)), this.el('span', '', post.speaker), this.socialMetric('heart', '点赞或取消点赞', this.socialCount(state, post, 'like'), () => this.action('like', { id: post.id }), this.socialIndex(state).reactions(post, 'like').some(row => row.speakerId === PLAYER))));
                card.replaceWith(compact);
            } else if (platform === 'douyin') card.prepend(this.socialCover(post, platform));
        }
        if (!items.children.length) items.append(this.el('div', 'social-empty', this.el('span', 'empty-symbol', this.appIcon(platform)), this.el('h2', '', tab === 'saved' ? '收藏你喜欢的内容' : tab === 'mine' ? '记录属于你的日常' : ({ redbook: '发现生活里的小美好', douyin: '故事也有另一种视角', weibo: '此刻，有话想说', forum: '每个话题，都从这里开始', x: '分享此刻的想法', moments: '留下一点生活的片段' })[platform]), this.el('p', '', '已有正文内容会自动出现在这里'), this.button('发布第一条', () => this.postEditor(state), 'primary')));
        if (state.next) items.append(this.button('载入更早的动态', () => this.action('more'), 'outline'));
        const tabs = this.el('div', 'feed-tabs', ...[['all', platform === 'redbook' ? '发现' : platform === 'forum' ? '最新' : '动态'], ['mine', '我的'], ['saved', '收藏']].map(([key, caption]) => this.button(caption, () => { this.feedTabs.set(platform, key); this.render(state); }, tab === key ? 'selected' : '')));
        const search = this.input('search', '', platform === 'forum' ? '搜索帖子与讨论' : '搜索内容或作者'); search.setAttribute('aria-label', '搜索当前应用内容');
        search.oninput = () => { for (const card of items.children) if (card.dataset.search) card.hidden = !card.dataset.search.toLowerCase().includes(search.value.toLowerCase()); };
        const screen = this.el('div', `screen social-screen social-${platform}`, this.el('div','social-toolbar',tabs,this.el('div','social-header-actions',this.iconButton('spark','生成角色动态',()=>this.postEditor(state,true)),this.iconButton('add','发布动态',()=>this.postEditor(state)))),
            this.el('label','search-box',this.icon('search'),search),
            platform === 'moments' ? this.el('div', 'moment-cover', this.el('strong', '', state.context.name1 || '玩家'), this.avatar(people.get(PLAYER), 'large')) : null, items);
        return this.bindSocialPullRefresh(screen, state, () => this.content?.scrollTop || 0);
    },

    noteDetail(state, post, mediaIndex = 0) {
        const interactions = this.socialIndex(state).related(post);
        const count = kind => this.socialCount(state, post, kind);
        const own = kind => kind !== 'comment' && this.socialIndex(state).reactions(post, kind).some(row => row.speakerId === PLAYER);
        const update = async (kind, enabled) => {
            const opened = this.pop;
            if (await this.action(kind, { id: post.id, ...(typeof enabled === 'boolean' ? { enabled } : {}) }) && this.pop === opened && this.view === 'redbook') this.noteDetail(this.state, this.state.rows.find(row => row.id === post.id) || post, mediaIndex);
        };
        const comment = quote => this.commentEditor(post, quote);
        const author = this.socialInfo(state, post).person;
        const header = this.el('div', 'note-detail-head', this.iconButton('back', '返回小红书', () => this.closeDialog()), this.avatar(author), this.el('strong', '', post.speaker),
            this.button(own('follow') ? '已关注' : '关注', () => update('follow'), 'note-follow'), this.iconButton('share', '转发给角色', () => this.forwardEditor(this.state, post)), this.iconButton('more', '笔记更多操作', () => this.noteSheet('笔记操作', this.el('div', 'form', this.regeneratePostImages(post), this.button('转发给角色 / 群聊', () => this.forwardEditor(this.state, post), 'outline'), this.button('删除这条动态', () => this.deleteSocial(post), 'outline danger')))));
        const originals = post.payload?.media?.length ? post.payload.media : post.payload?.raw ? [] : [{ type: 's-image', text: post.payload?.title || post.text }];
        const media = originals.flatMap((part, index) => {
            const generated = state.albumRows?.filter(row => row.sourceId === post.id && row.index === index && row.generated) || [];
            return generated.length ? generated.map(photo => ({ ...part, displayUrl: photo.url, storedId: photo.id, sourceIndex: index })) : [{ ...part, sourceIndex: index }];
        });
        mediaIndex = Math.max(0, Math.min(media.length - 1, mediaIndex));
        const gallery = this.el('div', 'note-gallery', ...media.map((part, index) => this.socialCover({ ...post, payload: { ...post.payload, media: [part] } }, 'redbook', part.sourceIndex)));
        [...gallery.children].forEach((cover, index) => {
            const part = media[index];
            const photo = { id: part.storedId, sourceId: post.id, index: part.sourceIndex, ownerId: post.speakerId, title: post.payload?.title, description: part.text || post.text, prompt: part.fields?.prompt, url: photoSource(part.displayUrl || visualUrl(part)) };
            cover.append(this.bindPhotoGesture(this.button('', () => {}, 'note-image-open', '单击查看，双击生图'), photo));
        });
        const dots = this.el('div', 'note-dots', ...media.map((_, index) => this.button('●', () => { gallery.scrollTo({ left: gallery.clientWidth * index, behavior: 'smooth' }); }, index === mediaIndex ? 'active' : '', `第 ${index + 1} 张`)));
        gallery.onscroll = () => { mediaIndex = Math.max(0, Math.min(media.length - 1, Math.round(gallery.scrollLeft / (gallery.clientWidth || 1)))); [...dots.children].forEach((dot, index) => dot.classList.toggle('active', index === mediaIndex)); };
        const replies = interactions.filter(row => row.kind === 'comment').reverse();
        const body = this.el('div', 'note-detail-scroll', gallery, media.length > 1 ? dots : null, this.el('div', 'note-detail-copy',
            this.el('h2', 'note-detail-title', post.payload?.title || post.text.split('\n')[0].slice(0, 60)), this.el('p', 'post-text', post.text), post.payload?.tags ? this.el('p', 'note-tags', post.payload.tags) : null,
            this.small([post.rpTime || post.payload?.postedAt, post.payload?.location].filter(Boolean).join(' · ')),
            this.socialScreenDetails(post), this.postSyncPanel(state, post, enabled => update('toggleSync', enabled)),
            this.el('div', 'note-comments', this.el('div', 'social-replies-heading', this.small(count('comment') != null ? `共 ${count('comment')} 条评论` : `已展示 ${replies.length} 条评论`), this.generateCommentsButton(post)),
                this.button('', () => comment(''), 'note-inline-comment', '留下你的想法吧'),
                ...replies.map(row => this.el('div', 'note-comment-line', this.avatar(state.people.find(person => person.id === row.speakerId) || { name: row.speaker }),
                    this.el('div', 'note-comment-content', this.el('small', '', [row.speaker, row.rpTime].filter(Boolean).join(' · ')), row.quote && row.quote !== post.text ? this.el('span', 'comment-quote', row.quote) : null, this.button(row.text, () => comment(row.text), 'note-comment'), this.button('回复', () => comment(row.text), 'note-comment-reply')),
                    row.speakerId === PLAYER || row.origin === 'phone' ? this.iconButton('trash', '删除评论', () => this.deleteSocial(row, post)) : null)))));
        const metric = (icon, kind, title) => {
            const button = this.button('', () => kind === 'comment' ? comment('') : update(kind), `note-metric ${own(kind) ? 'active' : ''}`, title);
            button.append(this.icon(icon), this.el('span', '', String(count(kind) ?? ({ like: '点赞', collect: '收藏', comment: '评论' }[kind] || '')))); return button;
        };
        const footer = this.el('div', 'note-detail-footer', this.button('说点什么…', () => comment(''), 'note-comment-prompt'), metric('heart', 'like', '点赞'), metric('star', 'collect', '收藏'), metric('messages', 'comment', '评论'));
        this.dialog('笔记详情', this.el('div', 'note-detail', header, body, footer));
        this.pop.classList.add('note-detail-dialog'); this.pop.dataset.postId = post.id;
        const inlineComment = this.pop.querySelector('.note-inline-comment');
        inlineComment.append(this.avatar(state.people.find(person => person.id === PLAYER)), this.el('span', '', '留下你的想法吧'), this.icon('edit'));
        gallery.scrollLeft = gallery.clientWidth * mediaIndex;
    },
};
module.exports = { SOCIAL_VIEWS };
