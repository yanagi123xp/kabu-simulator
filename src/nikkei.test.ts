import {describe,it,expect} from 'vitest';
import {estimateEtfs} from './nikkei';
import {parseQuote,combineQuotes,symbols,type Quote} from './market';
const base={nikkei:40000,inverse:1000,leveraged:30000};
describe('日経平均からETFの概算',()=>{
 it('日経+1%では1357は-2%、1570は+2%',()=>{const r=estimateEtfs(base,40400);expect(r.inverse).toBeCloseTo(980);expect(r.leveraged).toBeCloseTo(30600);});
 it('日経-5%では1357は+10%、1570は-10%',()=>{const r=estimateEtfs(base,38000);expect(r.inverse).toBeCloseTo(1100);expect(r.leveraged).toBeCloseTo(27000);});
 it('同水準は基準価格を返す',()=>{expect(estimateEtfs(base,40000)).toEqual({change:0,inverse:1000,leveraged:30000});});
 it('0以下となる推定値はモデル対象外',()=>{expect(estimateEtfs(base,60000).inverse).toBeNull();expect(estimateEtfs(base,20000).leveraged).toBeNull();});
 it.each([0,-1,NaN,Infinity])('不正な想定価格 %s を拒否',v=>expect(()=>estimateEtfs(base,v)).toThrow());
 it('基準価格0を拒否',()=>expect(()=>estimateEtfs({...base,inverse:0},41000)).toThrow());
 it('騰落率のオーバーフローを拒否',()=>expect(()=>estimateEtfs({...base,nikkei:1e-300},1e300)).toThrow());
});
const ts=(day:string)=>Date.parse(day+'T06:00:00Z')/1000;
const quotes:Quote[]=symbols.map((symbol,i)=>({symbol,price:[40400,980,30600][i],time:ts('2026-12-09'),closes:[{date:'2026-12-07',price:[39000,1100,29000][i]},{date:'2026-12-08',price:[40000,1000,30000][i]},{date:'2026-12-09',price:[40400,980,30600][i]}]}));
describe('価格取得データの検証と基準日整合',()=>{
 it('3銘柄の同じ前営業日の終値を使う',()=>{const s=combineQuotes(quotes);expect(s.baseDate).toBe('2026-12-08');expect(s.base).toEqual(base);});
 it('レスポンス順に依存しない',()=>expect(combineQuotes([...quotes].reverse()).base).toEqual(base));
 it('異なる取引日の最新値を混ぜない',()=>expect(()=>combineQuotes(quotes.map((q,i)=>i===1?{...q,time:ts('2026-12-08')}:q))).toThrow());
 it('前営業日が欠損しても2日以上前を基準にしない',()=>{const q=quotes.map((q,i)=>i===1?{...q,closes:q.closes.filter(c=>c.date!=='2026-12-08')}:q);expect(()=>combineQuotes(q)).toThrow();});
 it('銘柄不足と基準日不足を拒否',()=>{expect(()=>combineQuotes(quotes.slice(1))).toThrow();expect(()=>combineQuotes(quotes.map(q=>({...q,closes:[]})))).toThrow();});
 it('APIレスポンスから有効な終値を取り出す',()=>{const r=parseQuote({chart:{result:[{meta:{symbol:'^N225',currency:'JPY',regularMarketPrice:40400,regularMarketTime:ts('2026-12-09')},timestamp:[ts('2026-12-07'),ts('2026-12-08')],indicators:{quote:[{close:[null,40000]}]}}]}},'^N225');expect(r.closes).toEqual([{date:'2026-12-08',price:40000}]);});
 it('通貨・銘柄・価格の不正を拒否',()=>{expect(()=>parseQuote({},'^N225')).toThrow();expect(()=>parseQuote({chart:{result:[{meta:{symbol:'USD',currency:'USD',regularMarketPrice:1,regularMarketTime:1}}]}},'^N225')).toThrow();});
});
