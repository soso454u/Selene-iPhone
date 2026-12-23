// UI-only call controller. One session, one timer; no audio or external calls.
class CallIsland {
    constructor(phone) {
        this.phone=phone;this.host=phone.host;this.doc=phone.doc;this.camera=phone.camera;
        this.badge=phone.el('span','call-island-badge');this.badge.hidden=true;this.camera.append(this.badge);
        this.card=phone.el('section','music-card call-island-card');this.card.hidden=true;
        this.title=phone.el('strong','call-island-title');this.detail=phone.el('small','call-island-detail');
        this.accept=phone.button('接听',()=>this.answer(),'call-accept');
        this.expandBtn=phone.button('全屏',()=>this.openFull(),'call-expand');
        this.end=phone.button('拒接',()=>this.finish(),'call-end');
        this.card.append(phone.el('div','call-island-info',phone.icon('phoneCalls'),phone.el('div','',this.title,this.detail)),phone.el('div','call-island-actions',this.expandBtn,this.accept,this.end));
        phone.panel.append(this.card);
        // Fullscreen call overlay (never calls classList.toggle or assumes phone.avatar exists for unit mocks).
        this.full=phone.el('section','call-fullscreen');this.full.hidden=true;
        this.fullStatus=phone.el('small','call-full-status');
        this.fullName=phone.el('h2','call-full-name');
        this.fullAvatar=phone.el('div','call-avatar-halo');
        this.fullNote=phone.el('input','call-note-input');
        this.fullNote.placeholder='通话随手记（挂断后写入记录）';
        this.fullNote.maxLength=100;
        this.fullNote.addEventListener?.('input',()=>{if(this.session)this.session.summary=String(this.fullNote.value||'').slice(0,100);});
        this.fullMute=phone.button('静音',()=>{this.muted=!this.muted;this.syncFullControls();},'call-round-btn');
        this.fullSpeaker=phone.button('免提',()=>{this.speaker=!this.speaker;this.syncFullControls();},'call-round-btn');
        this.fullAccept=phone.button('接听',()=>this.answer(),'call-round-btn accept');
        this.fullEnd=phone.button('挂断',()=>this.finish(),'call-round-btn end');
        this.fullMinimize=phone.button('收起小窗',()=>this.closeFull(),'call-full-min');
        this.full.append(
            phone.el('div','call-full-top',this.fullMinimize,phone.el('span','','Selene 语音通话')),
            phone.el('div','call-full-center',this.fullAvatar,this.fullName,this.fullStatus,this.fullNote),
            phone.el('div','call-round-controls',this.fullMute,this.fullSpeaker,this.fullAccept,this.fullEnd)
        );
        phone.panel.append(this.full);
        this.muted=false;this.speaker=false;
        this.click=event=>{if(!this.session)return;event.stopPropagation();this.card.hidden=!this.card.hidden;};
        this.key=event=>{if(!this.session||!['Enter',' ','Escape'].includes(event.key))return;event.preventDefault();event.stopPropagation();if(event.key==='Escape'){this.card.hidden=true;this.full.hidden=true;}else this.card.hidden=!this.card.hidden;};
        this.hide=()=>{if(this.doc.hidden)this.cancel();};
        this.camera.addEventListener('click',this.click);this.camera.addEventListener('keydown',this.key);
        this.doc.addEventListener('visibilitychange',this.hide);
    }
    syncFullControls(){
        if(this.fullMute){if(this.muted)this.fullMute.classList.add('is-active');else this.fullMute.classList.remove('is-active');}
        if(this.fullSpeaker){if(this.speaker)this.fullSpeaker.classList.add('is-active');else this.fullSpeaker.classList.remove('is-active');}
    }
    openFull(){
        if(!this.session)return;
        this.card.hidden=true;
        this.full.hidden=false;
    }
    closeFull(){
        this.full.hidden=true;
        if(this.session)this.card.hidden=false;
    }
    valid(state=this.phone.state) {
        const call=this.session;
        return !!(call&&this.phone.visible&&!this.doc.hidden&&state?.scope===call.scope&&state.trail?.tail===call.tail&&(!state.valid||state.valid()));
    }
    check(state=this.phone.state) { if(this.session&&!this.valid(state))this.cancel(); }
    start(state,peer,direction,summary='',options={}) {
        if(this.session||!this.phone.visible||this.doc.hidden||!state?.valid?.()||!peer)return false;
        this.muted=false;this.speaker=false;this.syncFullControls();
        this.session={scope:state.scope,tail:state.trail.tail,peer:peer.id,name:peer.name,direction,summary:String(summary).slice(0,100),phase:direction==='incoming'?'ringing':'active',started:Date.now()};
        if(this.fullNote)this.fullNote.value=this.session.summary;
        if(this.fullAvatar?.replaceChildren){
            this.fullAvatar.replaceChildren(this.phone.avatar?this.phone.avatar(peer,'large'):this.phone.el('span','avatar large',(peer.name||'?').slice(0,1)));
        }
        this.phone.musicIsland.setCallActive(true);this.camera.classList.add('call-active');this.badge.hidden=false;
        const fullscreen=!!options?.fullscreen;
        this.card.hidden=fullscreen;this.full.hidden=!fullscreen;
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
        this.fullName.textContent=call.name;this.fullStatus.textContent=call.phase==='ringing'?'来电呼叫中…':`通话中 · ${label}`;
        this.accept.hidden=call.phase!=='ringing';this.end.textContent=call.phase==='ringing'?'拒接':'挂断';
        this.fullAccept.hidden=call.phase!=='ringing';this.fullMute.hidden=call.phase==='ringing';this.fullSpeaker.hidden=call.phase==='ringing';
        this.fullEnd.textContent=call.phase==='ringing'?'拒接':'挂断';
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
        this.session=null;this.badge.hidden=true;this.card.hidden=true;this.full.hidden=true;this.camera.classList.remove('call-active');
        this.camera.setAttribute('aria-label','音乐控制');this.phone.musicIsland.setCallActive(false);
    }
    dispose() {
        this.cancel();this.doc.removeEventListener('visibilitychange',this.hide);this.camera.removeEventListener('click',this.click);this.camera.removeEventListener('keydown',this.key);this.badge.remove();this.card.remove();this.full.remove();
    }
}
module.exports={CallIsland};
