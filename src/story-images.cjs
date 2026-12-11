// Delegated double-click only; no observer, polling, or changes to stored prose.
function storyImageTarget(target) {
    const photo=target?.closest?.('.im-photo,.custom-im-photo');
    const message=photo?.closest?.('.mes[mesid]');
    if(!photo||!message)return null;
    const floor=Number(message.getAttribute('mesid'));
    if(!Number.isInteger(floor)||floor<0)return null;
    return {photo,floor,description:photo.lastElementChild?.textContent?.trim()||''};
}
function paintStoryImage(photo,url) {
    if(!url||!photo?.firstElementChild)return;
    let image=photo.querySelector('img.selene-story-image');
    if(!image){image=photo.ownerDocument.createElement('img');image.className='selene-story-image';image.alt=photo.lastElementChild?.textContent||'生成的图片';image.style.cssText='display:block;width:100%;height:auto;max-height:480px;object-fit:contain;';photo.firstElementChild.replaceChildren(image);photo.firstElementChild.style.height='auto';}
    image.src=url;
    const show=photo.dataset.seleneView!=='description';
    photo.firstElementChild.hidden=!show;photo.lastElementChild.hidden=show;
    if(show)photo.firstElementChild.style.display='block';else photo.firstElementChild.style.display='none';
}
function showStoryDescription(photo){
    photo.dataset.seleneView='description';
    if(photo.firstElementChild){photo.firstElementChild.hidden=true;photo.firstElementChild.style.display='none';}
    if(photo.lastElementChild)photo.lastElementChild.hidden=false;
}
module.exports={storyImageTarget,paintStoryImage,showStoryDescription};
