export type EtfBaseline={nikkei:number;inverse:number;leveraged:number};
export function estimateEtfs(base:EtfBaseline,target:number){
 if(![base.nikkei,base.inverse,base.leveraged,target].every(n=>Number.isFinite(n)&&n>0))throw new Error('基準価格と想定日経平均は0より大きい数値で入力してください。');
 const change=target/base.nikkei-1;
 if(!Number.isFinite(change))throw new Error('入力値が大きすぎます。計算可能な範囲にしてください。');
 const inverse=base.inverse*(1-2*change),leveraged=base.leveraged*(1+2*change);
 // 0以下となる極端な変動は、この単純モデルでは推定しない。
 return {change,inverse:inverse>0&&Number.isFinite(inverse)?inverse:null,leveraged:leveraged>0&&Number.isFinite(leveraged)?leveraged:null};
}
