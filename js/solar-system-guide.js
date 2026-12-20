const c=document.getElementById('stars'),x=c.getContext('2d');let stars=[];
function resize(){
 c.width=innerWidth*devicePixelRatio;c.height=innerHeight*devicePixelRatio;
 c.style.width=innerWidth+'px';c.style.height=innerHeight+'px';
 x.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
 stars=Array.from({length:Math.min(260,Math.floor(innerWidth*innerHeight/6500))},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:.15+Math.random()*1.1,a:.15+Math.random()*.6}));
}
function draw(){x.clearRect(0,0,innerWidth,innerHeight);for(const s of stars){x.globalAlpha=s.a;x.fillStyle='#fff';x.beginPath();x.arc(s.x,s.y,s.r,0,Math.PI*2);x.fill()}x.globalAlpha=1;requestAnimationFrame(draw)}
resize();addEventListener('resize',resize);draw();
const observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('show')}),{threshold:.08});
document.querySelectorAll('.reveal').forEach(e=>observer.observe(e));
