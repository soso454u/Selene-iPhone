const { mkdirSync, readFileSync, writeFileSync, renameSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');

const root = join(__dirname, '..');
const { version, fixedVersion = version, fixedCommit } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (require('../src/about.cjs').RELEASES[0]?.version !== version) throw new Error('请先在 src/about.cjs 更新作者说明中的本次版本日志，再构建发布。');
const modules = ['image-v2', 'image-v3', 'story-social', 'image-styles', 'image-settings', 'image-adapter', 'image-prompt', 'story-images', 'batch-context', 'home-layout', 'launcher-icons', 'icons', 'app-catalog', 'home-widgets', 'home-editing', 'home-view', 'phone-viewport', 'social-counts', 'social-views', 'batch-drafts', 'user-guide', 'extra-data', 'fortune', 'story-calendar', 'extra-apps', 'real-link', 'real-app', 'image-preferences', 'image-upload', 'domain', 'wallet', 'life-data', 'countdown', 'story-weather', 'story-auto', 'life-story', 'batch-phone', 'life-apps', 'event-merge', 'conversations', 'event-index', 'request-queue', 'storage', 'portable', 'story-sources', 'story-time', 'chat-time', 'dom-patch', 'sync', 'image-rules', 'phone-preset', 'host', 'api-profiles', 'wallpapers', 'backgrounds', 'character-phone', 'context', 'contact-scan', 'lunar-art', 'skins', 'home-board', 'api', 'resources', 'media', 'cloud', 'card-style', 'photos', 'image-service', 'music-island', 'call-island', 'music-app', 'camera-app', 'browser-app', 'about', 'ui', 'roulette-preset', 'main'];
const definitions = modules.map(name => `${JSON.stringify(`./${name}.cjs`)}: function(module,exports,require){\n${readFileSync(join(root, 'src', `${name}.cjs`), 'utf8')}\n}`);
definitions.push(`"./bundled.cjs":function(module){module.exports=${JSON.stringify({ version, worldbook: JSON.parse(readFileSync(join(root, 'iMessage世界书.json'), 'utf8')), regexes: JSON.parse(readFileSync(join(root, 'regex-imessage-native.json'), 'utf8')), socialRegexes: JSON.parse(readFileSync(join(root, 'regex-social-story-weibo.json'), 'utf8')) })}}`);
definitions.push(`"./style.cjs":function(module){module.exports=${JSON.stringify(readFileSync(join(root, 'src', 'phone.css'), 'utf8') + '\n' + readFileSync(join(root, 'src', 'skins.css'), 'utf8'))} + ${JSON.stringify(['launcher.css','app-pages.css'].map(file => readFileSync(join(root,'src',file),'utf8')).join('\n'))}}`);
mkdirSync(join(root, 'dist'), { recursive: true });
const games = require('../mini-games-pack/build.cjs')(join(root, 'dist', 'games'));
definitions.push(...games.modules);
const bundle = loader => `;(function(){\n'use strict';\nconst modules={${[...definitions, loader].join(',\n')}};\nconst cache=Object.create(null);\nfunction load(id){if(!cache[id]){const module=cache[id]={exports:{}};modules[id](module,module.exports,load);}return cache[id].exports;}\nload('./main.cjs').start(window);\n})();\n`;
const script = bundle(games.online);
const buildId = createHash('sha256').update(script).digest('hex').slice(0, 12);
const output = `// Selene build: ${buildId}\n${script}`;
// A side-effect-only bundle also runs as an ES module, so remote imports use
// exactly the same implementation and persistent storage as the pasted script.
const standalone = `// Selene build: ${buildId} (standalone)\n${bundle(games.embedded)}`;
const outputs = ['Selene手机.js', '外置小手机.js'].map(name => ({ path: join(root, 'dist', name), content: standalone }));
outputs.push({ path: join(root, 'dist', 'index.js'), content: output }, ...games.outputs);
outputs.push({ path: join(root, '使用说明书.md'), content: require('../src/user-guide.cjs').manualMarkdown(version) });
const fixedRef = fixedCommit?.version === fixedVersion && /^[0-9a-f]{40}$/.test(fixedCommit.sha) ? fixedCommit.sha : `v${fixedVersion}`;
const fixedRemoteUrl = `https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@${fixedRef}/dist/index.js`;
// Keep the copyable README code block identical to the generated fixed entry.
const readmePath = join(root, 'README.md');
const readme = readFileSync(readmePath, 'utf8');
const marker = /<!-- selene-fixed-start -->[\s\S]*?<!-- selene-fixed-end -->/;
if (!marker.test(readme)) throw new Error('README 缺少固定版本入口标记');
const fixedBlock = `<!-- selene-fixed-start -->\n\`\`\`js\nimport '${fixedRemoteUrl}';\n\`\`\`\n\n当前版本：**v${version}**。${fixedVersion === version ? '直接点击代码块右上角复制即可，无需手动填写版本号。' : '固定入口版本为 v' + fixedVersion + '。'}${fixedRef === `v${fixedVersion}` ? '' : '本入口固定到对应版本的 Git 提交。'}固定版本不会自动跟随后续更新；升级时复制这里的新入口，也可以直接复制[当前固定版本入口文件](dist/import.js)。\n<!-- selene-fixed-end -->`;
const updatedReadme = readme.replace(marker, fixedBlock);
if (updatedReadme !== readme) outputs.push({ path: readmePath, content: updatedReadme });
const latestRemoteUrl = 'https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@main/dist/index.js';
outputs.push({ path: join(root, 'dist', 'import.js'), content: `// Selene手机 v${fixedVersion} · 固定版本入口\n// 固定使用 v${fixedVersion}；升级时复制 README 的新入口。\nimport '${fixedRemoteUrl}';\n` });
outputs.push({ path: join(root, 'dist', 'import-auto.js'), content: `// Selene手机 · 自动更新入口（跟随 main）\n// 新版推送到 main 后，等待 CDN 缓存刷新，再重新启用脚本或刷新酒馆。\nimport '${latestRemoteUrl}';\n` });
for (const { path, content } of outputs) writeFileSync(`${path}.tmp`, content);
for (const { path } of outputs) renameSync(`${path}.tmp`, path);
for (const { path, content } of outputs) if (!readFileSync(path).equals(Buffer.from(content))) throw new Error(`成品写入校验失败：${path}`);
console.log(`Selene v${version} build ${buildId}: 两份离线脚本、按需入口、游戏分包与两个远程导入入口写入并回读校验通过。`);

const latest = join(root, 'iMessage线上规则', '最新版');
mkdirSync(latest, { recursive: true });
for (const name of ['regex-imessage-native.json', 'regex-social-story-weibo.json', 'iMessage世界书.json']) writeFileSync(join(latest, name), readFileSync(join(root, name)));
