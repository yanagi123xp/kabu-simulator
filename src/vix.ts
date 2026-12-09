export type VixTrade={lots:number;entry:number;exit:number;direction:'buy'|'sell';usdJpy:number;costUsd:number;adjustmentUsd:number};
export const VIX_USD_PER_POINT=1;
export const vixDefaults:VixTrade={lots:100,entry:20,exit:22,direction:'buy',usdJpy:150,costUsd:0,adjustmentUsd:0};
export function validateVix(t:VixTrade){
 if(!Number.isFinite(t.lots)||t.lots<0.01||Math.abs(t.lots*100-Math.round(t.lots*100))>1e-7)return 'ロット数は0.01以上、0.01刻みで入力してください。';
 if(![t.entry,t.exit,t.usdJpy].every(n=>Number.isFinite(n)&&n>0))return '取得指数・決済指数・ドル円は0より大きい数値で入力してください。';
 if(!Number.isFinite(t.costUsd)||t.costUsd<0||!Number.isFinite(t.adjustmentUsd))return '経費は0以上、調整額は有効な数値で入力してください。';
 if(t.direction!=='buy'&&t.direction!=='sell')return '売買方向を選択してください。';
 return '';
}
// IG証券の個人向けVIX CFD（USD1銘柄）の指数差による概算。
export function vixProfit(t:VixTrade){
 const error=validateVix(t);if(error)throw new Error(error);
 const points=(t.exit-t.entry)*(t.direction==='buy'?1:-1);
 const grossUsd=points*t.lots*VIX_USD_PER_POINT;
 const netUsd=grossUsd-t.costUsd+t.adjustmentUsd;
 const result={points,grossUsd,netUsd,netJpy:netUsd*t.usdJpy,pointValueUsd:t.lots*VIX_USD_PER_POINT,breakEven:t.entry+(t.direction==='buy'?1:-1)*(t.costUsd-t.adjustmentUsd)/(t.lots*VIX_USD_PER_POINT)};
 if(!Object.values(result).every(Number.isFinite))throw new Error('入力値が大きすぎます。計算可能な範囲にしてください。');
 return result;
}
