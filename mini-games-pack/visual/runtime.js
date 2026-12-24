import THREE from './three-0.160.1.js';
import {AssetStore, ResourceScope} from './selene-0.2.2/assets.js';
import {AdaptiveResolution, qualityProfile} from './selene-0.2.2/performance.js';

const assets = new AssetStore();

// The phone owns frame scheduling and visibility. A surface owns one WebGL
// context. Loss retires it permanently so the original 2D view can take over.
export function surface(canvas, lost, compact = false) {
    const host = canvas.ownerDocument.defaultView;
    const base = qualityProfile('auto', host.matchMedia('(any-pointer: coarse)').matches);
    // Farm shares the 30 Hz crop overlay. Only the desktop table targets 60 Hz.
    const profile = {...base, animationFPS:compact ? base.animationFPS : 30,
        maxDpr:base.mobile && !compact ? 1.25 : base.maxDpr};
    const resolution = new AdaptiveResolution(profile);
    const scope = new ResourceScope(assets);
    const options = {alpha:true, antialias:!profile.mobile || (compact && host.innerWidth <= 600), powerPreference:'low-power'};
    const context = canvas.getContext('webgl2',options);
    if (!context) throw Error('WebGL2 unavailable');
    try {
        scope.own({dispose:()=>!context.isContextLost() && context.getExtension('WEBGL_lose_context')?.loseContext()});
        const renderer = scope.own(new THREE.WebGLRenderer({...options, canvas, context}));
        renderer.debug.onShaderError = () => { throw Error('Scene shader failed'); };
        canvas.addEventListener('webglcontextlost',lost);
        scope.own({dispose:()=>canvas.removeEventListener('webglcontextlost',lost)});
        const scene = new THREE.Scene();
        scope.own({dispose:()=>scene.clear()});
        let width, height, last=0;
        function draw(camera,w,h,time) {
            const scale = resolution.ratio(w,h,host.devicePixelRatio);
            const pixelsW=Math.floor(w*scale), pixelsH=Math.floor(h*scale);
            if (width !== pixelsW || height !== pixelsH) {
                renderer.setDrawingBufferSize(w,h,scale);
                width=pixelsW; height=pixelsH;
            }
            const start = performance.now();
            renderer.render(scene,camera);
            if (time-last > 3*1000/profile.animationFPS) resolution.resetTiming();
            resolution.observe(time,performance.now()-start);
            last=time;
        }
        return {THREE, scope, profile, renderer, scene, draw};
    } catch (error) {
        scope.dispose();
        throw error;
    }
}
