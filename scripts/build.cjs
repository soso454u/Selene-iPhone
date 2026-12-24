const { mkdirSync, readFileSync, writeFileSync, renameSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');

const root = join(__dirname, '..');
const { version, fixedVersion = version, fixedCommit } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const aboutInfo = require('../src/about.cjs');
if (aboutInfo.RELEASES[0]?.version !== version) throw new Error('请先在 src/about.cjs 更新作者说明中的本次版本日志，再构建发布。');
const modules = ['onboarding', 'updater', 'chunk-loader', 'image-v2', 'image-v3', 'story-social', 'image-styles', 'image-settings', 'image-adapter', 'image-prompt', 'story-images', 'batch-context', 'home-layout', 'launcher-icons', 'icons', 'app-catalog', 'home-widgets', 'home-editing', 'home-view', 'phone-viewport', 'social-counts', 'social-views', 'batch-drafts', 'user-guide', 'extra-data', 'fortune', 'story-calendar', 'extra-apps', 'real-link', 'real-app', 'image-preferences', 'image-upload', 'domain', 'wallet', 'life-data', 'countdown', 'story-weather', 'story-auto', 'life-story', 'batch-phone', 'life-apps', 'event-merge', 'conversations', 'event-index', 'request-queue', 'storage', 'portable', 'story-sources', 'story-time', 'chat-time', 'dom-patch', 'sync', 'image-rules', 'phone-preset', 'host', 'api-profiles', 'wallpapers', 'backgrounds', 'character-phone', 'context', 'contact-scan', 'lunar-art', 'skins', 'home-board', 'api', 'resources', 'media', 'cloud', 'card-style', 'photos', 'image-service', 'music-island', 'call-island', 'music-app', 'camera-app', 'browser-app', 'about', 'ui', 'roulette-preset', 'main'];
const define = name => `${JSON.stringify(`./${name}.cjs`)}: function(module,exports,require){\n${readFileSync(join(root, 'src', `${name}.cjs`), 'utf8')}\n}`;
const guideModules = ['user-guide', 'about'];
const definitions = modules.filter(name => !guideModules.includes(name)).map(define);
const { worldbook, regexes, socialRegexes } = require('../src/bundled.cjs');
const bundled = data => `"./bundled.cjs":function(module){module.exports=${JSON.stringify({ version, ...data })}}`;
const standaloneData = [bundled({ worldbook, regexes, socialRegexes }), ...guideModules.map(define)];
const controls = socialRegexes.find(rule => rule.replaceString.startsWith('<button type="button" aria-label="$1" class="sn-count"'));
if (!controls) throw new Error('缺少社交卡片互动模板');
const onlineData = [bundled({ online: true, stickers: require('../src/media.cjs').STICKERS, socialRegexes: [controls] })];
definitions.push(`"./style.cjs":function(module){module.exports=${JSON.stringify(readFileSync(join(root, 'src', 'phone.css'), 'utf8') + '\n' + readFileSync(join(root, 'src', 'skins.css'), 'utf8'))} + ${JSON.stringify(['launcher.css','app-pages.css'].map(file => readFileSync(join(root,'src',file),'utf8')).join('\n'))}}`);
mkdirSync(join(root, 'dist', 'chunks'), { recursive: true });
const games = require('../mini-games-pack/build.cjs')(join(root, 'dist', 'games'));
definitions.push(...games.modules);
const bundle = (loader, data) => `;(function(){\n'use strict';\nconst modules={${[...definitions, ...data, loader].join(',\n')}};\nconst cache=Object.create(null);\nfunction load(id){if(!cache[id]){const module=cache[id]={exports:{}};modules[id](module,module.exports,load);}return cache[id].exports;}\nload('./main.cjs').start(window);\n})();\n`;
const script = bundle(games.online, onlineData);
const buildId = createHash('sha256').update(script).digest('hex').slice(0, 12);
const output = `// Selene build: ${buildId}\n${script}`;
// A side-effect-only bundle also runs as an ES module, so remote imports use
// exactly the same implementation and persistent storage as the pasted script.
const standalone = `// Selene build: ${buildId} (standalone)\n${bundle(games.embedded, standaloneData)}`;
const outputs = ['Selene手机.js', '外置小手机.js'].map(name => ({ path: join(root, 'dist', name), content: standalone }));
outputs.push({ path: join(root, 'dist', 'index.js'), content: output }, ...games.outputs);

// Emit on-demand low-frequency ES chunks for external/lazy consumers.
const chunkSources = [
    ['user-guide', `export default ${JSON.stringify({ ...aboutInfo, RELEASES: aboutInfo.RELEASES.slice(0, 4) })};\n`],
    ['linkage', `export default ${JSON.stringify({ worldbook, regexes, socialRegexes })};\n`],
];
const chunkManifest = {};
for (const [chunkName, chunkContent] of chunkSources) {
    const hash = createHash('sha256').update(chunkContent).digest('hex').slice(0, 10);
    chunkManifest[chunkName] = { file: `dist/chunks/${chunkName}.js`, hash };
    outputs.push({ path: join(root, 'dist', 'chunks', `${chunkName}.js`), content: chunkContent });
}

outputs.push({ path: join(root, '使用说明书.md'), content: require('../src/user-guide.cjs').manualMarkdown(version) });
const fixedRef = fixedCommit?.version === fixedVersion && /^[0-9a-f]{40}$/.test(fixedCommit.sha) ? fixedCommit.sha : `v${fixedVersion}`;
const PROTO = 'https://';
const REPO_OWNER = 'soso454u';
const REPO_NAME = 'Selene-iPhone';
const REPO_SLUG = `${REPO_OWNER}/${REPO_NAME}`;
const CDN_HOSTS = ['gcore.jsdelivr.net', 'fastly.jsdelivr.net', 'cdn.jsdelivr.net'];
const fixedRemoteUrl = `${PROTO}${CDN_HOSTS[0]}/gh/${REPO_SLUG}@${fixedRef}/dist/index.js`;
// Keep the copyable README code block identical to the generated fixed entry.
const readmePath = join(root, 'README.md');
const readme = readFileSync(readmePath, 'utf8');
const marker = /<!-- selene-fixed-start -->[\s\S]*?<!-- selene-fixed-end -->/;
if (!marker.test(readme)) throw new Error('README 缺少固定版本入口标记');
const fixedBlock = `<!-- selene-fixed-start -->\n\`\`\`js\nimport '${fixedRemoteUrl}';\n\`\`\`\n\n当前版本：**v${version}**。${fixedVersion === version ? '直接点击代码块右上角复制即可，无需手动填写版本号。' : '固定入口版本为 v' + fixedVersion + '。'}${fixedRef === `v${fixedVersion}` ? '' : '本入口固定到对应版本的 Git 提交。'}固定版本不会自动跟随后续更新；升级时复制这里的新入口，也可以直接复制[当前固定版本入口文件](dist/import.js)。\n<!-- selene-fixed-end -->`;
const updatedReadme = readme.replace(marker, fixedBlock);
if (updatedReadme !== readme) outputs.push({ path: readmePath, content: updatedReadme });
const autoSnippet = require('../src/updater.cjs').buildBootstrapImportSnippet();
const manifest = {
    name: REPO_NAME,
    version,
    fixedVersion,
    ref: fixedRef,
    entry: 'dist/index.js',
    buildId,
    releaseDate: aboutInfo.RELEASES[0]?.date || '',
    changelog: aboutInfo.RELEASES[0]?.changes || [],
    cdnHosts: CDN_HOSTS,
    chunks: chunkManifest,
};
outputs.push({ path: join(root, 'dist', 'manifest.json'), content: JSON.stringify(manifest, null, 2) + '\n' });
const loaderScript = `// Selene手机 · 轻量引导壳（Bootstrap Loader）+ 多源回退
// 启动时通过短缓存 manifest.json 解析最新不可变 @vX.Y.Z 资源，绕开 @main 长缓存并在多 CDN 间自动回退。
;(async function seleneBootstrap() {
  'use strict';
  const PROTO = 'https://';
  const REPO = '${REPO_SLUG}';
  const CDN_HOSTS = ${JSON.stringify(CDN_HOSTS)};
  const RAW = PROTO + 'raw.githubusercontent.com/' + REPO + '/main/dist/manifest.json';
  const bucket = Math.floor(Date.now() / 300000);

  async function fetchManifest(url) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
    try {
      const res = await fetch(url, { cache: 'no-store', ...(controller ? { signal: controller.signal } : {}) });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.entry === 'dist/index.js' && /^v[0-9]+[.][0-9]+[.][0-9]+$/.test(data.ref) && data.ref === 'v' + data.version ? data : null;
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const manifestUrls = [
    RAW + '?t=' + bucket,
    ...CDN_HOSTS.map(h => PROTO + h + '/gh/' + REPO + '@main/dist/manifest.json?t=' + bucket),
  ];
  let ref = 'main';
  const entry = 'dist/index.js';
  for (const url of manifestUrls) {
    const data = await fetchManifest(url);
    if (data) { ref = data.ref; break; }
  }

  const entryUrls = [
    ...CDN_HOSTS.map(h => PROTO + h + '/gh/' + REPO + '@' + ref + '/' + entry),
  ];
  if (ref !== 'main') {
    entryUrls.push(...CDN_HOSTS.map(h => PROTO + h + '/gh/' + REPO + '@main/' + entry));
  }

  let lastErr = null;
  for (const url of entryUrls) {
    try {
      await import(url);
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  console.error('[Selene Bootstrap] 所有 CDN 源均加载失败：', lastErr);
})();
`;
outputs.push({ path: join(root, 'dist', 'loader.js'), content: loaderScript });
outputs.push({ path: join(root, 'dist', 'import.js'), content: `// Selene手机 v${fixedVersion} · 固定版本入口\n// 固定使用 v${fixedVersion}；升级时复制 README 的新入口。\nimport '${fixedRemoteUrl}';\n` });
outputs.push({ path: join(root, 'dist', 'import-auto.js'), content: `// Selene手机 · 自动更新入口（刷新酒馆时检查版本清单）\n${autoSnippet}\n` });
for (const { path, content } of outputs) writeFileSync(`${path}.tmp`, content);
for (const { path } of outputs) renameSync(`${path}.tmp`, path);
for (const { path, content } of outputs) if (!readFileSync(path).equals(Buffer.from(content))) throw new Error(`成品写入校验失败：${path}`);
console.log(`Selene v${version} build ${buildId}: 两份离线脚本、按需入口、引导壳、manifest、低频分包与游戏分包写入并回读校验通过。`);

const latest = join(root, 'iMessage线上规则', '最新版');
mkdirSync(latest, { recursive: true });
for (const name of ['regex-imessage-native.json', 'regex-social-story-weibo.json', 'iMessage世界书.json']) writeFileSync(join(latest, name), readFileSync(join(root, name)));
const presetsDir = join(root, 'presets');
mkdirSync(presetsDir, { recursive: true });
for (const name of ['regex-imessage-native.json', 'regex-social-story-weibo.json', 'iMessage世界书.json', 'imessage-native-preview.html']) {
    writeFileSync(join(presetsDir, name), readFileSync(join(root, name)));
}
