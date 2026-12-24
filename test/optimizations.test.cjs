const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

// Dimension 1: Onboarding & Linkage Health Check & Mock Preview
const { PLAYSTYLE_PRESETS, getPlaystylePreset, presetPatch, shouldShowOnboarding } = require('../src/onboarding.cjs');
const { inspectLinkageHealth } = require('../src/resources.cjs');

// Dimension 2: Distribution, Chunk Loader, Update Checker
const { parseSemver, compareSemver, buildFixedImportSnippet, buildBootstrapImportSnippet, checkForUpdate } = require('../src/updater.cjs');
const { resolveChunkUrls, loadOptionalChunk, clearChunkCache } = require('../src/chunk-loader.cjs');

// Dimension 3: Dual-Model Routing, Lenient JSON Repair & Resilient Batch Parsing
const { resolveTaskConnection, LIGHT_TASK_LABELS } = require('../src/api-profiles.cjs');
const { parseLenientJson, salvageTruncatedJson, replyJson } = require('../src/api.cjs');
const { isLightBatchPlan, batchPlan, parseBatchResilient } = require('../src/batch-phone.cjs');

// Dimension 4: Storage Stats/Cleanup, Desensitized Config Export/Import, Branch Rollback
const { Ledger } = require('../src/storage.cjs');
const { exportDesensitizedConfig, importDesensitizedConfig, visibleBrowserPages, pruneRollbackPrefs, portablePrefs } = require('../src/portable.cjs');

test('1.1 Onboarding presets & first-run eligibility', () => {
    assert.equal(PLAYSTYLE_PRESETS.length, 3);
    assert.ok(getPlaystylePreset('lite'));
    assert.ok(getPlaystylePreset('social'));
    assert.ok(getPlaystylePreset('full'));

    const lite = presetPatch('lite', { apiMode: 'tavern' });
    assert.equal(lite.onboardingDone, true);
    assert.equal(lite.extraApps, false);
    assert.equal(lite.mergedApps, true);
    assert.equal(lite.compactGames, true);

    const full = presetPatch('full');
    assert.equal(full.extraApps, true);
    assert.equal(full.realLink, true);
    assert.equal(full.lifeHub, true);

    assert.equal(shouldShowOnboarding({ onboardingDone: false }, null), true);
    assert.equal(shouldShowOnboarding({ onboardingDone: true }, null), false);
    assert.equal(shouldShowOnboarding({ onboardingDone: false }, { theme: 'dark' }), false);
});

test('1.2 Linkage resource health check detects missing/ok statuses', () => {
    const unhealthy = inspectLinkageHealth(
        { sync: 'off', reverse: false, imessage: false },
        { available: false, reason: '未选择角色卡' }
    );
    assert.equal(unhealthy.ok, false);
    assert.ok(unhealthy.checks.some(i => i.key === 'sync' && i.status === 'error'));
    assert.ok(unhealthy.checks.some(i => i.key === 'reverse' && i.status === 'warn'));
    assert.ok(unhealthy.checks.some(i => i.key === 'imessage' && i.status === 'warn'));

    const healthy = inspectLinkageHealth(
        { sync: 'auto', reverse: true, imessage: true },
        {
            available: true,
            book: '测试世界书',
            world: [{ name: 'IM丨线上规则', status: '已安装' }],
            regex: [{ name: 'iMessage', status: '已安装' }],
            social: [{ name: '社交美化', status: '已安装' }],
        }
    );
    assert.equal(healthy.ok, true);
    assert.equal(healthy.checks.every(i => i.status === 'ok'), true);
});

test('1.3 Standalone GitHub Pages mock preview exists', () => {
    const htmlPath = path.join(ROOT, 'docs', 'index.html');
    assert.ok(fs.existsSync(htmlPath));
    const html = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes('Selene'));
    assert.ok(html.includes('恶魔轮盘'));
});

test('2.1 & 2.3 Semver comparison, snippets, and update checker', async () => {
    assert.deepEqual(parseSemver('v0.1.120'), [0, 1, 120]);
    assert.equal(compareSemver('0.1.121', '0.1.120'), 1);
    assert.equal(compareSemver('0.1.120', '0.1.120'), 0);
    assert.equal(compareSemver('0.1.119', '0.1.120'), -1);

    const fixed = buildFixedImportSnippet('0.1.121');
    assert.ok(fixed.includes('@v0.1.121/dist/index.js'));
    const boot = buildBootstrapImportSnippet();
    assert.ok(boot.includes('@main/dist/loader.js'));

    const mockFetch = async () => ({
        ok: true,
        async json() {
            return { version: '0.2.0', ref: 'v0.2.0', releaseDate: '2026-12-25', changelog: ['新增引导向导'] };
        },
    });
    const res = await checkForUpdate({ currentVersion: '0.1.120', fetchImpl: mockFetch });
    assert.equal(res.status, 'update-available');
    assert.equal(res.latestVersion, '0.2.0');
    assert.deepEqual(res.changelog, ['新增引导向导']);
    assert.ok(res.snippet.includes('@v0.2.0/dist/index.js'));
});

test('2.2 On-demand chunk loader multi-CDN fallback and caching', async () => {
    clearChunkCache();
    const urls = resolveChunkUrls('linkage', { version: '0.1.120' });
    assert.ok(urls.length >= 3);
    assert.ok(urls[0].includes('@v0.1.120/dist/chunks/linkage.js'));

    let attempts = 0;
    const mod = await loadOptionalChunk('linkage', {
        version: '0.1.120',
        importer: async url => {
            attempts++;
            if (attempts === 1) throw new Error('primary CDN down');
            return { loadedFrom: url };
        },
    });
    assert.equal(attempts, 2);
    assert.ok(mod.loadedFrom.includes('linkage.js'));

    const cached = await loadOptionalChunk('linkage', {
        version: '0.1.120',
        importer: async () => { throw new Error('should not re-fetch'); },
    });
    assert.equal(cached, mod);
});

test('3.1 Dual-model task routing selects lightweight profile only for enabled light tasks', () => {
    assert.ok(Object.keys(LIGHT_TASK_LABELS).includes('rouletteChar'));
    const settings = {
        apiMode: 'custom',
        base: 'https://primary.invalid/v1',
        model: 'gpt-main',
        apiProfiles: [
            { id: 'fast', name: '廉价快模型', values: { apiMode: 'custom', base: 'https://fast.invalid/v1', model: 'gpt-mini' } },
        ],
        lightApiProfile: 'fast',
        lightApiTasks: { lifeSuggest: true, batchLight: true, browserSearch: false, cameraShoot: true, rouletteChar: true },
    };
    const creds = {
        current: 'sk-main',
        profiles: { fast: 'sk-fast' },
    };

    const routed = resolveTaskConnection(settings, creds, { task: 'lifeSuggest' });
    assert.equal(routed.route, 'light');
    assert.equal(routed.isLight, true);
    assert.equal(routed.settings.model, 'gpt-mini');
    assert.equal(routed.token, 'sk-fast');

    const disabled = resolveTaskConnection(settings, creds, { task: 'browserSearch' });
    assert.equal(disabled.route, 'primary');
    assert.equal(disabled.isLight, false);
    assert.equal(disabled.settings.model, 'gpt-main');

    const chat = resolveTaskConnection(settings, creds, { task: '' });
    assert.equal(chat.route, 'primary');
    assert.equal(chat.settings.model, 'gpt-main');

    assert.equal(isLightBatchPlan(['wishlist', 'orders', 'notes']), true);
    assert.equal(isLightBatchPlan({ sections: ['wishlist', 'orders'] }), true);
    assert.equal(isLightBatchPlan(['wishlist', 'moments']), false);
});

test('3.2 Lenient JSON repair, truncation salvage, and per-section resilient batch parsing', () => {
    const fenced = '好的，以下是结果：\n```json\n{"wishlist": [{"title": "去海边", "note": "带相机",},],}\n```';
    const repaired = parseLenientJson(fenced);
    assert.equal(repaired.repaired, true);
    assert.equal(repaired.data.wishlist[0].title, '去海边');

    const truncated = '{"wishlist": [{"title": "买花", "note": "向日葵"}, {"title": "被截断的';
    const salvagedText = salvageTruncatedJson(truncated);
    assert.ok(salvagedText);
    const salvaged = JSON.parse(salvagedText);
    assert.equal(salvaged.wishlist[0].title, '买花');
    assert.equal(salvaged.wishlist.length, 1);

    assert.throws(() => replyJson('{"items": [{"text": "a"}, {"text": "cut'));

    const people = [{ id: 'char-1', name: '沈清' }];
    const plan = batchPlan({ actor: 'char-1', sections: ['notes', 'hotsearch'] }, people);
    const partialRaw = JSON.stringify({
        extra: {
            notes: [{ author: '沈清', text: '晚上记得喝热牛奶' }],
            hotsearch: 'not-an-array',
        },
    });
    const parsed = parseBatchResilient(partialRaw, plan, [{ id: 'm1', speaker: '沈清', text: '晚上记得喝热牛奶' }], people, ['我']);
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0].section, 'notes');
    assert.deepEqual(parsed.failedSections.map(f => f.section), ['hotsearch']);
});

test('4.1 IndexedDB storageStats & cleanupStorage remove expired drafts and orphaned assets', async () => {
    const meta = new Map();
    const events = new Map();
    const makeReq = value => {
        const req = { result: value };
        queueMicrotask(() => req.onsuccess?.());
        return req;
    };
    const db = {
        transaction(stores, mode) {
            const tx = { oncomplete() {}, onerror() {}, onabort() {} };
            tx.objectStore = name => {
                const map = name === 'meta' ? meta : events;
                return {
                    get: k => makeReq(map.get(k)),
                    getAll: () => makeReq([...map.values()]),
                    openCursor: () => {
                        const entries = [...map.entries()];
                        let idx = 0;
                        const req = { result: null };
                        const step = () => {
                            if (idx < entries.length) {
                                const [key, value] = entries[idx++];
                                req.result = { key, value, continue: () => queueMicrotask(step) };
                            } else {
                                req.result = null;
                            }
                            req.onsuccess?.({ target: req });
                        };
                        queueMicrotask(step);
                        return req;
                    },
                    put: v => { map.set(name === 'meta' ? v.key : v.id, v); return makeReq(undefined); },
                    delete: k => { map.delete(k); return makeReq(undefined); },
                };
            };
            setImmediate(() => tx.oncomplete());
            return tx;
        },
    };
    const ledger = new Ledger({});
    ledger.open = async () => db;
    const oldTs = Date.now() - 10 * 24 * 60 * 60 * 1000;
    const freshTs = Date.now();
    await ledger.saveMeta('s1:batch-drafts', {
        unsaved: { id: 'unsaved', scope: 's1', created: oldTs, items: [], raw: '未解析' },
        old:
        { id: 'draft-old', scope: 's1', created: oldTs, updated: oldTs, actor: 'A', items: [{id:'item'}], savedIds:['item'] },
        fresh:
        { id: 'draft-new', scope: 's1', created: freshTs, updated: freshTs, actor: 'A', items: [] },
    });
    await ledger.saveMeta('background:wall', {data:'wallpaper'});
    await ledger.saveMeta('photo:referenced', { data: 'data:image/png;base64,AAAA' });
    await ledger.saveMeta('photo:orphan', { data: 'data:image/png;base64,BBBB' });
    await ledger.saveMeta('photos:s1', [{ id: 'p1', asset: 'referenced' }]);
    await ledger.write([{ id: 'ev-1', scope: 's1', kind: 'message', text: 'pic', stamp: freshTs }]);

    const before = await ledger.storageStats();
    assert.equal(before.drafts.count, 3);
    assert.equal(before.drafts.expiredCount, 1);
    assert.equal(before.photos.count, 2);
    assert.equal(before.photos.orphanCount, 1);

    const cleaned = await ledger.cleanupStorage({ removeOrphanAssets: true });
    assert.equal(cleaned.removedDrafts, 1);
    assert.equal(cleaned.removedOrphans, 1);

    const after = await ledger.storageStats();
    assert.equal(after.drafts.count, 2);
    assert.equal(after.photos.count, 1);
    assert.equal((await ledger.readMeta('s1:batch-drafts')).unsaved.raw, '未解析');
    assert.equal((await ledger.readMeta('background:wall')).data, 'wallpaper');
    assert.notEqual(await ledger.readMeta('photo:referenced'), undefined);
    assert.equal(await ledger.readMeta('photo:orphan'), undefined);
});

test('4.2 Desensitized config export/import strictly strips API keys and endpoints', () => {
    const settings = {
        theme: 'dark',
        skin: 'lunar',
        extraApps: true,
        mergedApps: true,
        apiMode: 'custom',
        base: 'https://secret-proxy.invalid/v1',
        secret: 'sk-super-secret-123',
        model: 'secret-model',
        apiProfiles: [{ id: 'p1', name: 'Private', values: { base: 'https://x.invalid', model: 'm1' } }],
        lightApiProfile: 'p1',
    };
    const exported = exportDesensitizedConfig(settings, { style: 'anime' });
    const serialized = JSON.stringify(exported);
    assert.equal(serialized.includes('sk-super-secret-123'), false);
    assert.equal(serialized.includes('secret-proxy.invalid'), false);
    assert.equal(serialized.includes('apiProfiles'), false);
    assert.equal(exported.settings.theme, 'dark');
    assert.equal(exported.settings.skin, 'lunar');

    const imported = importDesensitizedConfig(exported, { apiMode: 'custom', base: 'https://local.invalid' });
    assert.equal(imported.patch.theme, 'dark');
    assert.equal(imported.patch.base, undefined);
    assert.equal(imported.patch.secret, undefined);
});

test('4.3 Branch/floor rollback prevents spoiler leakage in browserPages', () => {
    const cleaned = portablePrefs({
        browserPages: [
            { id: 'b1', query: '旧剧情搜索', anchor: { length: 1, key: '1:aaa1' } },
            { id: 'b2', query: '新分支搜索', anchor: { length: 2, key: '2:bbb2' } },
            { id: 'b3', query: '被回溯删楼后的搜索', anchor: { length: 3, key: '3:ccc3' } },
        ],
    });
    const rolledBackTrail = { hashes: ['root', '1:aaa1', '2:bbb2', '3:ddd4'] };
    const visible = visibleBrowserPages(cleaned.browserPages, rolledBackTrail);
    assert.deepEqual(visible.map(p => p.id), ['b1', 'b2']);

    const pruned = pruneRollbackPrefs({ browserPages: cleaned.browserPages }, rolledBackTrail);
    assert.deepEqual(pruned.browserPages.map(p => p.id), ['b1', 'b2']);
});

test('5.1 & 5.2 Engineering assets: release workflow, presets dir, dist artifacts', () => {
    assert.ok(fs.existsSync(path.join(ROOT, '.github', 'workflows', 'release.yml')));
    assert.ok(fs.existsSync(path.join(ROOT, 'presets', 'README.md')));
    assert.ok(fs.existsSync(path.join(ROOT, 'presets', 'iMessage世界书.json')));
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'manifest.json')));
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'loader.js')));
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'chunks', 'linkage.js')));
});

test('online bundle defers guide and linkage, standalone embeds both', async () => {
    const vm = require('node:vm');
    const entry = "load('./main.cjs').start(window);";
    const src = name => fs.readFileSync(path.join(ROOT, 'dist', name), 'utf8');
    const online = src('index.js');
    const offline = src('Selene手机.js');
    const manifest = JSON.parse(src('manifest.json'));
    for (const [name, chunk] of Object.entries(manifest.chunks)) {
        const code = src('chunks/' + name + '.js');
        const payload = JSON.parse(code.slice('export default '.length).trim().slice(0, -1));
        assert.equal(chunk.hash, require('node:crypto').createHash('sha256').update(code).digest('hex').slice(0, 10));
        const sample = name === 'linkage' ? payload.socialRegexes[0].replaceString.slice(0, 200) : payload.APP_GUIDE[0].topics[0][1];
        assert.ok(sample);
        assert.ok(!online.includes(JSON.stringify(sample).slice(1, -1)));
        assert.ok(offline.includes(JSON.stringify(sample).slice(1, -1)) || offline.includes(sample));
    }
    const sandbox = { URL, structuredClone };
    vm.runInNewContext(online.replace(entry, "globalThis.stickers=load('./media.cjs').STICKERS;"), sandbox);
    assert.deepEqual(JSON.parse(JSON.stringify(sandbox.stickers)), require('../src/media.cjs').STICKERS);
    assert.ok(src('import-auto.js').includes(buildBootstrapImportSnippet()));
});

test('bootstrap rejects mismatched manifest and falls back to a pinned mirror', async () => {
    const code = fs.readFileSync(path.join(ROOT, 'dist/loader.js'), 'utf8').replace('await import(url)', 'await load(url)');
    const urls = [];
    let calls = 0;
    await require('node:vm').runInNewContext(code, {
        fetch: async () => ({ok:true, json:async()=>({version:'1.2.3', ref: ++calls === 1 ? 'v9.9.9' : 'v1.2.3', entry:'dist/index.js'})}),
        load: async url => {urls.push(url); if(urls.length===1) throw Error('offline');},
    });
    assert.equal(calls, 2);
    assert.equal(urls.length, 2);
    assert.ok(urls.every(url=>url.endsWith('@v1.2.3/dist/index.js')));
    assert.notEqual(new URL(urls[0]).host, new URL(urls[1]).host);
});

test('only explicit batch recovery receives a length-limited stream', async () => {
    const { streamReply } = require('../src/api.cjs');
    const signal = new AbortController().signal;
    const raw = '{"extra":{"notes":[{"text":"ok"}, {"text":"unfinished';
    const response = () => new Response('data: '+ JSON.stringify({choices:[{delta:{content:raw},finish_reason:'length'}]}) + '\n\n');
    await assert.rejects(streamReply(response(), signal), /截断/);
    let flagged = false;
    assert.equal(await streamReply(response(),signal,undefined,()=>{flagged=true;}), raw);
    assert.equal(flagged, true);
    assert.deepEqual(parseLenientJson(raw,{salvageTruncated:true}).data.extra.notes, [{text:'ok'}]);
});

test('retry preserves the original actor, manual connection and prompt without sharing local settings', () => {
    const { draftPreview } = require('../src/batch-drafts.cjs');
    const { styleValues } = require('../src/card-style.cjs');
    const draft = draftPreview({plan:{actor:{id:'c'},profile:'p',hint:'h',publicFacts:'f'},items:[],failedSections:[{section:'notes'}]});
    assert.deepEqual(draft.retry, {actor:'c',profile:'p',hint:'h',publicFacts:'f'});
    assert.equal(draft.failedSections[0].section,'notes');
    const style = styleValues({lightApiProfile:'private',onboardingDone:true});
    for(const key of ['lightApiProfile','lightApiTasks','onboardingDone']) assert.ok(!Object.hasOwn(style,key));
});
