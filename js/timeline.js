const cv=document.getElementById('starfield');
const cx=cv.getContext('2d');
let W,H,stars=[];
function resize(){W=cv.width=window.innerWidth;H=cv.height=window.innerHeight;}
function initStars(){stars=[];for(let i=0;i<280;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.3+0.1,a:Math.random()*0.8+0.1,tp:Math.random()*Math.PI*2,ts:Math.random()*0.008+0.002});}
function drawStars(t){cx.clearRect(0,0,W,H);stars.forEach(s=>{s.tp+=s.ts;const a=s.a*(0.4+0.6*(0.5+0.5*Math.sin(s.tp)));cx.beginPath();cx.arc(s.x,s.y,s.r,0,Math.PI*2);cx.fillStyle=`rgba(232,234,245,${a})`;cx.fill();});requestAnimationFrame(drawStars);}
resize();initStars();window.addEventListener('resize',()=>{resize();initStars();});requestAnimationFrame(drawStars);

const io=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target);}});
},{threshold:0.08});
document.querySelectorAll('.event').forEach(el=>io.observe(el));

document.getElementById('yr').textContent=new Date().getFullYear();
