const signs = Array.from("♈♉♊♋♌♍♎♏♐♑♒♓");
const around = (n, draw) => Array.from({length:n}, (_, i) =>
  <g key={i} transform={`rotate(${360*i/n})`}>{draw(i)}</g>);

export function SunSeal(){
  return <svg aria-hidden="true" viewBox="-50 -50 100 100" className="vm-seal">
    <circle r="50" fill="#ffda2e"/>
    <g stroke="currentColor" fill="none" strokeWidth="2">
      <circle r="39"/><circle r="32" strokeDasharray="1 4"/>
      {around(16,i=><path d={i%2?"M0 13V21":"M-3 14L0 28L3 14Z"}/>)}
      <circle r="13"/>{around(4,()=> <circle cy="39" r="3" fill="currentColor"/>)}
    </g>
  </svg>
}

function MountainRange({layer}){
  // Deterministic ridges keep the server and client artwork identical.
  const ridge = Array.from({length:481}, (_,i)=>{
    const x=i*4, t=i+layer*137;
    const height = (Math.sin(t*.064)+Math.sin(t*.109)*.46+Math.sin(t*.21)*.28+Math.sin(t*.7)*.1+Math.cos(t*2.5)*.06);
    return [x,Math.round(158+layer*27 - Math.pow(x/1920,3)*95 - Math.pow(1-x/1920,9)*62 + height*(14+26*x/1920))];
  });
  return <g fill={["#ffe693","#ffd367","#f5b538","#dc901e"][layer]}>
    <path d={`M0 260 L${ridge.join(" ")} V260Z`}/>
    <path opacity=".26" fill="#fffae0" d={ridge.map(([x,y],i)=>i%3===0?`M${x} ${y}l-36 44 44 -36Z`:"").join("")}/>
  </g>
}

export default function SolarArt(){
  return <div className="vm-art" aria-hidden="true">
    <svg className="vm-land" viewBox="0 0 1920 260" preserveAspectRatio="none">
      {[0,1,2,3].map(i=><MountainRange layer={i} key={i}/>)}
    </svg>
    <svg className="vm-wheel" viewBox="-320 -320 640 640" fill="none" stroke="currentColor">
      <defs>
        <radialGradient id="solar"><stop stopColor="#fff8b2"/><stop offset="1" stopColor="#ffcb32"/></radialGradient>
        <path id="spark" d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12" fill="currentColor"/>
      </defs>
      <g className="vm-spin">
        {[210,216,266,271,286].map(r=><circle key={r} r={r} opacity=".54"/>)}
        <circle r="278" strokeWidth="6" strokeDasharray="1 6" opacity=".7"/>
        {around(12,i=><>
          <path d="M0 -216V-266" transform="rotate(15)"/>
          <text y="-231" textAnchor="middle" fill="currentColor" stroke="none" fontSize="31" fontFamily="Georgia, serif">{signs[i]}︎</text>
          <circle cy="-286" r="4" fill="currentColor"/>
        </>)}
      </g>
      <g className="vm-rays">
        {around(24,i=><>
          <path d="M-10 -106 Q-15 -123 0 -150 Q10 -170 0 -194 Q22 -165 10 -143 Q0 -121 10 -106Z" fill="url(#solar)"/>
          <path d="M0 -104Q-10 -120 5 -148Q10 -161 6 -176"/>
          <path d="M-6 -105L0 -176L6 -105Z M0 -176V-105" transform="rotate(7.5)" fill="url(#solar)"/>
        </>)}
      </g>
      <circle r="112" fill="url(#solar)" strokeWidth="2"/>
      <circle r="106" strokeDasharray="1 4" strokeWidth="5"/>
      <circle r="100"/>
      <g strokeWidth="2.1" strokeLinecap="round">
        {[1,-1].map(k=><g key={k} transform={`scale(${k} 1)`}>
          <path d="M7 -9 Q34 -43 76 -18 Q49 -31 7 -9" fill="currentColor"/>
          <path d="M15 0 Q35 -13 62 -3 M16 4Q41 19 64 0 Q40 12 16 4" fill="currentColor"/>
          <path d="M24 13Q42 21 56 10 M7 -8 Q0 15 10 27Q12 30 5 30"/>
          <path d="M0 44 Q7 41 24 41 Q12 45 0 46" fill="currentColor"/>
          <path d="M0 -85 Q-1 -62 16 -49Q2 -50 0 -35" strokeWidth="1"/>
        </g>)}
        <path d="M-14 48Q0 56 14 48M-7 65Q0 67 7 65"/>
        <circle cy="-29" r="4" fill="currentColor"/>
      </g>
    </svg>
    {Array.from({length:27},(_,i)=><i key={i} style={{left:(i*37%99)+'%',top:(i*43%96)+'%',width:5+i%5*4,animationDelay:-i*.47+'s'}}/>)}
    <svg className="vm-birds" viewBox="0 0 160 90" fill="#805010">
      {[[12,46,1],[50,28,.74],[97,37,1.3],[78,68,.6],[130,13,.56]].map(([x,y,k])=><path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0 0Q11 -2 17 6Q21 0 34 -4Q21 2 17 10Q10 2 0 0"/>)}
    </svg>
  </div>
}
