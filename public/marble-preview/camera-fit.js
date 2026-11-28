// Frustum calculations use camera-space metres so horizontal separation,
// elevation, player order and non-square viewports all affect the fit.
export function cameraSubjects(rows, view, marbleId) {
  if(view==='pov') {
    const owner=rows.find(r=>r.id===marbleId);
    return owner?[owner]:[];
  }
  return rows.slice().sort((a,b)=>
    b.progress-a.progress || (a.progress===1 && Number.isFinite(a.finish) && Number.isFinite(b.finish) ? a.finish-b.finish : 0)
    || (a.slot??a.id)-(b.slot??b.id)).slice(0,3);
}
export function fitBroadcast(points, aspect, previous, blend=1) {
  if(!points.length||!(aspect>0))return null;
  const minX=Math.min(...points.map(p=>p.x-p.pad)),maxX=Math.max(...points.map(p=>p.x+p.pad));
  const minY=Math.min(...points.map(p=>p.y-p.pad)),maxY=Math.max(...points.map(p=>p.y+p.pad));
  const t=Math.max(0,Math.min(1,blend));
  function centre(min,max,old){
    const target=(min+max)/2;
    if(!Number.isFinite(old))return target;
    // Hold a little tracking inertia without pinning a quickly moving pack
    // to the side of the shot on a slow TV or immediately after a cut.
    const inertia=Math.max(.25,(max-min)*.12);
    return target+Math.max(-inertia,Math.min(inertia,(old-target)*(1-t)));
  }
  const x=centre(minX,maxX,previous?.x),y=centre(minY,maxY,previous?.y);
  // Never ease outward past a racer. If the lead group changes in one frame,
  // widen immediately and ease the centre until the camera catches up.
  const fit=Math.max(2.7,4.1/aspect,(maxX-x)/aspect,(x-minX)/aspect,maxY-y,y-minY);
  const halfY=previous?Math.max(fit,previous.halfY+(fit-previous.halfY)*t):fit;
  return {x,y,halfY,halfX:halfY*aspect};
}
