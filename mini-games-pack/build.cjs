// The remote entry imports ESM chunks relative to itself. The two copy/paste
// entries have no URL, so carry the same factories and embedded image data.
const { readFileSync, readdirSync, mkdirSync } = require('node:fs');
const { join, extname } = require('node:path');
const { createHash } = require('node:crypto');
const read = file => readFileSync(join(__dirname, file), 'utf8');
const gameIds = readdirSync(join(__dirname, 'games')).filter(f => f.endsWith('.js') && !['homestead.js','avatar-maker.js'].includes(f)).map(f => f.slice(0,-3)).sort();

// Only the registration literals and score formatters belong in the lobby.
// Level generation, sprite caches and game closures stay in their own chunks.
function catalog() {
    const cards = gameIds.map(id => {
        const fields = read(`games/${id}.js`).match(/\.MG_GAMES\[[^\]]+\] = \{([\s\S]*?)\n    create: /)?.[1];
        if (!fields || !fields.includes('formatStat:')) throw Error(`无法读取游戏卡片 ${id}`);
        return `window.MG_GAMES['${id}'] = {${fields}};`;
    });
    return `const GAME_ID='rhythm-dungeon', campaign=window.SeleneDungeonCampaign, MAX_FLOOR=campaign.total;
const LEVELS={length:300}, TOTAL_LEVELS=300, fmt=n=>(Math.floor(n)||0).toLocaleString('en-US');
${cards.join('\n')}`;
}

module.exports = function buildGames(dir) {
    const files = new Map(), images = new Set();
    const css = read('games.css').replace("url('./assets/farm-bg.jpg'), ", ''); // obsolete fallback, absent in the pack
    const buddyCSS = css.slice(css.indexOf('.fb-root {'), css.indexOf('.mg-pet-info-box {'));
    // Resolve CommonJS locally so neither the authority nor Three touches the tavern window.
    function library(name, file, license = '') {
        return `/* ${license} */
window.${name} = (function(module){const exports=module.exports;
${read(file)}
return module.exports; })({exports:{}});`;
    }
    const scripts = names => names.map(name => {
        if (name === 'roulette-core') return library('RouletteCore','../demon-roulette/core.cjs');
        return read(name + '.js');
    }).join('\n;\n');
    function chunk(key, names, styles = [], extra = '') {
        const style = styles.map(name => name === 'base' ? css.replace(buddyCSS,'') : name === 'buddy' ? buddyCSS : read('styles/' + name + '.css')).join('\n');
        const code = scripts(names).replace(/'\.\/assets\/([\w.-]+)'/g, (_, file) => `asset('${file}')`)
            .replace(/src="\.\/assets\/([\w.-]+)"/g, (_, file, offset, text) => {
                const line = text.slice(text.lastIndexOf('\n', offset), offset);
                return line.includes("return '") ? `src="' + asset('${file}') + '"` : `src="\${asset('${file}')}"`;
            });
        for (const match of (code + style).matchAll(/(?:asset\('|\.\.?\/assets\/)([\w.-]+)/g)) images.add(match[1]);
        files.set(key, `function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){\n${style ? `addStyle(${JSON.stringify(style)}.replace(/\\.\\.?\\/assets\\/([\\w.-]+)/g,(_,file)=>asset(file)));` : ''}\n${code}\n${extra}\n}`);
    }
    chunk('pets', ['drops','floating-buddy'], ['buddy']);
    chunk('base', ['shared/ui-icons','badges','anticheat'], ['base','pets','collection']);
    chunk('doll', ['shared/doll-parts','shared/doll-hair','shared/pixel-doll','shared/wardrobe-roll','shared/vector-doll','games/avatar-maker']);
    chunk('arcade', ['shared/dungeon-campaign','game-center'], ['arcade-lobby'], catalog());
    chunk('farm', ['shared/farm-activities','games/homestead','farm-app'], ['farm']);
    chunk('kitchen', ['shared/bistro-art','shared/bistro-dishes','shared/bistro-orders','kitchen-app'], ['kitchen']);
    chunk('atelier', ['avatar-app']);
    chunk('blindbox', ['blindbox-app']);
    chunk('controls', ['shared/pixel-kit','shared/swipe'], ['casual-games','pixel-games']);
    for (const id of gameIds) {
        if (id === 'demon-roulette') {
            chunk(id, ['roulette-core','shared/roulette-minds','shared/roulette-players','shared/roulette-table','shared/roulette-online','shared/roulette-online-table','shared/roulette-seats','shared/roulette-scene','games/demon-roulette'], [id]);
            continue;
        }
        const deps = id === 'moon-keys' ? ['shared/moon-songs','shared/moon-chart','shared/moon-touch','shared/moon-art','shared/moon-stage','shared/moon-roll'] : id === 'subway-runner' ? ['shared/runner-art'] : id === 'jigsaw' ? ['shared/scenery'] : [];
        chunk(id, [...deps, `games/${id}`], id === 'subway-runner' ? ['runner'] : id === 'moon-keys' ? ['moon-keys'] : []);
    }
    mkdirSync(join(dir, 'assets'), { recursive: true });
    const data = {}, assets = [];
    for (const file of images) {
        const path = join(__dirname, 'assets', file);
        const content = readFileSync(path);
        assets.push({path:join(dir,'assets',file),content});
        const mime = extname(file) === '.svg' ? 'svg+xml' : extname(file).slice(1);
        data[file] = `data:image/${mime};base64,${content.toString('base64')}`;
    }
    const outputs = Array.from(files, ([name, code]) => ({ path: join(dir, name+'.js'), content: `const asset=file=>new URL('./assets/'+file,import.meta.url).href;\nexport default ${code}\n` }));
    // Only these two games can request a scene. Both resolve to the same ESM
    // instance, including in the pasted script where import.meta.url is absent.
    const visual = 'visual', engine = 'selene-0.2.2';
    const three = library('THREE','vendor/three-0.160.1.min.js',read('vendor/three.LICENSE'));
    const modules3D = [...readdirSync(join(__dirname,visual)).filter(f=>f.endsWith('.js')),
        ...readdirSync(join(__dirname,visual,engine)).filter(f=>f.endsWith('.js')).map(f=>engine+'/'+f)];
    for (const file of modules3D) outputs.push({path:join(dir,visual,file),content:read(visual+'/'+file)});
    outputs.push({path:join(dir,visual,'three-0.160.1.js'),content:`const window={};\n${three}\nexport default window.THREE;\n`});
    assets.push({path:join(dir,visual,'salon.jpg'),content:readFileSync(join(__dirname,visual,'salon.jpg'))});
    const art = join(visual,engine,'ready');
    mkdirSync(join(dir,art),{recursive:true});
    for (const file of readdirSync(join(__dirname,art)).filter(f=>f.endsWith('.webp'))) {
        assets.push({path:join(dir,art,file),content:readFileSync(join(__dirname,art,file))});
    }
    const hash = createHash('sha256').update(JSON.stringify(outputs.map(o=>o.content))).update(JSON.stringify(data)).digest('hex').slice(0,12);
    const modules = ['apps','phone'].map(id => `"../mini-games-pack/${id}.cjs":function(module,exports,require){\n${read(id+'.cjs')}\n}`);
    const factory = body => `"./game-loader.cjs":function(module){${body}}`;
    const online = factory(`module.exports=async name=>(await import('./games/'+name+'.js?v=${hash}')).default;
module.exports.visual=name=>import('./games/visual/'+name+'.js?v=${hash}');`);
    const remote = 'https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@v'+require('../package.json').version+'/dist/games/';
    const embedded = factory(`const images=${JSON.stringify(data)},asset=file=>images[file];\nconst modules={${Array.from(files, ([k,v])=>`'${k}':${v}`).join(',\n')}};module.exports=async name=>modules[name];
module.exports.visual=name=>import('${remote}visual/'+name+'.js?v=${hash}');`);
    return { outputs: [...outputs, ...assets], modules, online, embedded };
};
