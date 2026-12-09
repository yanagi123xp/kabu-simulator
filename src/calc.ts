export const TAX = 0.20315;
export type Trade = { shares:number; entry:number; exit:number; direction:'cash'|'long'|'short'; account:'specific'|'general'|'nisa'; fee:number; interest:number; lending:number; other:number };
export type Lot = {shares:number;price:number};
export function validNumber(n:number){return Number.isFinite(n)&&n>=0;}
export function validate(t:Trade){
 if(!Number.isInteger(t.shares)||t.shares<=0) return '株数は1以上の整数で入力してください。';
 if(![t.entry,t.exit,t.fee,t.interest,t.lending,t.other].every(validNumber)||t.entry<=0) return '価格・経費は有効な非負の数値で入力してください（取得単価は0より大きい値）。';
 if(t.account==='nisa'&&t.direction!=='cash') return '信用取引ではNISAを利用できません。';
 return '';
}
export function profit(t:Trade){
 const error=validate(t); if(error) throw new Error(error);
 const cost=t.fee+t.interest+t.lending+t.other;
 const gross=(t.exit-t.entry)*t.shares*(t.direction==='short'?-1:1)-cost;
 const tax=t.account==='nisa'?0:Math.max(0,gross)*TAX;
 return {gross,tax,net:gross-tax,rate:gross/(t.entry*t.shares)*100,purchase:t.entry*t.shares,sale:t.exit*t.shares,cost};
}
export function average(lots:Lot[]){
 if(!lots.length||lots.some(l=>!validNumber(l.price)||!Number.isInteger(l.shares)||l.shares<0)) throw new Error('購入価格は非負、株数は非負の整数で入力してください。');
 const shares=lots.reduce((s,l)=>s+l.shares,0),total=lots.reduce((s,l)=>s+l.shares*l.price,0);
 if(!shares) throw new Error('合計株数を1以上にしてください。');
 return {shares,total,price:total/shares,additional:lots.slice(1).reduce((s,l)=>s+l.price*l.shares,0)};
}
// 東証の内国普通株式用。ETF・PTSの呼値には使用しない。
const bounds=[1000,3000,5000,10000,30000,50000,100000,300000,500000,1000000,3000000,5000000,10000000,30000000,50000000,Infinity];
const fine=[0.1,0.5,1,1,5,10,10,50,100,100,500,1000,1000,5000,10000,10000];
const normal=[1,1,5,10,10,50,100,100,500,1000,1000,5000,10000,10000,50000,100000];
export function tick(price:number,small:boolean){return (small?fine:normal)[bounds.findIndex(b=>price<=b)];}
export function roundOrder(price:number,small:boolean,up:boolean){
 if(!Number.isFinite(price)||price<=0)return null;
 const size=tick(price,small);const p=Number(((up?Math.ceil(price/size-1e-9):Math.floor(price/size+1e-9))*size).toFixed(4));
 return p>0?p:null;
}
export function targets(t:Trade,gain:number,loss:number,afterTax:boolean,small:boolean){
 const result=profit(t); if(!validNumber(gain)||!validNumber(loss)||!gain||!loss)throw new Error('目標利益・許容損失は0より大きい値にしてください。');
 const grossGain=afterTax&&t.account!=='nisa'?gain/(1-TAX):gain;
 const sign=t.direction==='short'?-1:1;
 const take=t.entry+sign*(grossGain+result.cost)/t.shares;
 const stop=t.entry+sign*(result.cost-loss)/t.shares;
 return {take,stop,takeOrder:roundOrder(take,small,sign===1),stopOrder:roundOrder(stop,small,sign===1),rr:gain/loss,win:loss/(gain+loss)*100};
}
