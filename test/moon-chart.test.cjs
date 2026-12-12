const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const window = {};
for (const module of ['moon-songs','moon-chart']) {
    runInNewContext(readFileSync(join(__dirname,'../mini-games-pack/shared',module+'.js'),'utf8'),{window});
}
const chart = window.SeleneMoonChart;
const [easy,normal,hard] = chart.difficulties;

test('Moon Keys retains detected times and scales note density without changing song speed',()=>{
    const pulses = Array.from({length:32},(_,i)=>.37+i*.5);
    const outputs = [easy,normal,hard].map(mode=>chart.arrange(pulses,null,1,mode));
    assert.deepEqual(Array.from(outputs[0]),pulses.filter((_,i)=>i%2===0));
    assert.deepEqual(Array.from(outputs[1]),pulses);
    assert(outputs[2].length > outputs[1].length);
    assert(pulses.every(t=>outputs[2].includes(t)));
    assert(chart.difficulties.every((d,i,modes)=>!i || d.step>modes[i-1].step));
});

test('Moon Keys maps tempo changes, gaps and playback rates for all chapter settings',()=>{
    const points = [.6];
    for(let i=1;i<64;i++) points.push(points[i-1]+(i===32 ? 3 : .63-.004*i));
    for(const [chapter,group] of window.SeleneMoonChapters.entries()) {
        assert.equal(group.songs.length,10);
        for(const mode of [false,easy,normal,hard]) for(const speed of [.75,1,1.5,2]) {
            const out=chart.arrange(points,{gap:.76-chapter*.035},speed,mode);
            assert(out.every((t,i)=>!i || (t-out[i-1])/speed >= .22-1e-8));
            assert(!out.some(t=>t>points[31] && t<points[32]));
            assert(out.every(t=>points.includes(t) || ((!mode || mode===hard) &&
                points.some((n,i)=>n+(points[i+1]-n)/2===t))));
        }
    }
});

test('a late beat map keeps the active note in place and picks up future media beats',()=>{
    const points=[.1,.6,1.1,1.6,2.1,2.6,3.1,3.6];
    const result=chart.join(points,1.35,1,3,t=>t/.6,i=>i*.6);
    assert.equal(result.chart[result.target],3*.6);
    assert.deepEqual(Array.from(result.chart.slice(-3)),[2.6,3.1,3.6]);
    assert.equal(chart.join(points,5,1,9,t=>t/.6,i=>i*.6),null);
});

test('free play keeps every beat of a 120 BPM song even in the first chapter',()=>{
    const beats = Array.from({length:32},(_,i)=>.1+i*.5);
    assert.deepEqual(Array.from(chart.arrange(beats,{gap:.76},1,false)),beats);
});

test('free speed presets add half beats on regular slow passages, without filling rests',()=>{
    const slow=[0,.75,1.5,2.25,6,6.75,7.5];
    const level={gap:.76};
    const [standard,quick,turbo]=chart.speeds;
    assert.deepEqual(Array.from(chart.arrange(slow,level,1,false,standard)),slow);
    const out=chart.arrange(slow,level,1,false,quick);
    assert(out.includes(.375) && out.includes(7.125));
    assert(!out.some(t=>t>2.25 && t<6));
    const song=[0,.5,1,1.5,2,2.5];
    assert.equal(chart.arrange(song,level,1,false,turbo).length,11);
    assert.equal(chart.arrange(song,null,1,false,turbo).length,11);
});
