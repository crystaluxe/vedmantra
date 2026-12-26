import test from "node:test"
import assert from "node:assert/strict"
import {panchang,chart,match,dasha,instant,calculate} from "../src/lib/jyotish.mjs"
const p={date:"2025-01-01",time:"12:00",latitude:28.61,longitude:77.21,offset:5.5}
test("New Delhi sunrise Panchang 1 January 2025",()=>{
 const a=panchang(p)
 assert.deepEqual(a.main.slice(0,5).map(r=>r[1]),["Wednesday","Shukla Dwitiya","Uttara Ashadha","Vyaghata","Balava"])
 assert.equal(a.main[10][1],"12:25 – 13:43")
 assert.equal(a.main[2][2],"Until 23:46")
 assert.equal(a.horas.length,24)
 assert.equal(a.choghadiya.length,16)
 assert.equal(panchang({...p,date:"2025-01-05"}).choghadiya[8][0],"Shubh")
 assert.equal(panchang({...p,date:"2025-01-06"}).choghadiya[8][0],"Char")
 assert.notEqual(a.main[6][1],panchang({...p,latitude:19.08,longitude:72.88}).main[6][1])
})
test("Android Guna vectors and 108 by 108 quarters",()=>{
 assert.equal(match(0,0).total,28)
 assert.equal(match(0,170).rows[3][1],"0 / 4")
 assert.equal(match(0,15).rows[7][1],"8 / 8")
 for(let a=0;a<108;a++)for(let b=0;b<108;b++){
 const m=match((a+.5)*360/108,(b+.5)*360/108)
 assert.ok(m.total>=0&&m.total<=36)
 assert.equal(m.rows.length,8)
 }
})
test("Local time conversion, valid planetary degrees and dasha",()=>{
 assert.throws(()=>instant({...p,date:"2025-02-29"}))
 assert.equal(instant(p).toISOString(),"2025-01-01T06:30:00.000Z")
 const c=chart(p)
 assert.deepEqual(c,chart({...p,time:"06:30",offset:0}))
 for(const x of Object.values(c.planets))assert.ok(x>=0&&x<360)
 assert.equal(dasha(p,c.moon)[0][0],"Sun")
 assert.equal(calculate("Name number",p,"A")[0][1],1)
 assert.equal(calculate("Age",p,"","2026-01-01")[0][1],1)
})
