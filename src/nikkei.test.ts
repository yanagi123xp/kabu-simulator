import {describe,it,expect} from 'vitest';
import {estimateEtfs,etfs,type EtfCode} from './nikkei';
import {parseQuote,combineQuotes,symbols,type Quote} from './market';
const base={nikkei:40000,prices:{'1357':1000,'1570':30000,'1571':800,'1366':1200,'1321':400,'1458':20000}};
describe('日経平均からETFの概算',()=>{
 it('日経+1%では1357は-2%、1570は+2%',()=>{const r=estimateEtfs(base,40400);expect(r.prices['1357']).toBeCloseTo(980);expect(r.prices['1570']).toBeCloseTo(30600);});
 it('日経-5%では1357は+10%、1570は-10%',()=>{const r=estimateEtfs(base,38000);expect(r.prices['1357']).toBeCloseTo(1100);expect(r.prices['1570']).toBeCloseTo(27000);});
 it('同水準は基準価格を返す',()=>{expect(estimateEtfs(base,40000)).toEqual({change:0,prices:base.prices});});
 it('0以下となる推定値はモデル対象外',()=>{expect(estimateEtfs(base,60000).prices['1357']).toBeNull();expect(estimateEtfs(base,20000).prices['1570']).toBeNull();});
 it.each([0,-1,NaN,Infinity])('不正な想定価格 %s を拒否',v=>expect(()=>estimateEtfs(base,v)).toThrow());
 it('基準価格0を拒否',()=>expect(()=>estimateEtfs({...base,prices:{...base.prices,'1357':0}},41000)).toThrow());
 it('騰落率のオーバーフローを拒否',()=>expect(()=>estimateEtfs({...base,nikkei:1e-300},1e300)).toThrow());
});
const ts=(day:string)=>Date.parse(day+'T06:00:00Z')/1000;
const bases=[base.nikkei,...etfs.map(e=>base.prices[e.code])];
const quotes:Quote[]=symbols.map((symbol,i)=>({symbol,price:bases[i],time:ts('2026-12-09'),closes:[{date:'2026-12-07',price:bases[i]*0.99},{date:'2026-12-08',price:bases[i]},{date:'2026-12-09',price:bases[i]}]}));
describe('価格取得データの検証と基準日整合',()=>{
 it('日経平均と6銘柄の同じ前営業日の終値を使う',()=>{const s=combineQuotes(quotes);expect(s.baseDate).toBe('2026-12-08');expect(s.base).toEqual(base);});
 it('レスポンス順に依存しない',()=>expect(combineQuotes([...quotes].reverse()).base).toEqual(base));
 it('異なる取引日の最新値を混ぜない',()=>expect(()=>combineQuotes(quotes.map((q,i)=>i===1?{...q,time:ts('2026-12-08')}:q))).toThrow());
 it('前営業日が欠損しても2日以上前を基準にしない',()=>{const q=quotes.map((q,i)=>i===1?{...q,closes:q.closes.filter(c=>c.date!=='2026-12-08')}:q);expect(()=>combineQuotes(q)).toThrow();});
 it('銘柄不足と基準日不足を拒否',()=>{expect(()=>combineQuotes(quotes.slice(1))).toThrow();expect(()=>combineQuotes(quotes.map(q=>({...q,closes:[]})))).toThrow();});
 it('APIレスポンスから有効な終値を取り出す',()=>{const r=parseQuote({chart:{result:[{meta:{symbol:'^N225',currency:'JPY',regularMarketPrice:40400,regularMarketTime:ts('2026-12-09')},timestamp:[ts('2026-12-07'),ts('2026-12-08')],indicators:{quote:[{close:[null,40000]}]}}]}},'^N225');expect(r.closes).toEqual([{date:'2026-12-08',price:40000}]);});
 it('通貨・銘柄・価格の不正を拒否',()=>{expect(()=>parseQuote({},'^N225')).toThrow();expect(()=>parseQuote({chart:{result:[{meta:{symbol:'USD',currency:'USD',regularMarketPrice:1,regularMarketTime:1}}]}},'^N225')).toThrow();});
});

describe('追加4銘柄の倍率と基準価格',()=>{
 it.each([['1571',-1],['1366',-2],['1321',1],['1458',2]] as [EtfCode,number][])('%s は倍率 %s で計算', (code,factor)=>{expect(etfs.find(e=>e.code===code)!.factor).toBe(factor);expect(estimateEtfs(base,40400).prices[code]).toBeCloseTo(base.prices[code]*(1+factor*0.01));expect(estimateEtfs(base,39600).prices[code]).toBeCloseTo(base.prices[code]*(1-factor*0.01));});
 it('同じ倍率でも銘柄ごとの価格で計算',()=>{const p=estimateEtfs(base,40400).prices;expect(p['1366']).toBeCloseTo(1176);expect(p['1458']).toBeCloseTo(20400);});
 it('追加銘柄の価格欠損を拒否',()=>expect(()=>combineQuotes(quotes.filter(q=>q.symbol!=='1458.T'))).toThrow());
 it('追加銘柄の取引日不一致を拒否',()=>expect(()=>combineQuotes(quotes.map(q=>q.symbol==='1321.T'?{...q,time:ts('2026-12-08')}:q))).toThrow());
 it('追加銘柄の基準価格0を拒否',()=>expect(()=>estimateEtfs({...base,prices:{...base.prices,'1571':0}},40400)).toThrow());
});
