export const etfs=[
 {code:'1357',name:'NF・日経ダブルインバース',factor:-2,source:'https://nextfunds.jp/lineup/1357/'},
 {code:'1570',name:'NF・日経レバ',factor:2,source:'https://nextfunds.jp/lineup/1570/'},
 {code:'1571',name:'NF・日経インバース',factor:-1,source:'https://nextfunds.jp/lineup/1571/'},
 {code:'1366',name:'iFreeETF・日経ダブルインバース',factor:-2,source:'https://www.daiwa-am.co.jp/etf/funds/3502/'},
 {code:'1321',name:'NF・日経225',factor:1,source:'https://nextfunds.jp/lineup/1321/'},
 {code:'1458',name:'楽天・日経レバ',factor:2,source:'https://www.rakuten-toushin.co.jp/fund/nav/225bull/'}
] as const;
export type EtfCode=typeof etfs[number]['code'];
export type EtfBaseline={nikkei:number;prices:Record<EtfCode,number>};
export const emptyBaseline=():EtfBaseline=>({nikkei:NaN,prices:Object.fromEntries(etfs.map(e=>[e.code,NaN])) as Record<EtfCode,number>});
export const factorLabel=(n:number)=>`${n>0?'＋':'−'}${Math.abs(n)}倍`;
export function estimateEtfs(base:EtfBaseline,target:number){
 if(![base.nikkei,...etfs.map(e=>base.prices[e.code]),target].every(n=>Number.isFinite(n)&&n>0))throw new Error('基準価格と想定日経平均は0より大きい数値で入力してください。');
 const change=target/base.nikkei-1;
 if(!Number.isFinite(change))throw new Error('入力値が大きすぎます。計算可能な範囲にしてください。');
 // 0以下となる極端な変動は、この単純モデルでは推定しない。
 const prices=Object.fromEntries(etfs.map(e=>{const price=base.prices[e.code]*(1+e.factor*change);return [e.code,price>0&&Number.isFinite(price)?price:null];})) as Record<EtfCode,number|null>;
 return {change,prices};
}
