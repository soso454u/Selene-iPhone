// Delegated double-click only; no observer, polling, or changes to stored prose.
function storyImageTarget(target) {
    const photo=target?.closest?.('.im-photo,.custom-im-photo');
    const message=photo?.closest?.('.mes[mesid]');
    if(!photo||!message)return null;
    const floor=Number(message.getAttribute('mesid'));
    if(!Number.isInteger(floor)||floor<0)return null;
    return {photo,floor,description:photo.lastElementChild?.textContent?.trim()||''};
}
function stylePhoto(photo,show){
    if(!photo?.firstElementChild||!photo.lastElementChild)return;
    const set=(node,key,value)=>node.style.setProperty(key,value,'important');
    for(const [key,value] of Object.entries({overflow:'hidden','border-radius':'16px','box-shadow':'none','backdrop-filter':'none','-webkit-backdrop-filter':'none',padding:'0',border:show?'0':'1px solid rgba(128,128,140,.22)',background:show?'transparent':'rgba(128,128,140,.12)'}))set(photo,key,value);
    const visual=photo.firstElementChild,caption=photo.lastElementChild;
    visual.hidden=!show;caption.hidden=show;
    for(const [key,value] of Object.entries({display:show?'block':'none',height:'auto',padding:'0',margin:'0',border:'0',background:'transparent','border-radius':'inherit'}))set(visual,key,value);
    for(const [key,value] of Object.entries({display:show?'none':'block',position:'relative',padding:'12px 14px 12px 46px',color:'var(--SmartThemeBodyColor,#273142)','font-size':'13px','line-height':'1.6','text-align':'left'}))set(caption,key,value);
    if(!caption.querySelector('.selene-story-photo-mark')){
        const mark=photo.ownerDocument.createElement('span');mark.className='selene-story-photo-mark';mark.setAttribute('aria-hidden','true');
        const svg='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="black" d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm1 2v12l5-5 4 4 3-3 2 2V5H5zm3 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>');
        mark.style.cssText=`position:absolute;left:13px;top:14px;width:21px;height:21px;background:currentColor;opacity:.6;mask:url("${svg}") center/contain no-repeat;-webkit-mask:url("${svg}") center/contain no-repeat;pointer-events:none;`;
        caption.prepend(mark);
    }
}
function paintStoryImage(photo,url) {
    if(!url||!photo?.firstElementChild)return;
    let image=photo.querySelector('img.selene-story-image');
    if(image?.src===url && photo.firstElementChild.hidden===(photo.dataset.seleneView==='description'))return;
    if(!image){image=photo.ownerDocument.createElement('img');image.loading='lazy';image.decoding='async';image.className='selene-story-image';image.alt=photo.lastElementChild?.textContent||'生成的图片';photo.firstElementChild.replaceChildren(image);}
    image.style.cssText='display:block!important;width:100%!important;max-width:100%!important;height:auto!important;max-height:480px!important;object-fit:contain!important;border:0!important;padding:0!important;margin:0!important;border-radius:16px!important;box-shadow:none!important;outline:0!important;background:transparent!important;';
    image.src=url;
    stylePhoto(photo,photo.dataset.seleneView!=='description');
}
function showStoryDescription(photo){
    if(!photo)return;photo.dataset.seleneView='description';stylePhoto(photo,false);
    photo.querySelector('img.selene-story-image')?.remove?.();
}
module.exports={storyImageTarget,paintStoryImage,showStoryDescription};
