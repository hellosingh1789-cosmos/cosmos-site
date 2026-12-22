const canvas=document.getElementById('starfield'),ctx=canvas.getContext('2d');
let stars=[];
function resize(){canvas.width=window.innerWidth;canvas.height=window.innerHeight;}
function initStars(){stars=[];for(let i=0;i<280;i++)stars.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:Math.random()*1.3+0.15,speed:Math.random()*0.0008+0.0002,phase:Math.random()*Math.PI*2,a:Math.random()*0.5+0.15});}
function drawStars(t){ctx.clearRect(0,0,canvas.width,canvas.height);stars.forEach(s=>{// Use a very slow sine — t is in seconds, so t*s.speed gives a cycle every few seconds
const a=s.a*(0.55+0.45*Math.sin(t*s.speed+s.phase));ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fillStyle=`rgba(232,234,245,${a})`;ctx.fill();});requestAnimationFrame(drawStars);}
window.addEventListener('resize',()=>{resize();initStars();});
resize();initStars();requestAnimationFrame(drawStars);
const io=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target);}});},{threshold:0.1});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
document.getElementById('yr').textContent=new Date().getFullYear();
