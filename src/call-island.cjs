// UI-only call controller. One session, one timer; no audio or external calls.
class CallIsland {
    constructor(phone) {
        this.phone=phone;this.host=phone.host;this.doc=phone.doc;this.camera=phone.camera;
        this.badge=phone.el('span','call-island-badge');this.badge.hidden=true;this.camera.append(this.badge);
        this.card=phone.el('section','music-card call-island-card');this.card.hidden=true;
        this.title=phone.el('strong','call-island-title');this.detail=phone.el('small','call-island-detail');
        this.accept=phone.button('接听',()=>this.answer(),'call-accept');this.end=phone.button('拒接',()=>this.finish(),'call-end');
        this.card.append(phone.el('div','call-island-info',phone.icon('phoneCalls'),phone.el('div','',this.title,this.detail)),phone.el('div','call-island-actions',this.accept,this.end));
        phone.panel.append(this.card);
        this.click=event=>{if(!this.session)return;event.stopPropagation();this.card.hidden=!this.card.hidden;};
        this.key=event=>{if(!this.session||!['Enter',' ','Escape'].includes(event.key))return;event.preventDefault();event.stopPropagation();if(event.key==='Escape')this.card.hidden=true;else this.card.hidden=!this.card.hidden;};
        this.hide=()=>{if(this.doc.hidden)this.cancel();};
        this.camera.addEventListener('click',this.click);this.camera.addEventListener('keydown',this.key);
        this.doc.addEventListener('visibilitychange',this.hide);
    }
    valid(state=this.phone.state) {
        const call=this.session;
        return !!(call&&this.phone.visible&&!this.doc.hidden&&state?.scope===call.scope&&state.trail?.tail===call.tail&&(!state.valid||state.valid()));
    }
    check(state=this.phone.state) { if(this.session&&!this.valid(state))this.cancel(); }
    start(state,peer,direction,summary='') {
        if(this.session||!this.phone.visible||this.doc.hidden||!state?.valid?.()||!peer)return false;
        this.session={scope:state.scope,tail:state.trail.tail,peer:peer.id,name:peer.name,direction,summary:String(summary).slice(0,100),phase:direction==='incoming'?'ringing':'active',started:Date.now()};
        this.phone.musicIsland.setCallActive(true);this.camera.classList.add('call-active');this.badge.hidden=false;this.card.hidden=false;
        this.camera.setAttribute('aria-label','剧情通话');this.camera.tabIndex=0;this.tick();return true;
    }
    answer() {
        if(!this.valid()||this.session.phase!=='ringing')return this.check();
        this.session.phase='active';this.session.started=Date.now();this.tick();
    }
    tick(){
        this.host.clearTimeout(this.timer);this.timer=null;
        if(!this.valid()){this.cancel();return;}
        const call=this.session,seconds=Math.floor((Date.now()-call.started)/1000);
        if(call.phase==='ringing'&&seconds>=30){this.finish('未接听');return;}
        if(call.phase==='active'&&seconds>=86400){this.finish('已接听');return;}
        const label=call.phase==='ringing'?'模拟来电':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
        this.badge.textContent='☎ '+label;this.title.textContent=call.name;this.detail.textContent=call.phase==='ringing'?'剧情来电 · 30 秒内接听': '剧情通话 · '+label;
        this.accept.hidden=call.phase!=='ringing';this.end.textContent=call.phase==='ringing'?'拒接':'挂断';
        this.timer=this.host.setTimeout(()=>this.tick(),1000);
    }
    finish(status) {
        if(!this.valid()){this.cancel();return;}
        const call=this.session,seconds=call.phase==='active'?Math.min(86400,Math.floor((Date.now()-call.started)/1000)):0;
        status=status|| (call.phase==='ringing'?'已拒绝':'已接听');
        this.cancel();
        // The action independently verifies scope and branch immediately before write.
        return this.phone.action('lifeCall',{scope:call.scope,tail:call.tail,peer:call.peer,direction:call.direction,status,text:call.summary,seconds});
    }
    cancel() {
        this.host.clearTimeout(this.timer);this.timer=null;
        if(!this.session)return;
        this.session=null;this.badge.hidden=true;this.card.hidden=true;this.camera.classList.remove('call-active');
        this.camera.setAttribute('aria-label','音乐控制');this.phone.musicIsland.setCallActive(false);
    }
    dispose() {
        this.cancel();this.doc.removeEventListener('visibilitychange',this.hide);this.camera.removeEventListener('click',this.click);this.camera.removeEventListener('keydown',this.key);this.badge.remove();this.card.remove();
    }
}
module.exports={CallIsland};
