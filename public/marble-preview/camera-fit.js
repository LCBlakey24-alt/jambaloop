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
export function fitBroadcast(points, aspect, previous, blend=1, floor) {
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
  const least=Number.isFinite(floor)?floor:Math.max(2.7,4.1/aspect);
  const fit=Math.max(least,(maxX-x)/aspect,(x-minX)/aspect,maxY-y,y-minY);
  const halfY=previous?Math.max(fit,previous.halfY+(fit-previous.halfY)*t):fit;
  return {x,y,halfY,halfX:halfY*aspect};
}

// Quality pass (16 December 2026): the TV follows the race instead of showing
// the whole course with marbles a few pixels wide. These helpers only choose a
// camera window; positions, contacts and places all come from the heat.

/** The tightest and widest shots, in camera-space metres of half height. */
export function shotLimits(aspect) {
  return {least:Math.max(3,4.6/aspect), most:Math.max(5.5,7/aspect)};
}

// Who the broadcast frames, most important first. A focus marble (a phone's
// own marble, or the practice marble) leads while it is still racing; the
// race leader otherwise. The most recent finisher is offered next, so the
// camera stays on the line as the next marble arrives. Once everyone has
// finished, the shot holds the line with the first three.
export function broadcastOrder(rows, focusId) {
  const racing=rows.filter(row=>row.progress<1);
  const done=rows.filter(row=>row.progress>=1).sort((a,b)=>(a.finish??0)-(b.finish??0));
  if(!racing.length)return done;
  const focus=racing.find(row=>row.id===focusId);
  const latest=done.length?[done[done.length-1]]:[];
  const order=focus?[focus,...racing.filter(row=>row!==focus)]:racing;
  return [order[0],...latest,...order.slice(1)];
}

/** How many of the ordered points fit one shot no wider than `most`. */
export function packSize(points, aspect, most) {
  // This runs on every TV frame. Keep the four extents as we go rather
  // than allocating and refitting every prefix of a 24-marble field.
  let left=Infinity, right=-Infinity, bottom=Infinity, top=-Infinity;
  for(let i=0;i<points.length;i++){
    const {x,y,pad}=points[i];
    left=Math.min(left,x-pad); right=Math.max(right,x+pad);
    bottom=Math.min(bottom,y-pad); top=Math.max(top,y+pad);
    if(i && (right-left>2*most*aspect || top-bottom>2*most))return i;
  }
  return points.length;
}

// A recent finisher is offered just after the leader and lead room. When
// the finish line is too far away, keep the chase group in the shot. A
// distant marble on another switchback must not crowd out nearby racers.
export function broadcastPack(points, aspect, most) {
  const count=packSize(points,aspect,most);
  if(points[0]?.crossed || !points[count]?.crossed)return points.slice(0,count);
  const racing=points.filter(p=>!p.crossed);
  return racing.slice(0,packSize(racing,aspect,most));
}

// A smoothed camera that eases towards the shot of every point while always
// keeping the required points (the leader or the focus marble) wholly inside.
// `reserve` keeps the bottom fraction of the picture clear of the subjects,
// for the caption strip and the course map that sit over it.
export function followShot(points, required, aspect, previous, dt, least, reserve=0) {
  const fit=fitBroadcast(points,aspect,null,1,least);
  if(!fit)return null;
  const r=Math.max(0,Math.min(.5,reserve));
  // The subjects' own shot fills the upper part of a taller picture.
  let halfY=fit.halfY/(1-r),x=fit.x,y=fit.y-r*halfY;
  if(previous&&Number.isFinite(previous.halfY)){
    const ease=1-Math.exp(-Math.max(0,dt)*2.6), grow=1-Math.exp(-Math.max(0,dt)*7);
    x=previous.x+(x-previous.x)*ease;
    y=previous.y+(y-previous.y)*ease;
    halfY=previous.halfY+(halfY-previous.halfY)*(halfY>previous.halfY?grow:ease);
  }
  const keep=required.length?required:points;
  const minX=Math.min(...keep.map(p=>p.x-p.pad)),maxX=Math.max(...keep.map(p=>p.x+p.pad));
  const minY=Math.min(...keep.map(p=>p.y-p.pad)),maxY=Math.max(...keep.map(p=>p.y+p.pad));
  halfY=Math.max(halfY,(maxY-minY)/2/(1-r),(maxX-minX)/2/aspect);
  const halfX=halfY*aspect;
  // Slide the centre the least distance that brings every required point
  // into the clear part of the picture.
  x=Math.min(Math.max(x,maxX-halfX),minX+halfX);
  y=Math.min(Math.max(y,maxY-halfY),minY+halfY-2*r*halfY);
  return {x,y,halfY,halfX};
}

/** A short broadcast nameplate: the first name, at most ten letters. */
export function plateName(name) {
  const words=String(name??'').trim().split(/\s+/).filter(Boolean);
  const first=words[0]??'';
  const chars=[...first];
  return chars.length>10?chars.slice(0,9).join('')+'…':first;
}
