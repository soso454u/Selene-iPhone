const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const window = {};
for (const module of ['moon-songs','moon-chart','moon-touch']) {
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

test('a late beat map only changes future notes and keeps a sustained tail intact',()=>{
    const seq=chart.sequence({start:0,origin:0,bpm:100,rate:1,difficulty:normal,seed:1});
    const emitted=Array.from({length:4},()=>seq.next()[0]);
    const snapshot=JSON.stringify(emitted);
    const points=[.1,.6,1.1,1.6,2.1,2.6,3.1,3.6,4.1];
    assert.equal(seq.adopt(points),true);
    assert.equal(seq.peek(),3.6);
    assert.equal(JSON.stringify(emitted),snapshot);
    assert.equal(seq.adopt([.1,.6]),false);
});

test('media clock slews jitter, keeps ordered input time and distinguishes stalls from seeks',()=>{
    const clock=chart.clock(500,1,1.5);
    for(let frame=1;frame<180;frame++) {
        const now=500+frame*1000/60;
        const before=clock.read(now-1000/60);
        assert.equal(clock.update(now,1+frame/40-(frame%3)*.09),'ok');
        const dt=clock.read(now)-before;
        assert(dt>.0229 && dt<.0271);
        assert(clock.read(now-8)<clock.read(now));
    }
    clock.change(3500,1);
    assert.equal(clock.update(4050,6.05),'stall');
    assert.equal(clock.update(4066,16),'seek');
});

test('timed rows support same-lane strikes, chords and playable holds without occupying a reserved lane',()=>{
    const points=Array.from({length:72},(_,i)=>i*.4+(i>=32 ? 3 : 0));
    function generate(difficulty) {
        const seq=chart.sequence({points,start:0,rate:1,difficulty,seed:9});
        const rows=[];
        while (seq.peek()<Infinity) rows.push(seq.next());
        return rows;
    }
    const rows=generate(hard);
    assert.deepEqual(rows,generate(hard));
    assert(rows.some(r=>r.length===2));
    assert(rows.some((r,i)=>i && rows[i-1][0].lane===r[0].lane));
    assert(rows.some(r=>r[0].path));
    assert(generate(easy).every(r=>r.length===1 && r[0].kind==='tap'));
    for(const row of rows) {
        const note=row[0];
        assert.equal(new Set(row.map(n=>n.lane)).size,row.length);
        assert(points.includes(note.time) && points.includes(note.end));
        assert(note.end-note.time <= (note.gates?.length>2 ? 2.8 : 1.61));
        for(const n of rows.flat()) {
            if(n.time>note.time && n.time<=note.end) assert.notEqual(n.lane,note.lane);
        }
    }
});

test('linked slides alternate directions on real beats and score once at the final gate',()=>{
    for (const difficulty of [normal,hard]) {
        const points=Array.from({length:500},(_,i)=>i*.4+(i%2)*.05);
        const seq=chart.sequence({points,start:0,rate:1,difficulty,seed:7});
        const routes=new Set(), chords=new Set();
        while (seq.peek()<Infinity) {
            const [n,other]=seq.next();
            if (other) chords.add(Math.abs(n.lane-other.lane));
            if (!n.path) continue;
            const directions=n.gates.map((gate,i)=>{
                assert.equal(gate,points[points.indexOf(n.time)+1+i]);
                const dx=n.path[i+1]-n.path[i];
                assert.equal(Math.abs(dx),1);
                assert(n.path[i+1]>=0 && n.path[i+1]<4);
                return dx>0 ? 'R' : 'L';
            });
            routes.add(directions.join(''));
            assert.equal(n.end,n.gates.at(-1));
            assert(seq.peek()>n.end);
            for (const id of [1,'KeyF']) {
                let hits=0;
                const g=window.SeleneMoonTouch.createGesture(()=>hits++,()=>{});
                g.start(id,n,n.time,n.lane,0,1);
                for (let i=0;i<directions.length;i++) {
                    assert.equal(hits,0);
                    if (id===1) g.move(id,n.gates[i],n.path[i+1],0);
                    else assert(g.arrow(directions[i]==='R' ? 'ArrowRight' : 'ArrowLeft',n.gates[i]));
                }
                g.release(id,n.end);
                g.tick(n.end+.3);
                assert.equal(hits,1);
            }
        }
        for (const route of ['LL','RR','LRL','RLR','LRLR','RLRL']) assert(routes.has(route),route);
        assert(chords.has(2) && chords.has(1) && chords.has(3));
    }
});

test('a reversal cannot be skipped by parking on the last lane',()=>{
    const note={kind:'right',time:0,end:1.5,lane:0,path:[0,1,0,1],gates:[.5,1,1.5]};
    const g=window.SeleneMoonTouch.createGesture(()=>assert.fail('skipped the return'),()=>{});
    g.start(1,note,0,0,0,1);
    g.move(1,.5,1,0);
    g.move(1,1,1,0);
    g.tick(1.2);
    assert(!g.has(1));
});

test('independent fingers, hold cancellation, wrong-way and skipped slide nodes',()=>{
    const hits=[];
    const g=window.SeleneMoonTouch.createGesture(n=>hits.push(n.lane),()=>{});
    const hold={time:0,end:1,lane:0,kind:'hold'};
    g.start(1,hold,0,0,0,1);
    for(const lane of [1,1,3,2]) g.start(2,{lane,kind:'tap',time:.4},.4,lane,0,1);
    assert.deepEqual(hits,[1,1,3,2]);
    g.tick(1);
    assert.deepEqual(hits,[1,1,3,2,0]);
    g.start(1,hold,0,0,0,1);
    g.release(1,.98,true);
    g.tick(1);
    const slide={time:1,gates:[1.5,2],end:2,path:[2,1,0],lane:2,kind:'left'};
    g.start(4,slide,1,2,0,1);
    g.move(4,1.5,3,0);
    g.start(5,slide,1,2,0,1);
    g.move(5,2,0,0);
    g.release(5,2);
    assert.equal(hits.length,5);
    g.start(6,slide,1,2,0,1);
    g.move(6,1.48,2.02,0); // Finger still on the straight portion.
    g.move(6,1.5,1,0);
    g.move(6,1.99,1,0);
    g.move(6,2,0,0);
    assert.deepEqual(hits,[1,1,3,2,0,2]);
});

test('only a successful early hold release needs a tail fade',()=>{
    const releases=[];
    const g=window.SeleneMoonTouch.createGesture((n,delta,early)=>releases.push(early),()=>{});
    const hold={time:0,end:1,lane:1,kind:'hold'};
    g.start(1,hold,0,1,0,1);
    g.release(1,.90);
    g.start(2,hold,0,1,0,1);
    g.release(2,.96);
    g.tick(1);
    g.start(3,hold,0,1,0,1);
    g.tick(1);
    g.release(3,1.01);
    assert.deepEqual(releases,[true,false]);
});

test('slide light follows the latest sample each tick without advancing the gates',()=>{
    for (const dir of [-1,1]) {
        const lane=dir>0 ? 0 : 3;
        const slide={time:1,gates:[1.5,2],end:2,path:[lane,lane+dir,lane+2*dir],lane,kind:dir>0?'right':'left'};
        const hits=[], offsets=[];
        const g=window.SeleneMoonTouch.createGesture(n=>hits.push(n),()=>{},(_,x)=>offsets.push(x));
        g.start(1,slide,1,lane,0,1);
        g.move(1,1.41,lane+dir*.25,0);
        g.move(1,1.42,lane+dir*.5,0);
        g.tick(1.43);
        g.tick(1.44);
        assert.deepEqual(offsets,[dir*.5]);
        g.move(1,1.5,lane+dir,0);
        g.move(1,1.9,lane+dir*1.5,0);
        g.tick(1.91);
        assert.deepEqual(offsets,[dir*.5,dir*1.5]);
        assert.equal(hits.length,0);
        g.move(1,2,lane+dir*2,0);
        g.release(1,2);
        g.tick(2.1);
        assert.deepEqual(hits,[slide]);
        assert.equal(offsets.length,2);
    }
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

test('resting touches cross each slide gate only while still in position',()=>{
    for (const rate of [.75,1,1.5]) {
        const hits=[], pads=[];
        const g=window.SeleneMoonTouch.createGesture(n=>hits.push(n), (lane,kind)=>{if(kind) pads.push(lane);});
        const slide={time:0,gates:[rate,2*rate],end:2*rate,path:[0,1,2],lane:0,kind:'right'};
        g.start(1,slide,0,0,0,rate);
        g.move(1,.7*rate,1,0);
        g.move(1,.8*rate,.3,0);
        g.tick(.9*rate);
        assert.deepEqual(pads,[0]);
        g.release(1,.91*rate,true);
        g.start(2,slide,0,0,0,rate);
        g.move(2,.75*rate,1,0);
        g.tick(.8*rate);
        assert.deepEqual(pads,[0,0]);
        g.tick(.82*rate);
        assert.deepEqual(pads,[0,0,1]);
        g.move(2,1.75*rate,2,0);
        g.tick(1.8*rate);
        assert.equal(hits.length,0);
        g.tick(1.82*rate);
        g.release(2,2*rate);
        g.tick(2.1*rate);
        assert.deepEqual(hits,[slide]);
    }
});

test('Moon Keys keeps replacement scores separate from retired slots',()=>{
    const songs=window.SeleneMoonChapters.flatMap(group=>group.songs);
    const keys=songs.map(([, ,key],slot)=>key ?? slot);
    assert.equal(new Set(keys).size,songs.length);
    assert.equal(new Set(songs.map(([title,artist])=>title+'|'+artist)).size,songs.length);
    for (const retired of [8,14,17,25,55,59,68,92,104,140]) assert(!keys.includes(retired));
    assert.equal(keys[0],0);
    assert.equal(keys[159],159);
});
