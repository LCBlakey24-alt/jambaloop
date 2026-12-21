// Offline, deterministic Canvas motion graphics. All lettering outside the
// official lockup is live type. Browser playback only needs the finished MP4.
async function stage(images, fonts, width) {
  const W=1920, H=1080, cvs=document.createElement('canvas');
  cvs.width=width; cvs.height=width*9/16;
  const c=cvs.getContext('2d',{alpha:false});
  const navy='#101226', mint='#26E3BE', amber='#FFBE41', violet='#9866FF', coral='#FF665D';
  const palette=[mint,amber,violet,coral], art={};
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>1-(1-clamp(t))**3;
  const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
  const pop=t=>{const a=clamp(t)-1;return 1+2.3*a**3+1.3*a*a};
  const photo=async src=>{const im=new Image();im.src=src;await im.decode();return im};
  await Promise.all(Object.entries(images).map(async ([key,src])=>art[key]=await photo(src)));
  for (const [family,url] of Object.entries(fonts)) {
    const f=new FontFace(family,'url('+url+')',{weight:'100 900'});
    document.fonts.add(await f.load());
  }
  function scope(fn){c.save();fn();c.restore()}
  function box(x,y,w,h,r,fill,stroke,l=1) {
    c.beginPath();c.roundRect(x,y,w,h,r);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
  }
  function type(t,x,y,size,color,align='center',face='Fredoka',weight=700) {
    c.font=weight+' '+size+'px '+face;c.textAlign=align;c.textBaseline='middle';
    c.fillStyle=color;c.fillText(t,x,y);
  }
  function mark(x,y,w) {
    const h=w*art.logo.height/art.logo.width;
    c.drawImage(art.logo,x-w/2,y-h/2,w,h);
  }
  function backdrop(f) {
    c.drawImage(art.bg,0,0,W,H);
    const light=c.createRadialGradient(880,480,60,880,480,830);
    light.addColorStop(0,'#2633689c');light.addColorStop(1,'#141f4100');
    c.fillStyle=light;c.fillRect(0,0,W,H);
    for(let i=0;i<28;i++)scope(()=>{
      const x=(i*181+131)%2048,y=(i*363+700-1.15*f+2160)%1130;
      c.translate(x,y);c.rotate(i+.015*f);
      c.globalAlpha=.22+.08*Math.cos(i+f/10);
      box(-3,-11,6,22,3,palette[i%4]);
    });
  }
  function card(name,x,y,s,r=0) {
    scope(()=>{
      c.translate(x,y);c.rotate(r);
      box(-s/2-6,-s/2+8,s+12,s+10,s*.091,'#080b20a8');
      box(-s/2-4,-s/2-4,s+8,s+8,s*.091,'#f4ecdc');
      box(-s/2,-s/2,s,s,s*.081);c.clip();
      c.drawImage(art[name],-s/2,-s/2,s,s);
    });
  }
  function spark(x,y,r,col) {
    c.beginPath();c.moveTo(x,y-r);
    for(const [a,b] of [[.23,-.23],[.76,0],[.23,.23],[0,1],[-.23,.23],[-.76,0],[-.23,-.23]])
      c.lineTo(x+a*r,y+b*r);
    c.closePath();c.fillStyle=col;c.fill();
  }
  function burst(f,x,y,rad) {
    for(let j=0;j<30;j++)scope(()=>{
      const a=j*2.4, p=clamp((f-j%5)/27), d=rad*(.6+j%7*.1)*ease(p);
      c.globalAlpha=1-smooth((p-.45)/.55);
      c.translate(x+Math.cos(a)*d,y+Math.sin(a)*d*.74+70*p*p);c.rotate(a+p*4);
      box(-6,-17,12,34,4,palette[j%4]);
    });
  }
  const sides=[['quizrace',155,190,-.21],['board',1750,192,.23],
    ['potato',80,553,.16],['relicriot',1835,554,-.16],
    ['bluff',216,931,-.12],['sketch',1701,937,.19]];
  function title(f,closing=false,poster=false) {
    backdrop(f);
    const a=closing?6:0;
    for(let i=0;i<sides.length;i++){
      const [id,x,y,r]=sides[i], k=ease((f+a-i)/15);
      const phase=i*2+f/22;
      const dx=(1-k)*(x<960?-490:490);
      card(id,x+dx,y+Math.cos(phase)*13,318+6*Math.sin(phase),r+.03*Math.sin(phase)+(1-k)*r*2);
    }
    const size=1160*(.83+.17*pop((f+1)/13))*(1+.009*Math.sin(f/15));
    const y=506-64*ease((f-13)/15);
    mark(960,y,size);
    for(const [i,x,yy] of [[0,404,295],[1,1500,647],[2,1398,249],[3,514,741]])
      spark(x,yy,(22+8*Math.sin(f*.17+i))*pop((f-i)/12),palette[i]);
    scope(()=>{
      const k=ease((f-12)/12);c.globalAlpha=k;
      type(poster?'35 games. One big night.':closing?'Host a party':'Game night starts here',960,654-27*k,78,'white');
      if (closing || poster){
        const w=72;
        c.drawImage(art.publisher,701,749,w,w);
        type('ROOKIE QUEST GAMES',798,786,37,'#F9D580','left','Outfit',750);
      } else {
        for(let i=0;i<4;i++) {
          const k=pop((f-20-i*2)/10);
          if(k>.01)box(822+72*i,737,54*k,12,6,palette[i]);
        }
      }
    });
    if (!poster)burst(f,960,455,885);
  }
  function bezel(x,y,w,h,im,r=0) {
    scope(()=>{
      c.translate(x,y);c.rotate(r);
      box(-w/2-19,-h/2-10,w+38,h+42,64,'#04061e90');
      box(-w/2-13,-h/2-13,w+26,h+26,57,'#080c1c','#b2bbd6',5);
      box(-w/2,-h/2,w,h,47);c.clip();
      if (im)c.drawImage(im,-w/2,-h/2,w,h);
    });
  }
  function lead(t,l1,l2,col) {
    scope(()=>{
      const x=142;
      c.globalAlpha=ease(t/6);c.translate(0,50*(1-ease(t/10)));
      mark(390,223,500);
      box(x,324,94,15,7,col);
      type(l1,x,465,108,'#fff','left');
      type(l2,x,601-38*ease((t-4)/10),104,col,'left');
    });
  }
  function demo(f) {
    backdrop(f);
    if(f<124){
      lead(f-64,'Host on','the big screen.',amber);
      scope(()=>{
        c.translate(1366+100*(1-ease((f-63)/14)),513);
        const s=pop((f-62)/16)*.13+.86+f*.00022;
        c.scale(s,s);
        box(-205,257,410,18,9,'#8b93ab');
        box(-49,215,98,51,6,'#536583');
        box(-468,-268,936,536,23,'#080c19','#aeb7d0',5);
        box(-453,-253,906,506,11);c.clip();
        c.drawImage(art.quiz,-453,-253,906,506);
      });
    }else if(f<180){
      // A simplified handset follows the exact four answers on the preceding TV.
      const t=f-124;
      lead(t+4,'Play on','your phone.',mint);
      scope(()=>{
        c.translate(1344+260*(1-ease((t+4)/14)),532);c.rotate(.05+Math.cos(t/11)*.02);
        bezel(0,0,425,848);
        box(-205,-415,410,830,43,'#141f42');
        type('CLASSIC QUIZ',0,-334,36,amber,'center','Outfit',850);
        type('Pick an ocean',0,-257,40,'white');
        ['Atlantic','Indian','Pacific','Arctic'].forEach((answer,i)=>{
          const selected=t>=32&&i===2, y=-153+i*123;
          scope(()=>{
            if (t>=32 && !selected)c.globalAlpha=.44;
            const scale=selected?1+.055*Math.sin(clamp((t-32)/9)*Math.PI):1;
            c.translate(0,y+20*(1-ease((t-2*i)/8)));c.scale(scale,scale);
            const fill=['#c62a4b','#284ebe','#ffbc34','#007667'][i],ink=i===2?navy:'white';
            box(-178,-53,356,106,20,fill,selected?'white':'#ffffff3b',selected?6:2);
            type(answer,0,0,40,ink);
          });
        });
        if(t>=32){type('Locked in',0,334,37,mint);burst(t-32,0,98,286)}
      });
    }else{
      const t=f-180;
      lead(t+5,'Join in','your browser.',violet);
      type('No app to download.',147,704,51,'#f8f9ff','left','Outfit',550);
      const k=ease(t/13);
      bezel(1366-244*k,565,315,630,art.racePhone,-.16*k);
      bezel(1366+244*k,553,315,682,art.shadePhone,.17*k);
      bezel(1366,522+Math.sin(t*.11)*9,358,775,art.shelfPhone,0);
    }
  }
  const covers=['bluff','bank','classic','bloodmoon','quizrace','potato','sketch','relicriot','tracks','marble','slamdeck','board','knockout','wheel','showdown','brain','strike','rare','samepage','spotlight','topanswers','catchup','wayoff','colourcircuit','gridgambit','punchline','moreless','offer','shade','soclose','dontlook','dice','edge','cards','debate'];
  function choose(f) {
    const t=f-225;backdrop(f);
    type('The captain picks the game',960,196,86,'white');
    const slide=7-3*(1-ease(t/34));
    for(let i=0;i<covers.length;i++) {
      const d=i-slide;if(Math.abs(d)>2.8)continue;
      const z=Math.exp(-d*d*5);
      card(covers[i],960+d*479,572+29*d*d,405+106*z,d*.055);
    }
    spark(960,894,34,amber);
  }
  function wall(f) {
    const t=f-686;backdrop(f);
    scope(()=>{
      c.translate(960,540);c.rotate(-.107);
      const z=1.22-.22*ease(t/26);c.scale(z,z);
      for(let row=-2;row<=2;row++)for(let col=-4;col<=4;col++){
        const id=covers[((row+2)*9+col+4)%covers.length];
        card(id,col*303+(row%2===0?-1:1)*(t-39)*1.6,row*303,276,0);
      }
    });
    c.fillStyle='#090e24a6';c.fillRect(0,0,W,H);
    const k=pop((t+2)/11);
    c.translate(960,524);c.rotate(-.035);c.scale(.83+.17*k,.83+.17*k);
    box(-631,-186,1262,372,65,navy,mint,7);
    if(t<34) {
      type('35',-360,5,261,amber);
      type('games',158,-2,202,'white');
    }else{
      type('Over to you,',0,-66,104,'white');
      type('captain!',0,58,141,amber);
    }
    burst(t<34?t:t-34,0,0,765);
  }
  function footage(f,im,start,end) {
    const u=(f-start)/(end-start);
    const grow=f>=472&&f<640?1:1+.033*u;
    c.drawImage(im,960*(1-grow),540*(1-grow),W*grow,H*grow);
    // Let the three real-time 3D captures take the whole frame.
    if (f>=472 && f<640) {
      const [name,col]=f<530?['Board Race',amber]:f<585?['Marble Race',mint]:['Quiz Race','#ff86c5'];
      scope(()=>{
        const inout=Math.min(ease((f-start+1)/7),ease((end-f)/6));
        c.translate(-502*(1-inout),84);
        box(-60,0,506,94,18,'#0a0f23f5');
        box(49,18,10,58,5,col);
        type(name,82,46,51,'white','left');
      });
    }
    if (f>=392&&f<451) {
      const step=Math.floor((f-392)/20);
      const phase=(f-392)%20;
      const r=106+15*(1-ease(phase/6));
      box(1664-r,227-r,2*r,2*r,r,'#231125','#fff1c9',6);
      c.beginPath();c.arc(1664,227,r-13,-Math.PI/2,Math.PI*1.5-phase/20*Math.PI*2);
      c.strokeStyle=step===2?coral:amber;c.lineWidth=10;c.stroke();
      type(String(3-step),1664,219,121,'white');
    }
  }
  function sweep(f,at,dir) {
    const t=(f-at+5)/11;
    if(t<0||t>1)return;
    scope(()=>{
      if(dir<0){c.translate(W,H);c.rotate(Math.PI)}
      c.translate(3940*t-1010,0);
      for(let i=0;i<4;i++){
        c.fillStyle=palette[i];const x=i*157;
        c.beginPath();c.moveTo(x,0);c.lineTo(x+160,0);
        c.lineTo(x-175,H);c.lineTo(x-335,H);c.fill();
      }
    });
  }
  window.renderPoster=()=>{
    c.setTransform(width/W,0,0,width/W,0,0);title(42,true,true);
    return cvs.toDataURL('image/jpeg',.966).split(',')[1];
  };
  window.draw=async (f,shot)=>{
    c.setTransform(width/W,0,0,width/W,0,0);
    if (f<68)title(f);
    else if (f<225)demo(f);
    else if (f<270)choose(f);
    else if(f<686){
      const [url,start,end]=shot;
      footage(f,await photo(url),start,end);
    }else if (f<765)scope(()=>wall(f));
    else title(f-765,true);
    [68,180,225,270,472,686,765].forEach((at,i)=>sweep(f,at,i%2===0?1:-1));
    return cvs.toDataURL('image/jpeg',.964).split(',')[1];
  };
}
