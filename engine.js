
/* ---------- i18n ---------- */
const T={
en:{sub:"Mathematics observatory",ana:"Analysis",type:"Type",roots:"Roots",crit:"Critical points",grad:"Gradient",params:"Parameters",det:"Determinant",inv:"Inverse",eig:"Eigenvalues",mean:"Mean",sd:"Std. deviation",var:"Variance",none:"none in view",mf:"Vector field",colr:"Color",rcb:"Roots and critical points",si:"Stationary point",nonef:"None found",calc:"Calculator",try:"Try a demo:",sp:"Saddle point",mn:"Min",mx:"Max",heatm:"Heatmap",nofill:"No color fill",solid:"Solid color",ev:"Evaluate at 1",sing:"singular (no inverse)",
 err:"Can't read that. Try y = x^2, f(x,y) = x^2 - y^2, [[1,2],[3,4]] or normal(0,1).",
 linear:"Line",parabola:"Parabola",cubic:"Cubic",poly:"Polynomial",trig:"Trigonometric",expo:"Exponential",logf:"Logarithmic",general:"General function",const:"Constant",
 saddle:"Hyperbolic paraboloid (saddle)",paraboloid:"Paraboloid (minimum)",dome:"Paraboloid (maximum)",gauss:"Gaussian surface",surface:"Surface z = f(x,y)",matrix:"Matrix",normal:"Normal distribution",min:"min",max:"max",sadl:"saddle"},
es:{sub:"Observatorio de matemáticas",ana:"Análisis",type:"Tipo",roots:"Raíces",crit:"Puntos críticos",grad:"Gradiente",params:"Parámetros",det:"Determinante",inv:"Inversa",eig:"Valores propios",mean:"Media",sd:"Desv. estándar",var:"Varianza",none:"ninguno a la vista",mf:"Campo",linear:"Recta",parabola:"Parábola",saddle:"Paraboloide hiperbólico (silla)",matrix:"Matriz",normal:"Distribución normal",err:"No se entiende. Prueba y = x^2 o [[1,2],[3,4]]."},
fr:{sub:"Observatoire des mathématiques",ana:"Analyse",type:"Type",roots:"Racines",crit:"Points critiques",grad:"Gradient",params:"Paramètres",det:"Déterminant",inv:"Inverse",eig:"Valeurs propres",mean:"Moyenne",sd:"Écart-type",var:"Variance",none:"aucun visible",mf:"Champ",linear:"Droite",parabola:"Parabole",saddle:"Paraboloïde hyperbolique (selle)",matrix:"Matrice",normal:"Loi normale",err:"Expression illisible. Essayez y = x^2 ou [[1,2],[3,4]]."},
de:{sub:"Mathematik-Observatorium",ana:"Analyse",type:"Typ",roots:"Nullstellen",crit:"Kritische Punkte",grad:"Gradient",params:"Parameter",det:"Determinante",inv:"Inverse",eig:"Eigenwerte",mean:"Mittelwert",sd:"Standardabw.",var:"Varianz",none:"keine im Bild",mf:"Feld",linear:"Gerade",parabola:"Parabel",saddle:"Hyperbolisches Paraboloid (Sattel)",matrix:"Matrix",normal:"Normalverteilung",err:"Nicht lesbar. Versuche y = x^2 oder [[1,2],[3,4]]."},
zh:{sub:"数学天文台",ana:"分析",type:"类型",roots:"零点",crit:"临界点",grad:"梯度",params:"参数",det:"行列式",inv:"逆矩阵",eig:"特征值",mean:"均值",sd:"标准差",var:"方差",none:"视野内无",mf:"向量场",linear:"直线",parabola:"抛物线",saddle:"双曲抛物面（鞍面）",matrix:"矩阵",normal:"正态分布",err:"无法识别。试试 y = x^2 或 [[1,2],[3,4]]。"}};
let lang='en';const t=k=>(T[lang]&&T[lang][k])||T.en[k]||k;
const $=s=>document.querySelector(s);
const fmt=n=>Number.isFinite(n)?String(+n.toPrecision(4)):'—';
const pretty=s=>s.replace(/\^2/g,'²').replace(/\^3/g,'³').replace(/ \* /g,'·').replace(/\bpi\b/g,'π');
const sup=['','','²'];

/* ---------- state ---------- */
let mode='2d',P={},st=null,R=8,raf=0,ACC='#5ef2ff',PAL='none';
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

/* ---------- parsing ---------- */
function parseExplicit(src){
  src=src.trim();if(!src)return null;let m;
  if(m=src.match(/^normal\s*\((.+),(.+)\)$/i)){const mu=+math.evaluate(m[1]),sd=+math.evaluate(m[2]);if(!(sd>0)||!isFinite(mu))throw Error('sd');return{kind:'norm',mu,sd};}
  if(src[0]==='['){const A=math.evaluate(src).toArray();const n=A.length;if(n<2||n>4||!A.every(r=>r.length===n&&r.every(v=>typeof v==='number')))throw Error('mat');return{kind:'mat',A,n};}
  const rhs=src.replace(/^\s*(f\s*\([^)]*\)|y|z)\s*=\s*/i,'');
  const node=mp(rhs);
  const syms=[...new Set(node.filter(n=>n.isSymbolNode&&typeof math[n.name]==='undefined').map(n=>n.name))].filter(s=>s!=='x'&&s!=='y');
  const hasY=node.filter(n=>n.isSymbolNode&&n.name==='y').length>0;
  syms.forEach(s=>{if(P[s]===undefined)P[s]=1});
  const code=node.compile();
  const v0=code.evaluate({...P,x:.5,y:.5});if(typeof v0!=='number')throw Error('type');
  const f=(()=>{const g=mkf(node,['x','y']);return(x,y=0)=>g(x,y)})();
  return{kind:hasY?'f2':'f1',node,f,syms,rhs};
}

/* ===== CORE (math layer, tested in node) ===== */
const PV=['x','y','z','t','u','v','theta'],TAU=2*Math.PI;
const norm=s=>s.replace(/θ/g,'theta').replace(/π/g,'pi').replace(/÷/g,'/').replace(/[×·]/g,'*').replace(/[−–]/g,'-').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\|([^|]+)\|/g,'abs($1)').replace(/√\(/g,'sqrt(').replace(/√(\d+\.?\d*|[a-z]+)/g,'sqrt($1)').replace(/\bln\(/g,'§(').replace(/\blog\(/g,'log10(').replace(/§\(/g,'log(').replace(/\bAns\b/g,'ans').replace(/[′’]/g,"'").replace(/\b[xyzt]{2,3}\b/g,m=>m.split('').join('*')).replace(/\b([xyz])\(/g,'$1*(').replace(/([a-zA-Z])('+)\(/g,(m,a,p)=>a+'__d'+p.length+'(');
let UF={};
function expandUF(n,d=0){if(d>6||!Object.keys(UF).length)return n;
  return n.transform(q=>{if(q.isFunctionNode&&q.fn.isSymbolNode){let nm=q.fn.name,k=0;const m=nm.match(/^(\w+?)__d(\d+)$/);if(m){nm=m[1];k=+m[2]}
    const u=UF[nm];if(u){const args=q.args.map(a=>expandUF(a,d+1));let body=u.node;for(let i=0;i<k;i++)body=math.derivative(body,u.vars[0]);
      return expandUF(body.transform(s=>{if(s.isSymbolNode){const i=u.vars.indexOf(s.name);if(i>=0&&args[i])return args[i].clone()}return s}),d+1)}}return q})}
const mp=s=>expandUF(math.parse(s));
const topSplit=s=>{const o=[];let d=0,k=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='('||c==='[')d++;else if(c===')'||c===']')d--;else if(c===','&&!d){o.push(s.slice(k,i).trim());k=i+1}}o.push(s.slice(k).trim());return o};
const symsOf=n=>n.filter(q=>q.isSymbolNode&&typeof math[q.name]==='undefined').map(q=>q.name);
const setParams=a=>{const syms=[...new Set(a)].filter(s=>!PV.includes(s));syms.forEach(s=>{if(P[s]===undefined)P[s]=1});return syms};
const F1={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs,log:Math.log,log10:Math.log10,log2:Math.log2,floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign,cbrt:Math.cbrt,sec:q=>1/Math.cos(q),csc:q=>1/Math.sin(q),cot:q=>1/Math.tan(q)};
function toFn(n,names){
  if(n.isConstantNode){if(typeof n.value!=='number')throw 0;const c=n.value;return()=>c}
  if(n.isParenthesisNode)return toFn(n.content,names);
  if(n.isSymbolNode){const s=n.name,i=names.indexOf(s);if(i>=0)return v=>v[i];if(s==='pi')return()=>Math.PI;if(s==='e')return()=>Math.E;if(typeof math[s]!=='undefined')throw 0;return()=>P[s]}
  if(n.isOperatorNode){const a=n.args.map(q=>toFn(q,names)),f=n.fn;
    if(f==='unaryMinus'){const g=a[0];return v=>-g(v)}if(f==='unaryPlus')return a[0];if(a.length!==2)throw 0;const g=a[0],h=a[1];
    if(f==='add')return v=>g(v)+h(v);if(f==='subtract')return v=>g(v)-h(v);if(f==='multiply')return v=>g(v)*h(v);if(f==='divide')return v=>g(v)/h(v);
    if(f==='pow')return v=>Math.pow(g(v),h(v));if(f==='mod')return v=>{const d=h(v);return((g(v)%d)+d)%d};throw 0}
  if(n.isFunctionNode&&n.fn.isSymbolNode){const nm=n.fn.name,a=n.args.map(q=>toFn(q,names));
    if(F1[nm]&&a.length===1){const f=F1[nm],g=a[0];return v=>f(g(v))}
    if(nm==='atan2'&&a.length===2)return v=>Math.atan2(a[0](v),a[1](v));
    if((nm==='min'||nm==='max')&&a.length)return v=>Math[nm](...a.map(g=>g(v)));throw 0}
  throw 0}
const mkf=(node,names)=>{try{const g=toFn(node,names);return(...a)=>{const r=g(a);return typeof r==='number'?r:NaN}}catch(e){}
  const c=node.compile(),sc={};return(...a)=>{for(const k in P)sc[k]=P[k];names.forEach((n,i)=>sc[n]=a[i]);try{const v=c.evaluate(sc);return typeof v==='number'?v:NaN}catch(e){return NaN}}};
function sysTraj(s,n=7000,dt=.006){const f=s.fs,o=new Float32Array(n*3),F=(x,y,z)=>[f[0](x,y,z),f[1](x,y,z),f[2](x,y,z)];let x=1,y=1,z=1,m=n;
  for(let i=0;i<n;i++){o[i*3]=x;o[i*3+1]=y;o[i*3+2]=z;const a=F(x,y,z),b=F(x+dt/2*a[0],y+dt/2*a[1],z+dt/2*a[2]),c=F(x+dt/2*b[0],y+dt/2*b[1],z+dt/2*b[2]),d=F(x+dt*c[0],y+dt*c[1],z+dt*c[2]);
    x+=dt/6*(a[0]+2*b[0]+2*c[0]+d[0]);y+=dt/6*(a[1]+2*b[1]+2*c[1]+d[1]);z+=dt/6*(a[2]+2*b[2]+2*c[2]+d[2]);if(![x,y,z].every(isFinite)||Math.abs(x)+Math.abs(y)+Math.abs(z)>1e6){m=i+1;break}}
  return{a:o,n:m}}
const chk=n=>{const v=n.compile().evaluate({...P,x:.3,y:.4,z:.5,t:.5,u:.5,v:.5,theta:.5});if(typeof v!=='number')throw Error('type')};
function parse(raw){
  const s=norm(String(raw).trim());if(!s)return null;let m;
  if(/^mandelbrot$/i.test(s))return{kind:'fractal',julia:null,syms:[]};
  if(m=s.match(/^julia\(([^,]+),([^)]+)\)$/i)){const a=+math.evaluate(m[1]),b=+math.evaluate(m[2]);if(!isFinite(a+b))throw Error('julia');return{kind:'fractal',julia:[a,b],syms:[]}}
  {const pc=topSplit(s);if(pc.length===3&&pc.every(p=>/^[xyz]'\s*=/.test(p))){const nodes=pc.map(p=>mp(p.replace(/^[xyz]'\s*=\s*/,''))),syms=setParams(nodes.flatMap(symsOf));nodes.forEach(chk);return{kind:'sys3',nodes,fs:nodes.map(n=>mkf(n,['x','y','z'])),syms}}}
  if(/^\s*(normal\s*\(|\[)/i.test(s))return parseExplicit(s);
  if(m=s.match(/^(?:[A-Za-z]\w*\s*(?:\([^)]*\))?\s*=\s*)?[<⟨]\s*(.+?)\s*[>⟩]$/)){const parts=topSplit(m[1]);
    if(parts.length===2||parts.length===3){const nodes=parts.map(p=>mp(p)),syms=setParams(nodes.flatMap(symsOf));nodes.forEach(chk);
      return{kind:'vf',dim:parts.length,nodes,fs:nodes.map(n=>mkf(n,['x','y','z'])),syms,src:parts}}}
  if(m=s.match(/^(?:dy\/dx|y')\s*=\s*(.+)$/)){const node=mp(m[1]),syms=setParams(symsOf(node));chk(node);return{kind:'ode',node,f:mkf(node,['x','y']),syms}}
  if(s[0]==='('&&s.endsWith(')')){const pc=topSplit(s);
    if(pc.every(p=>p[0]==='('&&p.endsWith(')'))){const tp=pc.map(p=>topSplit(p.slice(1,-1)));
      if(tp.every(a=>a.length===tp[0].length&&(a.length===2||a.length===3))){
        const nodes=tp.map(a=>a.map(e=>mp(e))),names=[...new Set(nodes.flat().flatMap(symsOf))],dim=tp[0].length,syms=setParams(names);nodes.flat().forEach(chk);
        if(!names.some(n=>PV.includes(n)))return{kind:'pts',dim,pts:()=>nodes.map(a=>a.map(n=>mkf(n,[])())),syms,nodes};
        if(tp.length===1){const a=nodes[0],has=n=>names.includes(n);
          if(has('x')||has('y')||has('z'))throw Error('param');
          if(dim===3&&(has('u')||has('v')))return{kind:'surf',X:mkf(a[0],['u','v']),Y:mkf(a[1],['u','v']),Z:mkf(a[2],['u','v']),nodes:a,syms};
          const f=a.map(n=>mkf(n,['t']));return dim===2?{kind:'cur2',X:f[0],Y:f[1],nodes:a,syms}:{kind:'cur3',X:f[0],Y:f[1],Z:f[2],nodes:a,syms}}
        throw Error('tuple')}}}
  if(/[<>]/.test(s))throw Error('ineq');
  const eq=s.split('=');if(eq.length>2)throw Error('eq');
  if(eq.length===2){const L=eq[0].trim(),Rr=eq[1].trim(),rn=mp(Rr),rs=symsOf(rn);
    if(L==='r'){const syms=setParams(rs);chk(rn);return{kind:'pol',node:rn,f:mkf(rn,['theta']),syms}}
    if(L==='z'&&!rs.includes('z')){const o=parseExplicit(s);o.kind='f2';return o}
    if((L==='y'&&!rs.includes('y')&&!rs.includes('z'))||(/^f\s*\([^)]*\)$/.test(L)&&!rs.includes('z')))return parseExplicit(s);
    const node=mp(`(${L})-(${Rr})`),all=symsOf(node),syms=setParams(all);chk(node);
    return all.includes('z')?{kind:'imp3',node,F:mkf(node,['x','y','z']),syms}:{kind:'imp2',node,F:mkf(node,['x','y']),syms}}
  const node=mp(s),all=symsOf(node);
  if(all.includes('z')){const syms=setParams(all);chk(node);return{kind:'imp3',node,F:mkf(node,['x','y','z']),syms}}
  return parseExplicit(s)}
const graphable=s=>{s=norm(s);return /\b(x|y|z|t|u|v|r|theta)\b/.test(s)||s.includes('=')||(/^\s*[(<⟨]/.test(s)&&topSplit(s.replace(/^\s*[(<⟨]|[)>⟩]\s*$/g,'')).length>1)};
function ms(F,x0,x1,y0,y1,nx,ny){const dx=(x1-x0)/nx,dy=(y1-y0)/ny,S=[];let pr=[];for(let i=0;i<=nx;i++)pr.push(F(x0+i*dx,y0));
  for(let j=0;j<ny;j++){const Y0=y0+j*dy,cr=[];for(let i=0;i<=nx;i++)cr.push(F(x0+i*dx,Y0+dy));
    for(let i=0;i<nx;i++){const X0=x0+i*dx,c=[[X0,Y0,pr[i]],[X0+dx,Y0,pr[i+1]],[X0+dx,Y0+dy,cr[i+1]],[X0,Y0+dy,cr[i]]],p=[];
      for(let e=0;e<4;e++){const A=c[e],B=c[(e+1)%4];if(isFinite(A[2])&&isFinite(B[2])&&A[2]*B[2]<0){const t=A[2]/(A[2]-B[2]),m=F((A[0]+B[0])/2,(A[1]+B[1])/2);if(!(Math.abs(m)<=Math.max(Math.abs(A[2]),Math.abs(B[2]))*4+1e-9))continue;p.push(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t)}}
      if(p.length===4||p.length===8)S.push(...p)}
    pr=cr}return S}
const TET=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
function isoTris(F,N=44,a=-6){const h=-2*a/N,n1=N+1,V=new Float32Array(n1*n1*n1),T=[];
  for(let i=0;i<n1;i++)for(let j=0;j<n1;j++)for(let k=0;k<n1;k++)V[(i*n1+j)*n1+k]=F(a+i*h,a+j*h,a+k*h);
  const vals=new Array(8),pos=new Array(8);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){let neg=0,bad=false;
    for(let c=0;c<8;c++){const v=V[((i+(c&1))*n1+j+((c>>1)&1))*n1+k+((c>>2)&1)];if(!isFinite(v)){bad=true;break}vals[c]=v;if(v<0)neg++}
    if(bad||neg===0||neg===8)continue;
    for(let c=0;c<8;c++)pos[c]=[a+(i+(c&1))*h,a+(j+((c>>1)&1))*h,a+(k+((c>>2)&1))*h];
    for(const q of TET){const ins=q.filter(c=>vals[c]<0),out=q.filter(c=>vals[c]>=0);if(!ins.length||!out.length)continue;
      const E=(p,r)=>{const t=vals[p]/(vals[p]-vals[r]),A=pos[p],B=pos[r];return[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t]};
      if(ins.length===1||out.length===1){const s=ins.length===1?ins[0]:out[0],o=ins.length===1?out:ins;T.push(...E(s,o[0]),...E(s,o[1]),...E(s,o[2]))}
      else{const[A,B]=ins,[C,D]=out;T.push(...E(A,C),...E(A,D),...E(B,D),...E(A,C),...E(B,D),...E(B,C))}}}
  return T}
function odeCurves(f,n=7,xmax=20){const out=[];for(let y0=-3;y0<=3.001;y0+=6/(n-1))for(const dir of[1,-1]){let x=0,y=y0;const pts=[[x,y]];for(let i=0;i<Math.round(xmax/.05);i++){const h=dir*.05,k1=f(x,y),k2=f(x+h/2,y+h*k1/2),k3=f(x+h/2,y+h*k2/2),k4=f(x+h,y+h*k3),yn=y+h*(k1+2*k2+2*k3+k4)/6;if(!isFinite(yn)||Math.abs(yn)>40)break;x+=h;y=yn;pts.push([x,y])}out.push(pts)}return out}
/* ===== END CORE ===== */

/* ---------- numerics ---------- */
function roots(g,a=-10,b=10,N=800){const r=[];let px=a,pv=g(a);
  for(let i=1;i<=N;i++){const x=a+(b-a)*i/N,v=g(x);
    if(isFinite(pv)&&isFinite(v)&&pv*v<=0&&!(pv===0&&v===0)){let lo=px,hi=x;
      for(let k=0;k<40;k++){const mid=(lo+hi)/2;if(g(lo)*g(mid)<=0)hi=mid;else lo=mid}
      const z=(lo+hi)/2;if(Math.abs(g(z))<1e-3&&!r.some(q=>Math.abs(q-z)<1e-4))r.push(z)}
    px=x;pv=v}return r}
const H=1e-4;
const d1=(f,x)=>(f(x+H)-f(x-H))/(2*H);
const fx=(f,x,y)=>(f(x+H,y)-f(x-H,y))/(2*H),fy=(f,x,y)=>(f(x,y+H)-f(x,y-H))/(2*H);
function hess(f,x,y){const h=1e-3;return{a:(f(x+h,y)-2*f(x,y)+f(x-h,y))/(h*h),d:(f(x,y+h)-2*f(x,y)+f(x,y-h))/(h*h),b:(f(x+h,y+h)-f(x+h,y-h)-f(x-h,y+h)+f(x-h,y-h))/(4*h*h)}}
function crit2(f){const out=[];
  for(let sx=-4;sx<=4;sx+=2)for(let sy=-4;sy<=4;sy+=2){let x=sx+.13,y=sy+.07,ok=false;
    for(let i=0;i<40;i++){const gx=fx(f,x,y),gy=fy(f,x,y);if(Math.hypot(gx,gy)<1e-7){ok=true;break}
      const h=hess(f,x,y),D=h.a*h.d-h.b*h.b;if(!isFinite(D)||Math.abs(D)<1e-9)break;
      x-=(h.d*gx-h.b*gy)/D;y-=(-h.b*gx+h.a*gy)/D;if(Math.abs(x)>9||Math.abs(y)>9)break}
    if(ok&&Math.abs(x)<=8&&Math.abs(y)<=8&&!out.some(p=>Math.hypot(p.x-x,p.y-y)<.01)){const h=hess(f,x,y),D=h.a*h.d-h.b*h.b;
      out.push({x,y,z:f(x,y),k:D<-1e-6?'sadl':D>1e-6?(h.a>0?'min':'max'):'?'})}}
  return out}
function deriv(node,v){try{return pretty(math.simplify(math.derivative(node,v)).toString())}catch(e){return null}}

/* ---------- exact roots & critical points (on demand) ---------- */
let PTS=null,PLN='xy',SNAP=false,EXT=5.96,zt=0,PANX=0,PANY=0,FR=false,FL3=null,FLOWON=false;const LOW=matchMedia('(max-width:600px),(pointer:coarse)').matches;const extFor=r=>+Math.pow(1.25,Math.round(Math.log(r*.26)/Math.log(1.25))).toPrecision(3);
const fmt6=n=>!isFinite(n)?'—':Math.abs(n)<1e-9?'0':String(+n.toPrecision(8));
const rcBtn=()=>`<button id="rc" type="button" class="rc">${t('rcb')}</button><div id="rcout"></div>`;
const cmp=(node,v)=>{try{const g=mkf(math.derivative(node,v),['x','y']);return(x,y=0)=>g(x,y)}catch(e){return null}};
function findRoots(g,a=-20,b=20,N=8000){const r=[];let px=a,pv=g(a);const add=z=>{if(!r.some(q=>Math.abs(q-z)<1e-7))r.push(z)};
  if(pv===0)add(a);
  for(let i=1;i<=N;i++){const x=a+(b-a)*i/N,v=g(x);
    if(v===0)add(x);
    else if(isFinite(pv)&&isFinite(v)&&pv*v<0){let lo=px,hi=x,fl=pv;for(let k=0;k<100;k++){const m=(lo+hi)/2,fm=g(m);if(!isFinite(fm))break;if(fl*fm<=0)hi=m;else{lo=m;fl=fm}}if(Math.abs(g(lo)-g(hi))<1e-6)add((lo+hi)/2)}
    if(r.length>200)return[];px=x;pv=v}
  return r.sort((p,q)=>p-q)}
function getRC1(){const f=st.f;let dn=null;try{dn=math.derivative(st.node,'x')}catch(e){}
  const g=cmp(st.node,'x')||(x=>d1(f,x)),h=(dn&&cmp(dn,'x'))||(x=>(g(x+1e-4)-g(x-1e-4))/2e-4);
  const rt=findRoots(f),cr=findRoots(g).map(x=>{const hv=h(x);return{x,y:f(x),k:hv>1e-7?'min':hv<-1e-7?'max':'infl'}});
  cr.forEach(p=>{if(Math.abs(p.y)<1e-9&&!rt.some(q=>Math.abs(q-p.x)<1e-4))rt.push(p.x)});
  return{roots:rt.sort((a,b)=>a-b),crit:cr}}
function getRC2(){const f=st.f,gx=cmp(st.node,'x'),gy=cmp(st.node,'y');let fxx,fxy,fyy;
  try{const nx=math.derivative(st.node,'x'),ny=math.derivative(st.node,'y');fxx=cmp(nx,'x');fxy=cmp(nx,'y');fyy=cmp(ny,'y')}catch(e){}
  const GX=gx||((x,y)=>fx(f,x,y)),GY=gy||((x,y)=>fy(f,x,y)),hs=(x,y)=>fxx&&fxy&&fyy?{a:fxx(x,y),b:fxy(x,y),d:fyy(x,y)}:hess(f,x,y),out=[];
  for(let sx=-9;sx<=9;sx++)for(let sy=-9;sy<=9;sy++){let x=sx+.1234,y=sy+.0713,ok=false;
    for(let i=0;i<60;i++){const a=GX(x,y),b=GY(x,y);if(!isFinite(a)||!isFinite(b))break;if(Math.hypot(a,b)<1e-10){ok=true;break}
      const h=hs(x,y),D=h.a*h.d-h.b*h.b;if(!isFinite(D)||Math.abs(D)<1e-12)break;
      let dx=(h.d*a-h.b*b)/D,dy=(-h.b*a+h.a*b)/D;const s=Math.hypot(dx,dy);if(s>2){dx*=2/s;dy*=2/s}
      x-=dx;y-=dy;if(Math.abs(x)>12||Math.abs(y)>12)break}
    if(ok&&Math.abs(x)<=10&&Math.abs(y)<=10&&!out.some(p=>Math.hypot(p.x-x,p.y-y)<1e-6)){const h=hs(x,y),D=h.a*h.d-h.b*h.b;
      out.push({x,y,z:f(x,y),k:D<-1e-9?'sadl':D>1e-9?(h.a>0?'min':'max'):'infl'})}}
  return out.sort((p,q)=>p.x-q.x||p.y-q.y)}
$('#tools').addEventListener('click',e=>{if(!e.target.closest('#rc')||!st)return;
  const nm={sadl:t('sp'),min:t('mn'),max:t('mx'),infl:t('si')},L=s=>`<div class="cp"><b>${s}</b></div>`,more=n=>n>24?L(`+${n-24}`):'';let h='';
  if(st.kind==='f1'){const r=getRC1();PTS=r;
    h=`<h2>${t('roots')}</h2>`+(r.roots.length?r.roots.slice(0,24).map(x=>L(`x = ${fmt6(x)}`)).join('')+more(r.roots.length):L(t('nonef')))+`<h2>${t('crit')}</h2>`+(r.crit.length?r.crit.slice(0,24).map(p=>L(`${nm[p.k]} → ${fmt6(p.x)}, ${fmt6(p.y)}`)).join('')+more(r.crit.length):L(t('nonef')))+`<div class="hint">x ∈ [−20, 20]</div>`}
  else if(st.kind==='f2'){const c=getRC2();PTS={roots:[],crit:c};
    h=`<h2>${t('crit')}</h2>`+(c.length?c.slice(0,24).map(p=>L(`${nm[p.k]} → ${fmt6(p.x)}, ${fmt6(p.y)}, ${fmt6(p.z)}`)).join('')+more(c.length):L(t('nonef')))+`<div class="hint">x, y ∈ [−10, 10]</div>`}
  $('#rcout').innerHTML=h;redo()});

/* ---------- three.js scene ---------- */
const gl=$('#gl'),renderer=new THREE.WebGLRenderer({canvas:gl,alpha:true,antialias:!matchMedia('(pointer:coarse)').matches});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.1,400);
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
function cloud(n,size,op,colors,r0,r1){const p=new Float32Array(n*3),c=new Float32Array(n*3);
  for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*6.283,r=r0+Math.random()*(r1-r0),s=Math.sqrt(1-u*u);p.set([r*s*Math.cos(a),r*u,r*s*Math.sin(a)],i*3);const col=new THREE.Color(colors[i%colors.length]);c.set([col.r,col.g,col.b],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
  return new THREE.Points(g,new THREE.PointsMaterial({size,map:dot,vertexColors:true,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending}))}
const space=new THREE.Group();space.add(cloud(1600,1.6,.9,['#ffffff','#bfe9ff','#d9c8ff'],60,160),cloud(70,60,.07,['#5ef2ff','#9b7bff','#ff5fa8'],70,140));scene.add(space);
scene.add(new THREE.AmbientLight(0x8890ff,.7));const lamp=new THREE.PointLight(0x5ef2ff,1.4,60);lamp.position.set(6,10,6);scene.add(lamp);
const G=new THREE.Group();scene.add(G);
let th=.8,ph=1.05,rad=21,PA=1;const TG=new THREE.Vector3();
function setCam(){const q=rad*Math.max(1,Math.pow(.92/PA,.75));cam.position.set(TG.x+q*Math.sin(ph)*Math.sin(th),TG.y+q*Math.cos(ph),TG.z+q*Math.sin(ph)*Math.cos(th));cam.lookAt(TG)}
function resize(){const W=innerWidth,Hh=innerHeight,r=$('#vp').getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);PA=Math.min(r.width,r.height)/innerHeight;
  renderer.setPixelRatio(matchMedia('(pointer:coarse)').matches?Math.min(dpr,1.5):dpr);renderer.setSize(W,Hh,false);cam.aspect=W/Hh;
  cam.setViewOffset(W,Hh,-(r.left+r.width/2-W/2),-(r.top+r.height/2-Hh/2),W,Hh);cam.updateProjectionMatrix();
  const c=$('#c2');c.width=r.width*dpr;c.height=r.height*dpr;$('#c3').width=c.width;$('#c3').height=c.height;FCLR=true;schedule(true)}
function clearG(){ARR=[];FL3=null;TG.set(0,0,0);while(G.children.length){const o=G.children.pop();o.traverse(q=>{q.geometry&&q.geometry.dispose();q.material&&q.material.dispose&&q.material.dispose()})}}
const heat=u=>{u=Math.max(0,Math.min(1,u));if(PAL==='solid'){const b=hexRGB(ACC);return u<.5?b.map(v=>v*.2+v*.8*u*2):b.map(v=>v+(255-v)*(u-.5)*1.2)}const S=[[0,[40,70,255]],[.35,[40,220,255]],[.65,[255,235,70]],[1,[255,60,40]]];
  for(let i=1;i<S.length;i++)if(u<=S[i][0]){const a=S[i-1],b=S[i],k=(u-a[0])/(b[0]-a[0]);return a[1].map((v,j)=>v+(b[1][j]-v)*k)}return S[3][1]};
const line=(pts,color,op=1)=>{const g=new THREE.BufferGeometry().setFromPoints(pts);const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:op}));G.add(l);return l};
const TEX={};
function num(txt,x,y,z,col){const k='N'+txt+col;if(!TEX[k]){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.font="600 34px 'Space Grotesk',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(txt,32,34);TEX[k]=new THREE.CanvasTexture(c)}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX[k],depthTest:false,transparent:true,opacity:.8}));s.position.set(x,y,z);s.scale.set(.085*EXT,.085*EXT,1);G.add(s)}
function label(txt,col,x,y,z){const k=txt+col;if(!TEX[k]){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.font="italic 700 64px 'Space Grotesk',serif";g.textAlign='center';g.textBaseline='middle';g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.fillText(txt,48,50);TEX[k]=new THREE.CanvasTexture(c)}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX[k],depthTest:false,transparent:true}));s.position.set(x,y,z);s.scale.set(.22*EXT,.22*EXT,1);G.add(s)}
function axes3(){const L=EXT,sc=EXT/6,zu=!st||!['f1','mat'].includes(st.kind),d=zu?-1:1,V=zu?'z':'y',D=zu?'y':'z',T=v=>String(+(v*sc).toPrecision(3));
  line([new THREE.Vector3(-L,0,0),new THREE.Vector3(L,0,0)],0xff5fa8,.8);line([new THREE.Vector3(0,-L,0),new THREE.Vector3(0,L,0)],0x5ef2ff,.8);line([new THREE.Vector3(0,0,-L),new THREE.Vector3(0,0,L)],0x9b7bff,.8);
  label('x','#ff5fa8',L+.7*sc,0,0);label(V,'#5ef2ff',0,L+.7*sc,0);label(D,'#b79cff',0,0,d*(L+.7*sc));
  for(let v=0,raw=EXT/5,m=Math.pow(10,Math.floor(Math.log10(raw))),stp=[1,2,5,10].map(q=>q*m).find(q=>q>=raw*.9999);(v+=stp)<=EXT+1e-9;){const tx=String(+v.toPrecision(3)),o=.5*sc;[1,-1].forEach(g=>{const p=g*v,t=g<0?'-'+tx:tx;num(t,p,-o,0,'#ff9fc8');num(t,-1.1*o,p,0,'#8fefff');num(t,0,-o,d*p,'#c7b3ff')})}}
function axes3Old(){const L=6,zu=!st||!['f1','mat'].includes(st.kind),d=zu?-1:1,V=zu?'z':'y',D=zu?'y':'z';
  line([new THREE.Vector3(-L,0,0),new THREE.Vector3(L,0,0)],0xff5fa8,.8);line([new THREE.Vector3(0,-L,0),new THREE.Vector3(0,L,0)],0x5ef2ff,.8);line([new THREE.Vector3(0,0,-L),new THREE.Vector3(0,0,L)],0x9b7bff,.8);
  label('x','#ff5fa8',L+.7,0,0);label(V,'#5ef2ff',0,L+.7,0);label(D,'#b79cff',0,0,d*(L+.7));for(let v=-6;v<=6;v++){if(!v)continue;num(v,v,-.5,0,'#ff9fc8');num(v,-.55,v,0,'#8fefff');num(v,0,-.5,d*v,'#c7b3ff')}}

function build3d(){clearG();if(!st)return;
  if(st.kind==='f2'){const N=LOW?40:64,geo=new THREE.PlaneGeometry(1.7*EXT,1.7*EXT,N,N);geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position,zs=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++){let z=st.f(pos.getX(i),-pos.getZ(i));if(!isFinite(z))z=0;z=Math.max(-EXT,Math.min(EXT,z));zs[i]=z;pos.setY(i,z)}
    let lo=1e9,hi=-1e9;zs.forEach(z=>{lo=Math.min(lo,z);hi=Math.max(hi,z)});
    const col=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++){const c=heat((zs[i]-lo)/(hi-lo||1));col.set([c[0]/255,c[1]/255,c[2]/255],i*3)}
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
    if(mode!=='field')G.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.55,metalness:.1,transparent:true,opacity:.92})));
    if(mode!=='field'&&!LOW)G.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.07})));
    if(mode==='field'){const n=FLOWON?22:36,Dm=EXT*.85,Lf=2*Dm/n*.8,A=[],dots=[];let mx=0;
      for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const x=-Dm+2*Dm*i/n,y=-Dm+2*Dm*j/n,gx=fx(st.f,x,y),gy=fy(st.f,x,y),m=Math.hypot(gx,gy),z=st.f(x,y);if(isFinite(m)&&isFinite(z)){A.push([x,y,gx,gy,m,Math.max(-EXT,Math.min(EXT,z))]);mx=Math.max(mx,m)}}
      A.forEach(([x,y,gx,gy,m,z])=>{if(m<1e-5){dots.push(new THREE.Vector3(x,z,-y));return}const u=m/(mx||1);
        arr(new THREE.Vector3(x,z,-y),new THREE.Vector3(gx,m*m,-gy).normalize(),Lf,u,Lf*.4)});
      if(dots.length)G.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(dots),new THREE.PointsMaterial({size:.5,map:dot,color:new THREE.Color(ACC),transparent:true,depthWrite:false})))}}
  else if(R3[st.kind]){R3[st.kind]()}
  else if(st.kind==='f1'){const p=[];let prev=null;for(let i=0;i<=400;i++){const x=(-10+i/20)*EXT/6,y=st.f(x);const ok=isFinite(y)&&Math.abs(y)<2*EXT;if(ok&&prev)p.push(prev,new THREE.Vector3(x,y,0));prev=ok?new THREE.Vector3(x,y,0):null}line(p,new THREE.Color(ACC))}
  else if(st.kind==='mat'){const n=st.n,A=st.A,V=[],E=[];
    for(let i=0;i<1<<n;i++)V.push([...Array(n)].map((_,k)=>(i>>k&1)?1:-1));
    for(let i=0;i<1<<n;i++)for(let k=0;k<n;k++){const j=i^(1<<k);if(i<j)E.push([i,j])}
    const proj=v=>{if(n===3)return new THREE.Vector3(v[0],v[1],v[2]);const s=2.4/Math.max(.4,3.4-v[3]);return new THREE.Vector3(v[0]*s,v[1]*s,v[2]*s)};
    const app=v=>A.map(r=>r.reduce((s,a,k)=>s+a*v[k],0));
    const mk=(f,c,o)=>{const p=[];E.forEach(([i,j])=>p.push(f(V[i]),f(V[j])));line(p,c,o)};
    mk(v=>proj(v).multiplyScalar(2),0x9b7bff,.35);mk(v=>proj(app(v)).multiplyScalar(2),new THREE.Color(ACC),1)}
  if(PTS){const add=(a,c)=>{if(a.length)G.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(a),new THREE.PointsMaterial({size:.7,map:dot,color:c,transparent:true,depthTest:false})))};
    if(st.kind==='f2')add(PTS.crit.map(p=>new THREE.Vector3(p.x,Math.max(-6,Math.min(6,p.z)),-p.y)),0xffd36b);
    else if(st.kind==='f1'){add(PTS.roots.map(r=>new THREE.Vector3(r,0,0)),0xff5fa8);add(PTS.crit.map(p=>new THREE.Vector3(p.x,p.y,0)),0xffd36b)}}
  flushArr();if(FLOWON&&(mode==='3d'||mode==='field'))makeFlow3();axes3()}

/* ---------- 2D canvas ---------- */
const c2=$('#c2'),g2=c2.getContext('2d');
function draw2d(){const W=c2.width,Hh=c2.height,dpr=W/c2.clientWidth;g2.clearRect(0,0,W,Hh);if(!st||mode!=='2d')return;
  const k=Math.min(W,Hh)/(2*R),ox=W/2+PANX*dpr,oy=Hh/2+PANY*dpr;let X=x=>ox+x*k,Y=y=>oy-y*k,xr=R*W/Math.min(W,Hh);
  if(st.kind==='norm'){const{mu,sd}=st,x0=mu-4.5*sd,x1=mu+4.5*sd,pk=1/(sd*Math.sqrt(2*Math.PI));
    const mx=x=>60*dpr+(x-x0)/(x1-x0)*(W-90*dpr),my=y=>Hh-50*dpr-y/(pk*1.15)*(Hh-110*dpr);
    const pdf=x=>pk*Math.exp(-((x-mu)**2)/(2*sd*sd)),cdf=x=>.5*(1+math.erf((x-mu)/(sd*Math.SQRT2)));
    g2.strokeStyle='rgba(255,255,255,.25)';g2.lineWidth=dpr;g2.beginPath();g2.moveTo(mx(x0),my(0));g2.lineTo(mx(x1),my(0));g2.stroke();
    g2.fillStyle='rgba(155,123,255,.28)';g2.beginPath();g2.moveTo(mx(mu-sd),my(0));for(let x=mu-sd;x<=mu+sd;x+=sd/40)g2.lineTo(mx(x),my(pdf(x)));g2.lineTo(mx(mu+sd),my(0));g2.fill();
    const curve=(f,s,c)=>{g2.strokeStyle=c;g2.shadowColor=c;g2.shadowBlur=10*dpr;g2.lineWidth=2.5*dpr;g2.beginPath();for(let i=0;i<=300;i++){const x=x0+(x1-x0)*i/300,y=f(x)*s;i?g2.lineTo(mx(x),my(y)):g2.moveTo(mx(x),my(y))}g2.stroke();g2.shadowBlur=0};
    curve(pdf,1,ACC);curve(cdf,pk*1.1,'#ff5fa8');
    g2.setLineDash([6*dpr,6*dpr]);g2.strokeStyle='#e6eeff';g2.beginPath();g2.moveTo(mx(mu),my(0));g2.lineTo(mx(mu),my(pk*1.15));g2.stroke();g2.setLineDash([]);
    g2.fillStyle='#8a97c0';g2.font=`${12*dpr}px 'Space Grotesk',sans-serif`;g2.textAlign='center';
    for(let i=-4;i<=4;i++)g2.fillText(i?`μ${i>0?'+':'−'}${Math.abs(i)>1?Math.abs(i):''}σ`:'μ',mx(mu+i*sd),my(0)+18*dpr);
    g2.fillStyle='#5ef2ff';g2.textAlign='left';g2.fillText('PDF',70*dpr,30*dpr);g2.fillStyle='#ff5fa8';g2.fillText('CDF',115*dpr,30*dpr);return}
  // grid + axes
  const stp=(()=>{const raw=R/5,m=Math.pow(10,Math.floor(Math.log10(raw)));return[1,2,5,10].map(q=>q*m).find(q=>q>=raw*.9999)})();g2.font=`${11*dpr}px 'Space Grotesk',sans-serif`;g2.fillStyle='#8a97c0';
  g2.lineWidth=dpr;
  if(st.kind==='f2'&&PLN==='xy'&&PAL!=='none'){const cs=Math.max((PT.size?14:7)*dpr,10),RK=f2rank(k,W,Hh,ox,oy);for(let px=0;px<W;px+=cs)for(let py=0;py<Hh;py+=cs){const x=(px+cs/2-ox)/k,y=(oy-py-cs/2)/k;let z=st.f(x,y);if(!isFinite(z))continue;const c=heat(RK(z));g2.fillStyle=`rgba(${c[0]|0},${c[1]|0},${c[2]|0},.55)`;g2.fillRect(px,py,cs,cs)}g2.fillStyle='#8a97c0'}
  for(let v=Math.floor(-ox/k/stp)*stp;v<=(W-ox)/k;v+=stp){g2.strokeStyle='rgba(94,242,255,.09)';g2.beginPath();g2.moveTo(X(v),0);g2.lineTo(X(v),Hh);g2.stroke();if(Math.abs(v)>1e-9){g2.textAlign='center';g2.fillText(+v.toPrecision(5),X(v),oy+14*dpr)}}
  for(let v=Math.floor((oy-Hh)/k/stp)*stp;v<=oy/k;v+=stp){g2.strokeStyle='rgba(94,242,255,.09)';g2.beginPath();g2.moveTo(0,Y(v));g2.lineTo(W,Y(v));g2.stroke();if(Math.abs(v)>1e-9){g2.textAlign='left';g2.fillText(+v.toPrecision(5),ox+5*dpr,Y(v)-3*dpr)}}
  g2.strokeStyle='rgba(230,238,255,.55)';g2.lineWidth=1.5*dpr;g2.beginPath();g2.moveTo(0,oy);g2.lineTo(W,oy);g2.moveTo(ox,0);g2.lineTo(ox,Hh);g2.stroke();
  g2.save();g2.shadowBlur=0;g2.font=`italic 700 ${17*dpr}px 'Space Grotesk',serif`;g2.textAlign='right';g2.fillStyle='#ff5fa8';g2.fillText(PLN[0],W-10*dpr,oy-8*dpr);g2.textAlign='left';g2.fillStyle='#5ef2ff';g2.fillText(PLN[1],ox+10*dpr,20*dpr);g2.restore();
  g2.shadowColor=ACC;g2.shadowBlur=12*dpr;g2.lineWidth=2.5*dpr;g2.strokeStyle=ACC;
  if(PLN!=='xy'&&SL(st)){mkc(X,Y,k,dpr,W,Hh).seg(SL(st))}
  else if(st.kind==='f2'){const c=mkc(X,Y,k,dpr,W,Hh),f=st.f;let lo=1e9,hi=-1e9;for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){const z=f(c.x0+(c.x1-c.x0)*i/24,c.y0+(c.y1-c.y0)*j/24);if(isFinite(z)){lo=Math.min(lo,z);hi=Math.max(hi,z)}}
    const lv=[];for(let i=1;i<=4;i++)lv.push(lo+(hi-lo)*i/5);if(lo<0&&hi>0)lv.push(0);
    lv.forEach(L=>{g2.strokeStyle=L===0?ACC:'rgba(255,255,255,.6)';g2.lineWidth=(L===0?2.5:1.2)*dpr;g2.shadowBlur=L===0?10*dpr:0;c.seg((x,y)=>f(x,y)-L)})}
  else if(st.kind==='f1'){g2.beginPath();let pen=false,py0=0;for(let px=0;px<=W;px+=1){const x=(px-ox)/k,y=st.f(x),py=Y(y);if(!isFinite(y)||Math.abs(py-py0)>Hh*1.5&&pen){pen=false;continue}if(!pen){g2.moveTo(px,py);pen=true}else g2.lineTo(px,py);py0=py}g2.stroke();
    g2.shadowBlur=0;if(PTS){[[PTS.roots.map(r=>[r,0]),'#ff5fa8'],[PTS.crit.map(p=>[p.x,p.y]),'#ffd36b']].forEach(([a,c])=>{g2.fillStyle=c;g2.strokeStyle='#fff';g2.lineWidth=dpr;a.forEach(([px,py])=>{g2.beginPath();g2.arc(X(px),Y(py),5*dpr,0,7);g2.fill();g2.stroke()})})}}
  else if(D2[st.kind]){D2[st.kind](mkc(X,Y,k,dpr,W,Hh))}
  else if(st.kind==='mat'&&st.n===2){const A=st.A,ap=([x,y])=>[A[0][0]*x+A[0][1]*y,A[1][0]*x+A[1][1]*y],sq=[[0,0],[1,0],[1,1],[0,1]];
    const path=pts=>{g2.beginPath();pts.forEach((p,i)=>i?g2.lineTo(X(p[0]),Y(p[1])):g2.moveTo(X(p[0]),Y(p[1])));g2.closePath()};
    g2.shadowBlur=0;g2.setLineDash([5*dpr,5*dpr]);g2.strokeStyle='#9b7bff';path(sq);g2.stroke();g2.setLineDash([]);
    g2.shadowBlur=12*dpr;g2.strokeStyle=ACC;g2.fillStyle=ACC+'33';path(sq.map(ap));g2.fill();g2.stroke();g2.shadowBlur=0;
    [[[1,0],'#ff5fa8'],[[0,1],'#ffd36b']].forEach(([v,c])=>{const e=ap(v);g2.strokeStyle=c;g2.lineWidth=3*dpr;g2.beginPath();g2.moveTo(ox,oy);g2.lineTo(X(e[0]),Y(e[1]));g2.stroke()})}
  drawExtras(X,Y,k,ox,oy,dpr,W,Hh);V2={ox,oy,k,dpr,W,H:Hh};FCLR=true;if(st.kind==='vf'||st.kind==='ode'||st.kind==='f2')flowStart();g2.shadowBlur=0;if(PTS&&st.kind==='f2'){g2.fillStyle='#ffd36b';g2.strokeStyle='#fff';g2.lineWidth=dpr;PTS.crit.forEach(p=>{g2.beginPath();g2.arc(X(p.x),Y(p.y),5*dpr,0,7);g2.fill();g2.stroke()})}
  g2.shadowBlur=0}

const PI_={xy:[0,1],xz:[0,2],yz:[1,2]};
const pj=p=>{const a=PI_[PLN];return[p[a[0]]??0,p[a[1]]??0]};
const SL=s=>{const a=PI_[PLN],G3={f1:(x,y,z)=>s.f(x)-y,f2:(x,y,z)=>s.f(x,y)-z,imp2:(x,y,z)=>s.F(x,y),imp3:s.F}[s.kind];return G3?(h,v)=>{const l=[0,0,0];l[a[0]]=h;l[a[1]]=v;return G3(...l)}:null};
function f2rank(k,W,H,ox,oy){const A=[];for(let i=0;i<=30;i++)for(let j=0;j<=30;j++){const z=st.f((-ox+W*i/30)/k,(oy-H*j/30)/k);if(isFinite(z))A.push(z)}A.sort((a,b)=>a-b);const n=A.length||1;return z=>{let lo=0,hi=A.length;while(lo<hi){const m=(lo+hi)>>1;A[m]<z?lo=m+1:hi=m}return lo/n}}
/* ---------- new equation types: 2D ---------- */
const rgb=c=>`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
function mkc(X,Y,k,dpr,W,H){const ox=X(0),oy=Y(0),x0=-ox/k,x1=(W-ox)/k,y0=(oy-H)/k,y1=oy/k,xr=(x1-x0)/2,yr=(y1-y0)/2,c={k,xr,yr,x0,x1,y0,y1,dpr,X,Y,W,H};
  c.seg=F=>{const s=ms(F,x0,x1,y0,y1,Math.ceil(W/(7*dpr)),Math.ceil(H/(7*dpr)));g2.beginPath();for(let i=0;i<s.length;i+=4){g2.moveTo(X(s[i]),Y(s[i+1]));g2.lineTo(X(s[i+2]),Y(s[i+3]))}g2.stroke()};
  c.path=(fn,a,b,n=3000)=>{g2.beginPath();let pen=false;for(let i=0;i<=n;i++){const p=fn(a+(b-a)*i/n);if(!p.every(v=>isFinite(v)&&Math.abs(v)<1e4)){pen=false;continue}pen?g2.lineTo(X(p[0]),Y(p[1])):g2.moveTo(X(p[0]),Y(p[1]));pen=true}g2.stroke()};
  c.arrow=(px,py,ang,L,col)=>{g2.strokeStyle=col;g2.fillStyle=col;g2.lineWidth=1.8*dpr;const ex=px+L*Math.cos(ang),ey=py-L*Math.sin(ang),hl=Math.min(9*dpr,L*.45);g2.beginPath();g2.moveTo(px,py);g2.lineTo(ex,ey);g2.stroke();g2.beginPath();g2.moveTo(ex,ey);g2.lineTo(ex-hl*Math.cos(ang-.45),ey+hl*Math.sin(ang-.45));g2.lineTo(ex-hl*Math.cos(ang+.45),ey+hl*Math.sin(ang+.45));g2.closePath();g2.fill()};
  c.grid=n=>{const sp=2*xr/n,o=[];for(let x=x0+sp/2;x<x1;x+=sp)for(let y=y0+sp/2;y<y1;y+=sp)o.push([x,y]);return{sp,pts:o}};
  return c}
let V2=null,FCLR=true,fraf=0;const c3=$('#c3'),g3=c3.getContext('2d');
function flowStart(){if(fraf)return;(function f(){fraf=requestAnimationFrame(f);flowStep()})()}
function flowStep(){const ok=FLOWON&&st&&mode==='2d'&&(st.kind==='vf'||st.kind==='ode'||(st.kind==='f2'&&PLN==='xy'&&PAL!=='none'))&&V2&&!document.hidden;
  if(!ok){g3.clearRect(0,0,c3.width,c3.height);cancelAnimationFrame(fraf);fraf=0;return}
  const{ox,oy,k,dpr,W,H}=V2,fld=st.kind==='vf'?(x,y)=>[st.fs[0](x,y,0),st.fs[1](x,y,0)]:st.kind==='ode'?(x,y)=>[1,st.f(x,y)]:(x,y)=>[fx(st.f,x,y),fy(st.f,x,y)];
  if(FCLR){g3.clearRect(0,0,c3.width,c3.height);FCLR=false}
  if(st._fmK!==k){let m=1e-9;for(let i=0;i<14;i++)for(let j=0;j<14;j++){const v=fld(((i+.5)/14*W-ox)/k,(oy-(j+.5)/14*H)/k),s=Math.hypot(v[0],v[1]);if(isFinite(s))m=Math.max(m,s)}st._fm=m;st._fmK=k}
  g3.globalCompositeOperation='destination-out';g3.fillStyle='rgba(0,0,0,.09)';g3.fillRect(0,0,c3.width,c3.height);g3.globalCompositeOperation='source-over';g3.lineWidth=1.6*dpr;g3.lineCap='round';
  const FP=st._fp||(st._fp=[]),N=LOW?420:850,h0=2.2*dpr/k,fm=st._fm,sp=p=>{p.x=(Math.random()*W-ox)/k;p.y=(oy-Math.random()*H)/k;p.a=Math.random()*90};
  while(FP.length<N){const p={};sp(p);FP.push(p)}
  for(const p of FP){const v=fld(p.x,p.y),s=Math.hypot(v[0],v[1]);if(!isFinite(s)||s<1e-9||p.a>110){sp(p);p.a=0;continue}
    const hh=h0*(.4+.9*Math.min(1,s/fm)),v2=fld(p.x+v[0]/s*hh/2,p.y+v[1]/s*hh/2),s2=Math.hypot(v2[0],v2[1]);if(!isFinite(s2)||s2<1e-9){sp(p);continue}
    const nx=p.x+v2[0]/s2*hh,ny=p.y+v2[1]/s2*hh,px=ox+p.x*k,py=oy-p.y*k,qx=ox+nx*k,qy=oy-ny*k;
    if(qx<0||qx>W||qy<0||qy>H){sp(p);p.a=0;continue}
    const c=heat(Math.min(1,s/fm));g3.strokeStyle=`rgba(${c[0]|0},${c[1]|0},${c[2]|0},.85)`;g3.beginPath();g3.moveTo(px,py);g3.lineTo(qx,qy);g3.stroke();p.x=nx;p.y=ny;p.a++}}
const D2={
  fractal:c=>{const{W,H,dpr,k}=c,cs=Math.max((PT.size?6:2.5)*dpr,2),w=Math.ceil(W/cs),h=Math.ceil(H/cs),img=g2.createImageData(w,h),d=img.data,ox=c.X(0),oy=c.Y(0),mi=Math.min(700,Math.round(80+28*Math.max(0,Math.log2(1.6/R)))),J=st.julia;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const px=(i+.5)*cs,py=(j+.5)*cs,x0=(px-ox)/k,y0=(oy-py)/k;let zr=J?x0:0,zi=J?y0:0;const a=J?J[0]:x0,b=J?J[1]:y0;let n=0,r2=zr*zr,i2=zi*zi;
      while(n<mi&&r2+i2<=256){zi=2*zr*zi+b;zr=r2-i2+a;r2=zr*zr;i2=zi*zi;n++}
      const p=(j*w+i)*4;if(n>=mi){d[p]=4;d[p+1]=5;d[p+2]=13;d[p+3]=255}else{const nu=n+1-Math.log(Math.log(r2+i2)/2)/Math.LN2,w=Math.sqrt(nu)*.4,rr=.5+.5*Math.sin(6.283*(w+.62)),gg=.5+.5*Math.sin(6.283*(w+.9)),bb=.5+.5*Math.sin(6.283*(w+.2));d[p]=20+215*rr*rr;d[p+1]=15+170*gg*gg;d[p+2]=60+195*bb}d[p+3]=255}
    const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;tmp.getContext('2d').putImageData(img,0,0);g2.save();g2.shadowBlur=0;g2.globalCompositeOperation='destination-over';g2.drawImage(tmp,0,0,w*cs,h*cs);g2.restore()},
  sys3:c=>{const T=sysTraj(st);g2.shadowBlur=0;g2.lineWidth=1.6*c.dpr;const ch=90;for(let s=0;s<T.n-1;s+=ch){const u=s/T.n,cl=heat(u);g2.strokeStyle=rgb(cl);g2.beginPath();for(let i=s;i<=Math.min(T.n-1,s+ch);i++){const p=pj([T.a[i*3],T.a[i*3+1],T.a[i*3+2]]);i===s?g2.moveTo(c.X(p[0]),c.Y(p[1])):g2.lineTo(c.X(p[0]),c.Y(p[1]))}g2.stroke()}},
  imp2:c=>c.seg(st.F),
  imp3:c=>{c.seg((x,y)=>st.F(x,y,0));g2.shadowBlur=0;g2.fillStyle='#8a97c0';g2.textAlign='left';g2.font=`${12*c.dpr}px 'Space Grotesk',sans-serif`;g2.fillText('slice z = 0  (switch to 3D for the surface)',12*c.dpr,20*c.dpr)},
  pol:c=>c.path(th=>{const r=st.f(th);return[r*Math.cos(th),r*Math.sin(th)]},0,2*TAU),
  cur2:c=>c.path(q=>[st.X(q),st.Y(q)],-TAU,TAU),
  cur3:c=>c.path(q=>pj([st.X(q),st.Y(q),st.Z(q)]),-TAU,TAU),
  pts:c=>{g2.shadowBlur=0;g2.fillStyle=ACC;g2.textAlign='left';g2.font=`${13*c.dpr}px 'Space Grotesk',sans-serif`;st.pts().forEach(p=>{if(!p.every(isFinite))return;g2.beginPath();const h=pj(p);g2.arc(c.X(h[0]),c.Y(h[1]),5*c.dpr,0,7);g2.fill();g2.fillText(`(${p.map(fmt6).join(', ')})`,c.X(h[0])+9*c.dpr,c.Y(h[1])-9*c.dpr)})},
  vf:c=>{g2.shadowBlur=0;const{sp,pts}=c.grid(28),A=pts.map(([x,y])=>{const a=PI_[PLN],loc=[0,0,0];loc[a[0]]=x;loc[a[1]]=y;const w=st.fs.map(f=>f(...loc));if(w.length<3)w.push(0);const p=w[a[0]],q=w[a[1]];return[x,y,p,q,Math.hypot(p,q)]}).filter(a=>isFinite(a[4])&&a[4]>1e-12),mx=Math.max(...A.map(a=>a[4]),1e-9);
    A.forEach(([x,y,p,q,m])=>{const u=m/mx;c.arrow(c.X(x),c.Y(y),Math.atan2(q,p),sp*c.k*.75,rgb(heat(u)).replace('rgb','rgba').replace(')',',.5)'))})},
  ode:c=>{g2.shadowBlur=0;const{sp,pts}=c.grid(30);pts.forEach(([x,y])=>{const m=st.f(x,y);if(!isFinite(m))return;const L=sp*c.k*.7,a=Math.atan2(m,1);c.arrow(c.X(x)-L/2*Math.cos(a),c.Y(y)+L/2*Math.sin(a),a,L,'rgba(155,123,255,.7)')});
    g2.strokeStyle=ACC;g2.lineWidth=2.5*c.dpr;g2.shadowColor=ACC;g2.shadowBlur=10*c.dpr;odeCurves(st.f,7,Math.max(Math.abs(c.x0),Math.abs(c.x1))+2).forEach(cv=>{g2.beginPath();cv.forEach((p,i)=>i?g2.lineTo(c.X(p[0]),c.Y(p[1])):g2.moveTo(c.X(p[0]),c.Y(p[1])));g2.stroke()})}
};

/* ---------- animated flow in 3D ---------- */
function makeFlow3(){const kind=st.kind;let fld,surf=false;
  if(kind==='vf')fld=(x,y,z)=>{const v=st.fs.map(f=>f(x,y,z));if(v.length<3)v.push(0);return v};
  else if(kind==='ode')fld=(x,y)=>[1,st.f(x,y),0];
  else if(kind==='f2'){surf=true;fld=(x,y)=>{const gx=fx(st.f,x,y),gy=fy(st.f,x,y);return[gx,gy,gx*gx+gy*gy]}}
  else return;
  const D=EXT*.85,N=LOW?900:2200,L=LOW?10:16,vol=kind==='vf'&&st.dim===3,hist=new Float32Array(N*L*3),P3=new Float32Array(N*3),age=new Float32Array(N),rgb=new Float32Array(N*3),pos=new Float32Array(N*(L-1)*6),col=new Float32Array(N*(L-1)*6);
  let fm=1e-9;for(let i=0;i<10;i++)for(let j=0;j<10;j++)for(let k=0;k<(vol?10:1);k++){const v=fld(-D+2*D*(i+.5)/10,-D+2*D*(j+.5)/10,-D+2*D*(k+.5)/10),s=Math.hypot(v[0],v[1],v[2]);if(isFinite(s))fm=Math.max(fm,s)}
  const zOf=(x,y)=>Math.max(-EXT,Math.min(EXT,st.f(x,y))),
    seed=i=>{const x=(Math.random()*2-1)*D,y=(Math.random()*2-1)*D,z=surf?zOf(x,y):(Math.random()*2-1)*D*(vol?1:.4);P3[i*3]=x;P3[i*3+1]=y;P3[i*3+2]=z;age[i]=Math.random()*80;for(let j=0;j<L;j++){const o=(i*L+j)*3;hist[o]=x;hist[o+1]=y;hist[o+2]=z}};
  for(let i=0;i<N;i++)seed(i);
  const geo=new THREE.BufferGeometry(),aP=new THREE.BufferAttribute(pos,3),aC=new THREE.BufferAttribute(col,3);geo.setAttribute('position',aP);geo.setAttribute('color',aC);
  const ls=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));ls.frustumCulled=false;G.add(ls);
  let head=0;
  FL3={tick(){head=(head+1)%L;
    for(let i=0;i<N;i++){let x=P3[i*3],y=P3[i*3+1],z=P3[i*3+2];const v=fld(x,y,z),s=Math.hypot(v[0],v[1],v[2]);
      if(!isFinite(s)||s<1e-9||age[i]>150||Math.abs(x)>D||Math.abs(y)>D||Math.abs(z)>D*1.25){seed(i);continue}
      const hh=D*.011*(.4+.9*Math.min(1,s/fm)),v2=fld(x+v[0]/s*hh/2,y+v[1]/s*hh/2,z+v[2]/s*hh/2),s2=Math.hypot(v2[0],v2[1],v2[2]);if(!isFinite(s2)||s2<1e-9){seed(i);continue}
      x+=v2[0]/s2*hh;y+=v2[1]/s2*hh;z=surf?zOf(x,y):z+v2[2]/s2*hh;P3[i*3]=x;P3[i*3+1]=y;P3[i*3+2]=z;age[i]++;
      const c=heat(Math.min(1,s/fm));rgb[i*3]=c[0]/255;rgb[i*3+1]=c[1]/255;rgb[i*3+2]=c[2]/255;const o=(i*L+head)*3;hist[o]=x;hist[o+1]=y;hist[o+2]=z+(surf?.06:0)}
    for(let i=0;i<N;i++)for(let j=0;j<L-1;j++){const a=(i*L+((head-j+L)%L))*3,b=(i*L+((head-j-1+L)%L))*3,o=(i*(L-1)+j)*6,f=Math.pow(1-j/(L-1),1.6)*.9;
      pos[o]=hist[a];pos[o+1]=hist[a+2];pos[o+2]=-hist[a+1];pos[o+3]=hist[b];pos[o+4]=hist[b+2];pos[o+5]=-hist[b+1];
      col[o]=col[o+3]=rgb[i*3]*f;col[o+1]=col[o+4]=rgb[i*3+1]*f;col[o+2]=col[o+5]=rgb[i*3+2]*f}
    aP.needsUpdate=true;aC.needsUpdate=true}};FL3.tick()}

/* ---------- new equation types: 3D ---------- */
const V3=(x,y,z=0)=>new THREE.Vector3(x,z,-y);
const rgbc=u=>{const c=heat(u);return new THREE.Color(c[0]/255,c[1]/255,c[2]/255)};
let ARR=[];
const arr=(o,d,L,u,hl)=>ARR.push([o,d,L,u,hl||L*.38]);
function flushArr(){const A=ARR;ARR=[];if(!A.length)return;const sp=[],sc=[],cone=new THREE.ConeGeometry(.3,1,8);cone.translate(0,.5,0);
  const im=new THREE.InstancedMesh(cone,new THREE.MeshBasicMaterial({color:0xffffff}),A.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),one=new THREE.Vector3();
  A.forEach(([o,d,L,u,hl],i)=>{const c=rgbc(u),dn=d.clone().normalize(),base=o.clone().addScaledVector(dn,L-hl);sp.push(o.x,o.y,o.z,base.x,base.y,base.z);sc.push(c.r,c.g,c.b,c.r,c.g,c.b);
    q.setFromUnitVectors(Y,dn);one.set(hl,hl,hl);m.compose(base,q,one);im.setMatrixAt(i,m);if(im.setColorAt)im.setColorAt(i,c)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));g.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));
  G.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true})));G.add(im)}
const pts3=(a,col,size)=>{if(a.length)G.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(a),new THREE.PointsMaterial({size,map:dot,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})))};
const segs3=s=>{const p=[];for(let i=0;i<s.length;i+=4)p.push(V3(s[i],s[i+1]),V3(s[i+2],s[i+3]));line(p,new THREE.Color(ACC))};
const path3=(fn,a,b,n=2500)=>{const p=[];let prev=null;for(let i=0;i<=n;i++){const q=fn(a+(b-a)*i/n),cur=q.every(v=>isFinite(v)&&Math.abs(v)<30)?V3(...q):null;if(cur&&prev)p.push(prev,cur);prev=cur}line(p,new THREE.Color(ACC))};
function tag(txt,pos){const k='T'+txt;if(!TEX[k]){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font="600 30px 'Space Grotesk',sans-serif";g.textAlign='center';g.textBaseline='middle';g.shadowColor='#5ef2ff';g.shadowBlur=10;g.fillStyle='#e6eeff';g.fillText(txt,128,32);TEX[k]=new THREE.CanvasTexture(c)}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX[k],depthTest:false,transparent:true}));s.position.copy(pos).add(new THREE.Vector3(0,.7*EXT/6,0));s.scale.set(4*EXT/6,EXT/6,1);G.add(s)}
function meshOf(pos,col,idx){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));if(idx)geo.setIndex(idx);geo.computeVertexNormals();
  G.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.5,metalness:.1,transparent:true,opacity:.88})));if(!LOW)G.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.07})))}
const R3={
  fractal:()=>{const N=LOW?90:140,J=st.julia,x0=J?-1.6:-2.2,x1=J?1.6:.9,y0=-1.5,y1=1.5,pos=[],col=[],idx=[],mi=70;
    for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const cx=x0+(x1-x0)*i/N,cy=y0+(y1-y0)*j/N;let zr=J?cx:0,zi=J?cy:0;const a=J?J[0]:cx,b=J?J[1]:cy;let n=0;while(n<mi&&zr*zr+zi*zi<=4){const t=zr*zr-zi*zi+a;zi=2*zr*zi+b;zr=t;n++}const u=n/mi,c=heat(u);pos.push(cx,u*1.6,-cy);col.push(c[0]/255,c[1]/255,c[2]/255)}
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j;idx.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}meshOf(pos,col,idx)},
  sys3:()=>{const T=sysTraj(st);if(T.n<2)return;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<T.n;i++)for(let c=0;c<3;c++){const v=T.a[i*3+c];lo[c]=Math.min(lo[c],v);hi[c]=Math.max(hi[c],v)}
    TG.copy(V3((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2));const pos=[],col=[];
    for(let i=1;i<T.n;i++){const a=V3(T.a[i*3-3],T.a[i*3-2],T.a[i*3-1]),b=V3(T.a[i*3],T.a[i*3+1],T.a[i*3+2]),c=heat(i/T.n);pos.push(a.x,a.y,a.z,b.x,b.y,b.z);col.push(c[0]/255,c[1]/255,c[2]/255,c[0]/255,c[1]/255,c[2]/255)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));G.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9})))},
  imp2:()=>{const E=EXT*5/3;segs3(ms(st.F,-E,E,-E,E,200,200))},
  imp3:()=>{const T=isoTris(st.F,LOW?34:48,-EXT);if(!T.length)return;let lo=1e9,hi=-1e9;for(let i=2;i<T.length;i+=3){lo=Math.min(lo,T[i]);hi=Math.max(hi,T[i])}const u=z=>(z-lo)/(hi-lo||1);
    if(mode==='field'){const n=T.length/9,step=Math.max(1,Math.floor(n/700)),F=st.F,e=1e-3;
      for(let i=0;i<n;i+=step){const b=i*9,x=(T[b]+T[b+3]+T[b+6])/3,y=(T[b+1]+T[b+4]+T[b+7])/3,z=(T[b+2]+T[b+5]+T[b+8])/3,gx=(F(x+e,y,z)-F(x-e,y,z))/(2*e),gy=(F(x,y+e,z)-F(x,y-e,z))/(2*e),gz=(F(x,y,z+e)-F(x,y,z-e))/(2*e),m=Math.hypot(gx,gy,gz);if(m>1e-9&&isFinite(m))arr(V3(x,y,z),V3(gx/m,gy/m,gz/m).normalize(),.45*EXT/6,u(z),.18*EXT/6)}return}
    const pos=new Float32Array(T.length),col=new Float32Array(T.length);
    for(let i=0;i<T.length;i+=3){pos[i]=T[i];pos[i+1]=T[i+2];pos[i+2]=-T[i+1];const c=heat(u(T[i+2]));col[i]=c[0]/255;col[i+1]=c[1]/255;col[i+2]=c[2]/255}
    meshOf(pos,col)},
  pol:()=>path3(th=>{const r=st.f(th);return[r*Math.cos(th),r*Math.sin(th),0]},0,2*TAU),
  cur2:()=>path3(q=>[st.X(q),st.Y(q),0],-TAU,TAU),
  cur3:()=>path3(q=>[st.X(q),st.Y(q),st.Z(q)],-TAU,TAU),
  surf:()=>{const N=64,pos=[],col=[],idx=[],zs=[];
    for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){let x=st.X(TAU*i/N,TAU*j/N),y=st.Y(TAU*i/N,TAU*j/N),z=st.Z(TAU*i/N,TAU*j/N);if(![x,y,z].every(isFinite))x=y=z=0;pos.push(x,z,-y);zs.push(z)}
    const lo=Math.min(...zs),hi=Math.max(...zs);
    if(mode==='field'){const e=1e-4,p=(a,b)=>[st.X(a,b),st.Y(a,b),st.Z(a,b)];for(let i=0;i<36;i++)for(let j=0;j<36;j++){const u=TAU*(i+.5)/36,v=TAU*(j+.5)/36,c0=p(u,v),a1=p(u+e,v),a2=p(u-e,v),b1=p(u,v+e),b2=p(u,v-e),pu=a1.map((q,k)=>q-a2[k]),pv=b1.map((q,k)=>q-b2[k]),n=[pu[1]*pv[2]-pu[2]*pv[1],pu[2]*pv[0]-pu[0]*pv[2],pu[0]*pv[1]-pu[1]*pv[0]],m=Math.hypot(...n);
      if(m>1e-12&&c0.every(isFinite))arr(V3(...c0),V3(n[0]/m,n[1]/m,n[2]/m).normalize(),.45*EXT/6,(c0[2]-lo)/(hi-lo||1),.17*EXT/6)}return}
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j;idx.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
    zs.forEach(z=>{const c=heat((z-lo)/(hi-lo||1));col.push(c[0]/255,c[1]/255,c[2]/255)});meshOf(pos,col,idx)},
  pts:()=>{const p=st.pts().filter(q=>q.every(isFinite)),Vs=p.map(q=>V3(q[0],q[1],q[2]||0));
    if(mode==='field')Vs.forEach(v=>{const L=v.length();if(L>1e-6)arr(new THREE.Vector3(),v.clone().normalize(),L,.7,Math.min(.5,L*.3))});
    pts3(Vs,new THREE.Color(ACC),.9);p.forEach((q,i)=>tag(`(${q.map(fmt6).join(', ')})`,Vs[i]))},
  vf:()=>{if(FLOWON&&mode==='3d')return;const hf=FLOWON?2:1,q4=hf===2?2:4,q12=hf===2?6:12,d=st.dim,A=[],r=d===3?[...Array(q4*2+1)].map((_,i)=>(i-q4)*EXT*.75/q4):[...Array(q12*2+1)].map((_,i)=>(i-q12)*EXT/q12),zs=d===3?r:[0],sp=d===3?EXT*.75/q4:EXT/q12;let mx=1e-9;
    for(const x of r)for(const y of r)for(const z of zs){const v=st.fs.map(f=>f(x,y,z));if(v.length<3)v.push(0);const m=Math.hypot(...v);if(isFinite(m)){A.push([x,y,z,v,m]);mx=Math.max(mx,m)}}
    A.forEach(([x,y,z,v,m])=>{if(m<1e-9)return;const u=m/mx;arr(V3(x,y,z),V3(v[0],v[1],v[2]).normalize(),sp*.8,u,sp*.3)})},
  ode:()=>{const f=st.f;if(!(FLOWON&&mode==='3d'))for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){const x=i*EXT/12,y=j*EXT/12,m=f(x,y);if(isFinite(m))arr(V3(x,y),V3(1,m).normalize(),EXT/12*.8,Math.min(1,Math.abs(m)/4),EXT/12*.3)}
    odeCurves(f).forEach(c=>line(c.slice(1).flatMap((q,i)=>[V3(...c[i]),V3(...q)]),new THREE.Color(ACC)))}
};

/* ---------- loop / events ---------- */
function schedule(rebuild){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{PTS=null;if(rebuild&&st&&mode!=='2d')build3d();draw2d();if(st)try{analyze()}catch(e){}})}
function allowed(){if(!st)return['2d'];return{f2:['2d','3d','field'],f1:['2d','3d'],norm:['2d'],mat:st.n===2?['2d']:['3d'],imp2:['2d','3d'],imp3:['2d','3d','field'],pol:['2d','3d'],cur2:['2d','3d'],cur3:['2d','3d'],surf:['3d','field'],pts:['2d','3d','field'],vf:['2d','3d','field'],ode:['2d','3d','field'],fractal:['2d','3d'],sys3:['2d','3d']}[st.kind]}
function setMode(m){const a=allowed();mode=a.includes(m)?m:a[0];
  document.querySelectorAll('#modes button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.m===mode);b.disabled=!a.includes(b.dataset.m)});
  $('#c2').style.visibility=mode==='2d'?'visible':'hidden';$('#c3').style.visibility=mode==='2d'?'visible':'hidden';G.visible=mode!=='2d';if(mode!=='2d')build3d();else clearG();draw2d()}
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
const DEMOS=window.__DEMOS||[
  {t:'Mandelbrot set',eq:'mandelbrot',mode:'2d',view:{R:1.5,cx:-.6,cy:0}},
  {t:'Lorenz attractor',eq:"x'=10(y-x), y'=x(r-z)-y, z'=xy-8z/3",show:'Lorenz system',mode:'3d',p:{r:28},rad:105},
  {t:'Vector field flow',eq:'<y,-sin(x)-0.3y>',show:'<y, -sin x - 0.3y>',mode:'2d',view:{R:6,cx:0,cy:0}},
  {t:'Gaussian surface',eq:'z=3exp(-(x^2+y^2)/6)',mode:'3d'},
  {t:'Möbius strip',eq:'((2+(v/pi-1)cos(u/2))cos(u),(2+(v/pi-1)cos(u/2))sin(u),(v/pi-1)sin(u/2))',show:'parametric surface',mode:'3d',rad:13},
  {t:'Wave interference',eq:'z=(sin(2sqrt((x-2)^2+y^2))+sin(2sqrt((x+2)^2+y^2)))/1.5',show:'two overlapping waves',mode:'3d'},
  {t:'3D saddle surface',eq:'z=(x^2-y^2)/5',mode:'3d'},
  {t:'ODE slope field',eq:'dy/dx=sin(x)-y/2',mode:'2d',view:{R:6,cx:0,cy:0}}];
const vp=$('#vp'),PT=new Map();let drag=null,pinch=0;
const zoomBy=(s,cx,cy)=>{if(mode==='2d'){const r=vp.getBoundingClientRect(),w=r.width,h=r.height,k=Math.min(w,h)/(2*R),ox=w/2+PANX,oy=h/2+PANY,sx=cx==null?w/2:cx-r.left,sy=cy==null?h/2:cy-r.top,mx=(sx-ox)/k,my=(oy-sy)/k;R=Math.max(st&&st.kind==='fractal'?2e-5:.5,Math.min(60,R*s));const k2=Math.min(w,h)/(2*R);PANX=sx-w/2-mx*k2;PANY=sy+my*k2-h/2;draw2d()}else{rad=Math.max(1.2,Math.min(150,rad*s));const E=extFor(rad);if(E!==EXT){EXT=E;clearTimeout(zt);zt=setTimeout(()=>build3d(),120)}}};
vp.addEventListener('pointerdown',e=>{SNAP=false;PT.set(e.pointerId,[e.clientX,e.clientY]);vp.setPointerCapture(e.pointerId);if(PT.size===2){const[a,b]=[...PT.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}drag=PT.size===1?[e.clientX,e.clientY]:null;vp.style.cursor='grabbing'});
const endp=e=>{PT.delete(e.pointerId);drag=PT.size===1?[...PT.values()][0].slice():null;pinch=0;if(!PT.size)vp.style.cursor='grab'};
vp.addEventListener('pointerup',endp);vp.addEventListener('pointercancel',endp);
vp.addEventListener('pointermove',e=>{lamp.position.set((e.clientX/innerWidth-.5)*20,10,(e.clientY/innerHeight-.5)*20);if(!PT.has(e.pointerId))return;PT.set(e.pointerId,[e.clientX,e.clientY]);
  if(PT.size===2){const[a,b]=[...PT.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&d)zoomBy(pinch/d,(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d;return}
  if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
  if(mode==='2d'){PANX+=dx;PANY+=dy;draw2d()}else{th-=dx*.008;ph=Math.max(.1,Math.min(3.04,ph-dy*.008))}});
vp.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(e.deltaY*.001),e.clientX,e.clientY)},{passive:false});
vp.addEventListener('dblclick',()=>{PANX=PANY=0;R=8;if(mode==='2d')draw2d()});
const redo=()=>{if(st&&mode!=='2d')build3d();draw2d()};

$('#pln').onchange=e=>{PLN=e.target.value;const a={xy:[0,.04],xz:[0,Math.PI/2],yz:[Math.PI/2,Math.PI/2]}[PLN];th=a[0];ph=a[1];SNAP=true;redo()};
$('#pal').onchange=e=>{PAL=e.target.value;redo()};
addEventListener('resize',resize);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
(function loop(){requestAnimationFrame(loop);if(document.hidden)return;if(!still)space.rotation.y+=.0003;if(mode!=='2d'&&!PT.size&&!still&&!SNAP)th+=.0015;setCam();if(FL3&&FLOWON&&!document.hidden&&(!LOW||PT.size||FR))FL3.tick();if(!window.__homeOpen&&(!LOW||PT.size||(FR=!FR)))renderer.render(scene,cam)})();
document.querySelectorAll('[data-i]').forEach(n=>n.textContent=t(n.dataset.i));

/* ---------- panel: expression list, math keyboard, settings ---------- */
const PALETTE=['#5ef2ff','#ff5fa8','#ffd36b','#9b7bff','#6bffb0','#5b8cff'];
const COARSE=matchMedia('(pointer:coarse)').matches;
let ROWS=[],ACTIVE=0,NEXT=1,AIN=null,DEG=false,SYSKB=false,EXTRA=[],prevKind=null,prevId=0,AUTO3D=false,rt=0,KBPAGE='num';
const okName=n=>!PV.includes(n)&&n!=='r'&&n!=='e'&&n!=='i'&&typeof math[n]==='undefined';
const DEF_RE=/^\s*([a-zA-Z]\w*)\s*\(\s*([a-z](?:\s*,\s*[a-z])?)\s*\)\s*=\s*(.+)$/;
const PARAM_RE=/^\s*([a-zA-Z]\w*)\s*=\s*(-?\d*\.?\d+(?:e[+-]?\d+)?)\s*$/i;
const mkRow=(text='')=>{const id=NEXT++;return{id,text,color:PALETTE[(id-1)%PALETTE.length],vis:true,spec:null,res:'',bad:false,def:null,param:null}};
const rowInput=id=>document.querySelector(`#list .row[data-id="${id}"] input`);
const queue=()=>{clearTimeout(rt);rt=setTimeout(recompute,70)};

function evalNum(t){const node=mp(norm(t)),sc={...P};
  if(DEG){const D=Math.PI/180;Object.assign(sc,{sin:x=>Math.sin(x*D),cos:x=>Math.cos(x*D),tan:x=>Math.tan(x*D),asin:x=>Math.asin(x)/D,acos:x=>Math.acos(x)/D,atan:x=>Math.atan(x)/D})}
  const v=node.evaluate(sc);if(v===undefined||typeof v==='function')throw Error('x');return math.format(v,{precision:12})}

function recompute(){
  UF={};
  ROWS.forEach(r=>{r.def=null;r.param=null;const t=r.text.trim(),m=t.match(DEF_RE);
    if(m&&okName(m[1])){try{UF[m[1]]={vars:m[2].split(',').map(s=>s.trim()),node:mp(norm(m[3]))};r.def=m[1]}catch(e){}}
    else{const q=t.match(PARAM_RE);if(q&&okName(q[1])){r.param=q[1];P[q[1]]=+q[2]}}});
  ROWS.forEach(r=>{r.spec=null;r.res='';r.bad=false;const t=r.text.trim();if(!t||r.param)return;
    try{if(r.def){const u=UF[r.def],body=t.replace(/^[^=]*=\s*/,'');r.spec=u.vars.length===2?parse('z='+body):u.vars[0]==='x'?parse('y='+body):null;if(!r.spec)throw Error('x')}
      else if(graphable(t)||/^\s*(mandelbrot|julia\s*\(|normal\s*\(|\[\[)/i.test(t))r.spec=parse(t);
      else r.res=evalNum(t)}catch(e){r.bad=true}});
  const vis=ROWS.filter(r=>r.spec&&r.vis),act=vis.find(r=>r.id===ACTIVE),prime=act||vis[vis.length-1]||null;
  st=prime?prime.spec:null;ACC=prime?prime.color:'#5ef2ff';
  EXTRA=st?vis.filter(r=>r!==prime&&['f1','imp2','pol','cur2','pts'].includes(r.spec.kind)).map(r=>({spec:r.spec,color:r.color})):[];
  paintRows();buildSliders();analyze();
  if(st){if(prime.last==='f1'&&st.kind==='f2'&&mode==='2d'){mode='3d';AUTO3D=true}else if(AUTO3D&&prime.last==='f2'&&st.kind==='f1'&&mode==='3d'){mode='2d';AUTO3D=false}
    if(mode==='2d'&&(['imp3','surf','cur3'].includes(st.kind)||(st.dim===3&&['pts','vf'].includes(st.kind))))mode='3d';
    prevKind=st.kind;prevId=prime.id}else{prevKind=null;prevId=0}
  ROWS.forEach(r=>{r.last=r.spec?r.spec.kind:null});PTS=null;setMode(mode)}
const update=recompute;

function paintRows(){ROWS.forEach(r=>{const el=document.querySelector(`#list .row[data-id="${r.id}"]`);if(!el)return;el.classList.toggle('bad',r.bad);el.classList.toggle('off',!r.vis);el.querySelector('.res').textContent=r.res?'= '+r.res:''})}
function analyze(){PTS=null;$('#rcout').innerHTML='';$('#rc').hidden=!(st&&(st.kind==='f1'||st.kind==='f2'))}
function buildSliders(){const box=$('#sl');box.textContent='';const names=new Set();ROWS.forEach(r=>{if(r.spec)(r.spec.syms||[]).forEach(s=>names.add(s))});
  names.forEach(s=>{if(P[s]===undefined)return;const M=Math.max(5,Math.ceil(Math.abs(P[s])*2)),d=document.createElement('div');d.className='sl';
    d.innerHTML=`<i>${s}</i><input type="range" min="${-M}" max="${M}" step="${Math.abs(P[s])>20?1:.1}" value="${P[s]}" aria-label="${s}"><output>${P[s]}</output>`;
    d.querySelector('input').oninput=e=>{P[s]=+e.target.value;d.querySelector('output').textContent=P[s];const pr=ROWS.find(r=>r.param===s);if(pr){pr.text=s+'='+P[s];const i=rowInput(pr.id);if(i)i.value=pr.text}schedule(true)};box.append(d)})}

function rowEl(r,i){const el=document.createElement('div');el.className='row'+(r.id===ACTIVE?' active':'');el.dataset.id=r.id;el.setAttribute('role','listitem');el.style.setProperty('--c',r.color);
  el.innerHTML='<span class="num"></span><button type="button" class="dot" aria-label="Show or hide this expression"></button><div class="ex"><input class="in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="res" aria-live="polite"></div></div><button type="button" class="del" aria-label="Delete this expression"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  const inp=el.querySelector('input');inp.value=r.text;inp.setAttribute('aria-label','Expression '+(i+1));if(COARSE&&!SYSKB)inp.setAttribute('inputmode','none');
  inp.addEventListener('input',()=>{r.text=inp.value;queue()});
  inp.addEventListener('focus',()=>{AIN=inp;setActive(r.id);if(COARSE&&!SYSKB)showKb(true)});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();enter(r)}else if(e.key==='Backspace'&&!inp.value&&ROWS.length>1){e.preventDefault();delRow(r)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){const n=ROWS[ROWS.indexOf(r)+(e.key==='ArrowDown'?1:-1)];if(n){e.preventDefault();focusRow(n)}}});
  el.querySelector('.dot').onclick=()=>{r.vis=!r.vis;queue()};el.querySelector('.del').onclick=()=>delRow(r);return el}
function renumber(){document.querySelectorAll('#list .row').forEach((el,i)=>el.querySelector('.num').textContent=i+1)}
function renderList(){const L=$('#list');L.textContent='';ROWS.forEach((r,i)=>L.append(rowEl(r,i)));renumber()}
function focusRow(r){const i=rowInput(r.id);if(i)i.focus()}
function addRow(text='',focus=true){const r=mkRow(text);ROWS.push(r);$('#list').append(rowEl(r,ROWS.length-1));renumber();if(focus)focusRow(r);queue();return r}
function delRow(r){const i=ROWS.indexOf(r);ROWS.splice(i,1);if(!ROWS.length)ROWS.push(mkRow());renderList();const n=ROWS[Math.max(0,i-1)];ACTIVE=n.id;if(!COARSE)focusRow(n);queue()}
function enter(r){const i=ROWS.indexOf(r);if(i<ROWS.length-1)focusRow(ROWS[i+1]);else if(r.text.trim())addRow();else{if(AIN)AIN.blur();showKb(false)}}
function setActive(id){ACTIVE=id;document.querySelectorAll('#list .row').forEach(e=>e.classList.toggle('active',+e.dataset.id===id));queue()}
function showKb(v){$('#kb').hidden=!v;$('#panel').dataset.kb=v?'1':'0';$('#kbToggle').setAttribute('aria-pressed',v)}

const ICON={DEL:'<svg viewBox="0 0 24 24"><path d="M9 6h11v12H9l-6-6z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>',LEFT:'<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg>',RIGHT:'<svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg>',ENTER:'<svg viewBox="0 0 24 24"><path d="M19 5v7H6"/><path d="M10 8l-4 4 4 4"/></svg>'};
const KEYS={
  num:[['x','y','z','7','8','9','÷','DEL'],['x²','xʸ','√','4','5','6','×','LEFT'],['(',')',',','1','2','3','−','RIGHT'],['π','θ','=','0','.','e','+','ENTER']],
  fn:[['sin','cos','tan','asin','acos','atan',"′",'DEL'],['sinh','cosh','tanh','ln','log','eˣ','|a|','LEFT'],['floor','ceil','round','mod','sign','cbrt','n!','RIGHT'],['(',')',',','x','y','π','θ','ENTER']],
  abc:[['a','b','c','d','e','f','g','DEL'],['h','i','j','k','l','m','n','LEFT'],['o','p','q','r','s','t','u','RIGHT'],['v','w','<','>','|',"'",'=','ENTER']]};
const FNK=new Set(['sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','ln','log','floor','ceil','round','sign','cbrt']);
const INS={'x²':'^2','xʸ':'^','√':'sqrt(','|a|':'abs(','eˣ':'e^(','n!':'!','mod':' mod ',"′":"'"};
function typeIn(s){const el=AIN;if(!el)return;const a=el.selectionStart??el.value.length,b=el.selectionEnd??a;el.setRangeText(s,a,b,'end');el.focus({preventScroll:true});el.dispatchEvent(new Event('input'))}
function kbPress(k){const el=AIN;
  if(k==='DEL'){if(!el)return;const a=el.selectionStart,b=el.selectionEnd;if(a!==b)el.setRangeText('',a,b,'end');else if(a>0)el.setRangeText('',a-1,a,'end');el.dispatchEvent(new Event('input'));return}
  if(k==='LEFT'||k==='RIGHT'){if(!el)return;const p=Math.max(0,Math.min(el.value.length,el.selectionStart+(k==='LEFT'?-1:1)));el.setSelectionRange(p,p);return}
  if(k==='ENTER'){const r=ROWS.find(x=>x.id===ACTIVE);if(r)enter(r);return}
  typeIn(INS[k]??(FNK.has(k)?k+'(':k))}
function renderKeys(){const g=$('#kgrid');g.textContent='';g.dataset.page=KBPAGE;
  KEYS[KBPAGE].flat().forEach(k=>{const b=document.createElement('button');b.type='button';b.dataset.k=k;b.className='k'+(/^\d$|^\.$/.test(k)?' n':'')+(ICON[k]?' a':'');
    if(ICON[k]){b.innerHTML=ICON[k];b.setAttribute('aria-label',{DEL:'Backspace',LEFT:'Move left',RIGHT:'Move right',ENTER:'Enter'}[k])}else b.textContent=k;g.append(b)});
  document.querySelectorAll('#kbtabs [data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===KBPAGE))}
{const kb=$('#kb');let hold=0,rep=0;
  kb.addEventListener('pointerdown',e=>{e.preventDefault();const b=e.target.closest('.k');if(b&&b.dataset.k==='DEL'){hold=setTimeout(()=>{rep=setInterval(()=>kbPress('DEL'),70)},400)}});
  const stop=()=>{clearTimeout(hold);clearInterval(rep)};kb.addEventListener('pointerup',stop);kb.addEventListener('pointercancel',stop);kb.addEventListener('pointerleave',stop);
  kb.addEventListener('click',e=>{const t=e.target.closest('#kbtabs [data-p]');if(t){KBPAGE=t.dataset.p;renderKeys();return}const b=e.target.closest('.k');if(b)kbPress(b.dataset.k)})}

function applyDemo(d){clearTimeout(rt);P=d.p?{...d.p}:{};prevKind=null;prevId=0;AUTO3D=false;ROWS=(d.rows||[d.eq]).map(t=>mkRow(t));ACTIVE=ROWS[0].id;renderList();
  mode=d.mode;PANX=PANY=0;R=8;rad=d.rad||21;th=.8;ph=1.05;EXT=extFor(rad);PLN='xy';$('#pln').value='xy';
  if(d.view){R=d.view.R;const k=Math.min(c2.clientWidth||600,c2.clientHeight||600)/(2*R);PANX=-d.view.cx*k;PANY=d.view.cy*k}
  recompute()}
function drawExtras(X,Y,k,ox,oy,dpr,W,Hh){if(!EXTRA.length||PLN!=='xy')return;const c=mkc(X,Y,k,dpr,W,Hh),keepS=st,keepC=ACC;
  for(const e of EXTRA){const s=e.spec;g2.strokeStyle=e.color;g2.fillStyle=e.color;g2.shadowColor=e.color;g2.shadowBlur=10*dpr;g2.lineWidth=2.5*dpr;
    if(s.kind==='f1'){g2.beginPath();let pen=false,py0=0;for(let px=0;px<=W;px++){const x=(px-ox)/k,y=s.f(x),py=Y(y);if(!isFinite(y)||Math.abs(py-py0)>Hh*1.5&&pen){pen=false;continue}if(!pen){g2.moveTo(px,py);pen=true}else g2.lineTo(px,py);py0=py}g2.stroke()}
    else if(D2[s.kind]){st=s;ACC=e.color;D2[s.kind](c);st=keepS;ACC=keepC}}
  g2.shadowBlur=0}

/* settings, zoom buttons, panel resize, examples */
{const pop=$('#settings'),btn=$('#setBtn'),close=()=>{pop.hidden=true;btn.setAttribute('aria-expanded','false')};
  btn.onclick=()=>{const o=pop.hidden;pop.hidden=!o;btn.setAttribute('aria-expanded',o)};
  document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!e.target.closest('#settings,#setBtn'))close()});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){close();btn.focus()}})}
$('#flowSw').onchange=e=>{FLOWON=e.target.checked;if(!FLOWON){FL3=null;g3.clearRect(0,0,c3.width,c3.height)}redo()};
$('#angle').onchange=e=>{DEG=e.target.value==='deg';queue()};
$('#sysKb').onchange=e=>{SYSKB=e.target.checked;document.querySelectorAll('#list input').forEach(i=>{if(COARSE&&!SYSKB)i.setAttribute('inputmode','none');else i.removeAttribute('inputmode')});if(SYSKB)showKb(false)};
$('#kbToggle').onclick=()=>{const open=$('#kb').hidden;showKb(open);if(open){const i=rowInput(ACTIVE);if(i)i.focus({preventScroll:true})}};
$('#kbHide').onclick=()=>{showKb(false);if(AIN)AIN.blur()};
$('#addExpr').onclick=()=>addRow();
const resetView=()=>{PANX=PANY=0;R=8;rad=21;th=.8;ph=1.05;EXT=extFor(rad);SNAP=false;if(st&&st.kind==='fractal'){R=1.5;PANX=.6*Math.min(c2.clientWidth,c2.clientHeight)/(2*R)}redo()};
$('#zin').onclick=()=>zoomBy(.8);$('#zout').onclick=()=>zoomBy(1.25);$('#zhome').onclick=resetView;
$('#examples').innerHTML='<option value="">Examples</option>'+DEMOS.map((d,i)=>`<option value="${i}">${d.t}</option>`).join('');
$('#examples').onchange=e=>{if(e.target.value!=='')applyDemo(DEMOS[+e.target.value]);e.target.value=''};
$('#vp').addEventListener('pointerdown',()=>{if(COARSE&&!$('#kb').hidden){showKb(false);if(AIN)AIN.blur()}},true);
{const g=$('#grab'),a=$('#panel');let y0=0,h0=0,on=false;const setH=h=>a.style.setProperty('--sh',Math.max(88,Math.min(innerHeight*.8,h))+'px');
  g.addEventListener('pointerdown',e=>{on=true;y0=e.clientY;h0=a.getBoundingClientRect().height;g.setPointerCapture(e.pointerId)});
  g.addEventListener('pointermove',e=>{if(on)setH(h0+(y0-e.clientY))});const end=()=>{on=false};g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);
  g.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();setH(a.getBoundingClientRect().height+(e.key==='ArrowUp'?48:-48))}})}
{let z=0;new ResizeObserver(()=>{clearTimeout(z);z=setTimeout(resize,60)}).observe($('#vp'))}

/* hooks for the React shell */
$('#skip').onclick=e=>{e.preventDefault();if(window.__homeOpen)window.CalcVisual.launch();else $('#vp').focus()};
$('#homeBtn').onclick=()=>window.dispatchEvent(new Event('calcvisual:home'));
window.CalcVisual={DEMOS,applyDemo,resize,launch(d){if(d)applyDemo(d);else{mode='2d';recompute()}}};
ROWS=[mkRow('y=x^2'),mkRow('')];ACTIVE=ROWS[0].id;renderList();renderKeys();resize();recompute();
window.dispatchEvent(new Event('calcvisual:ready'));
