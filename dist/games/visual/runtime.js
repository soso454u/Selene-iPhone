import THREE from './three-0.160.1.js';
import {AssetStore, ResourceScope} from './selene-0.2.2/assets.js';
import {AdaptiveResolution, qualityProfile} from './selene-0.2.2/performance.js';

const assets = new AssetStore();

// The phone owns frame scheduling and visibility. A surface owns one WebGL
// context. Loss retires it permanently so the original 2D view can take over.
export function surface(canvas, lost, compact = false) {
    const host = canvas.ownerDocument.defaultView;
    const profile = qualityProfile('auto', host.matchMedia('(any-pointer: coarse)').matches);
    const resolution = new AdaptiveResolution(profile);
    const scope = new ResourceScope(assets);
    const options = {alpha:true, antialias:compact || !profile.mobile, powerPreference:'low-power'};
    const context = canvas.getContext('webgl2',options);
    if (!context) throw Error('WebGL2 unavailable');
    try {
        scope.own({dispose:()=>context.getExtension('WEBGL_lose_context')?.loseContext()});
        const renderer = scope.own(new THREE.WebGLRenderer({...options, canvas, context}));
        renderer.debug.onShaderError = () => { throw Error('Scene shader failed'); };
        canvas.addEventListener('webglcontextlost',lost);
        scope.own({dispose:()=>canvas.removeEventListener('webglcontextlost',lost)});
        const scene = new THREE.Scene();
        scope.own({dispose:()=>scene.clear()});
        let width, height, ratio;
        function draw(camera,w,h,time) {
            const scale = resolution.ratio(w,h,host.devicePixelRatio);
            if (width !== w || height !== h || scale !== ratio) {
                renderer.setDrawingBufferSize(w,h,scale);
                width=w; height=h; ratio=scale;
            }
            const start = performance.now();
            renderer.render(scene,camera);
            resolution.observe(time,performance.now()-start);
        }
        return {THREE, scope, profile, renderer, scene, draw};
    } catch (error) {
        scope.dispose();
        throw error;
    }
}
