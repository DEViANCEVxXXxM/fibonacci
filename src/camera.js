// Exactly one camera controller may own the camera at a time.
export const cameraModes=['orbit','director','cinematic'];
export function cameraMode(state){return state.cinematic?'cinematic':state.director?'director':state.orbit?'orbit':'manual';}
export function setCameraMode(state,mode){
 if(!['manual',...cameraModes].includes(mode))throw new RangeError('Unknown camera mode');
 for(const key of cameraModes)state[key]=key===mode;
 return state;
}
export function toggleCameraMode(state,mode,enabled){
 return setCameraMode(state,enabled?mode:cameraMode(state)===mode?'manual':cameraMode(state));
}
