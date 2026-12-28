import KundliMap from './KundliMap';
import { readChart } from '@/lib/consultation-chart.mjs';

export default function ChartMessage({body,preview=false}) {
  const chart=readChart(body);
  if(!chart) return <span style={{whiteSpace:'pre-wrap'}}>{body}</span>;
  return <div style={{whiteSpace:'normal',fontSize:13,lineHeight:1.55}}>
    <strong>{chart.summary}</strong>
    <div style={{marginBottom:8}}>{chart.lunar}</div>
    <KundliMap rows={chart.rows}/>
    <details open={preview} style={{marginTop:8}}>
      <summary style={{cursor:'pointer',fontWeight:600}}>D1 chart · House details</summary>
      {body.split('\n').slice(3).map(line=><div style={{padding:'4px 0',borderBottom:'1px solid #a984392e'}} key={line}>{line}</div>)}
    </details>
  </div>;
}
