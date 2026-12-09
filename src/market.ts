import {etfs,type EtfBaseline,type EtfCode} from './nikkei';
export type Quote={symbol:string;price:number;time:number;closes:{date:string;price:number}[]};
export type MarketSnapshot={base:EtfBaseline;baseDate:string;sessionDate:string;quotes:Quote[];fetchedAt:string};
export const symbols=['^N225',...etfs.map(e=>`${e.code}.T`)];
export const sessionDate=(seconds:number)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(seconds*1000));
const positive=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0;
export function parseQuote(body:unknown,symbol:string):Quote{
 const data=body as {chart?:{result?:{meta?:{symbol?:string;currency?:string;regularMarketPrice?:number;regularMarketTime?:number};timestamp?:number[];indicators?:{quote?:{close?:Array<number|null>}[]}}[]}};
 const r=data?.chart?.result?.[0],m=r?.meta;
 if(!r||!m||m.symbol!==symbol||m.currency!=='JPY'||!positive(m.regularMarketPrice)||!positive(m.regularMarketTime))throw new Error(`${symbol}の価格データが不正です。`);
 const closes=(r.timestamp||[]).flatMap((ts,i)=>positive(ts)&&positive(r.indicators?.quote?.[0]?.close?.[i])?[{date:sessionDate(ts),price:r.indicators!.quote![0].close![i]!}]:[]);
 return {symbol,price:m.regularMarketPrice,time:m.regularMarketTime,closes};
}
export function combineQuotes(quotes:Quote[],fetchedAt=new Date().toISOString()):MarketSnapshot{
 const ordered=symbols.map(s=>quotes.find(q=>q.symbol===s));
 if(ordered.some(q=>!q))throw new Error('日経平均とETF6銘柄の価格がそろっていません。');
 const q=ordered as Quote[];
 if(q.some(v=>!positive(v.price)||!positive(v.time)))throw new Error('価格データが不正です。');
 const day=sessionDate(q[0].time);
 if(q.some(v=>sessionDate(v.time)!==day))throw new Error('日経平均とETFの取引日が一致しません。時間を置いて更新するか、同じ日の終値を手入力してください。');
 const previousDates=q.map(v=>v.closes.filter(c=>c.date<day&&positive(c.price)).map(c=>c.date).sort().at(-1));
 const baseDate=previousDates[0];
 if(!baseDate||previousDates.some(d=>d!==baseDate))throw new Error('日経平均とETFの直近の基準日が一致しません。古い共通日へはさかのぼらず、手入力を利用してください。');
 const prices=q.map(v=>v.closes.find(c=>c.date===baseDate)!.price);
 return {base:{nikkei:prices[0],prices:Object.fromEntries(etfs.map((e,i)=>[e.code,prices[i+1]])) as Record<EtfCode,number>},baseDate,sessionDate:day,quotes:q,fetchedAt};
}
export async function fetchMarket(signal:AbortSignal):Promise<MarketSnapshot>{
 // GitHub Pagesからの参照用。非公式の価格取得部分をUIと計算から分離する。
 const timeout=AbortSignal.timeout(18000);
 const combined=AbortSignal.any([signal,timeout]);
 const results=await Promise.all(symbols.map(async symbol=>{
  const endpoint=`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d`;
  const response=await fetch(`https://proxy.cors.dev/${endpoint}`,{signal:combined,credentials:'omit',cache:'no-store'});
  if(!response.ok)throw new Error(`価格取得に失敗しました（${symbol} / HTTP ${response.status}）。`);
  return parseQuote(await response.json(),symbol);
 }));
 return combineQuotes(results);
}
export function readSnapshot():MarketSnapshot|null{
 try{const data=JSON.parse(localStorage.getItem('kabu-nikkei-market-v2')||'null');if(!data||!Array.isArray(data.quotes)||!Number.isFinite(Date.parse(data.fetchedAt)))return null;return combineQuotes(data.quotes,data.fetchedAt);}catch{return null;}
}
