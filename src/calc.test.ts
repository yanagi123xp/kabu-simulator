import {describe,it,expect} from 'vitest';
import {profit,average,targets,tick,roundOrder,validate,type Trade} from './calc';
const t:Trade={shares:100,entry:1000,exit:1100,direction:'cash',account:'specific',fee:100,interest:20,lending:30,other:50};
describe('損益と税額',()=>{
 it('往復経費を控除し課税する',()=>{const p=profit(t);expect(p.gross).toBe(9800);expect(p.tax).toBeCloseTo(1990.87);expect(p.net).toBeCloseTo(7809.13);expect(p.rate).toBeCloseTo(9.8);expect(p.purchase).toBe(100000);expect(p.sale).toBe(110000);});
 it('空売りは値下がりで利益になる',()=>{expect(profit({...t,direction:'short',exit:900}).gross).toBe(9800);expect(profit({...t,direction:'short'}).gross).toBe(-10200);});
 it('損失時の税額は0',()=>{const p=profit({...t,exit:900});expect(p.tax).toBe(0);expect(p.net).toBe(-10200);});
 it('NISAは非課税、信用と組合せ不可',()=>{expect(profit({...t,account:'nisa'}).net).toBe(9800);expect(()=>profit({...t,direction:'long',account:'nisa'})).toThrow();});
 it.each([{shares:0},{shares:-1},{shares:1.5},{entry:0},{exit:-1},{fee:-1},{exit:NaN},{interest:Infinity}])('無効な入力を拒否する %o',v=>expect(validate({...t,...v})).not.toBe(''));
 it('小数の株価を計算する',()=>expect(profit({...t,entry:1000.1,exit:1000.5}).gross).toBeCloseTo(-160));
});
describe('平均取得単価',()=>{
 it('複数の買い増しを加重平均する',()=>{const a=average([{shares:100,price:1000},{shares:200,price:800},{shares:100,price:1200}]);expect(a).toEqual({shares:400,total:380000,price:950,additional:280000});});
 it('保有0から購入できる',()=>expect(average([{shares:0,price:0},{shares:100,price:1200}]).price).toBe(1200));
 it('全株数0や不正値を拒否する',()=>{expect(()=>average([{shares:0,price:1000}])).toThrow();expect(()=>average([{shares:1.1,price:1000}])).toThrow();});
});
describe('目標価格の逆算',()=>{
 it.each(['cash','long','short'] as const)('売買方向 %s で目標を再現する',direction=>{const base={...t,direction};const x=targets(base,5000,2000,false,false);expect(profit({...base,exit:x.take}).gross).toBeCloseTo(5000);expect(profit({...base,exit:x.stop}).gross).toBeCloseTo(-2000);expect(x.rr).toBe(2.5);expect(x.win).toBeCloseTo(28.571428);});
 it.each(['cash','short'] as const)('税引後目標と丸め後の制約を満たす %s',direction=>{const base={...t,direction};const x=targets(base,4321,1234,true,true);expect(profit({...base,exit:x.take}).net).toBeCloseTo(4321);expect(profit({...base,exit:x.takeOrder!}).net).toBeGreaterThanOrEqual(4321-1e-8);expect(profit({...base,exit:x.stopOrder!}).net).toBeGreaterThanOrEqual(-1234-1e-8);});
 it('NISAは税引後指定でも同価格',()=>expect(targets({...t,account:'nisa'},5000,2000,true,false).take).toBe(targets({...t,account:'nisa'},5000,2000,false,false).take));
 it('0以下の価格は注文不可',()=>{expect(targets({...t,direction:'short'},200000,1000,false,false).takeOrder).toBeNull();expect(roundOrder(0,false,true)).toBeNull();});
 it('目標0を拒否する',()=>expect(()=>targets(t,0,10,false,false)).toThrow());
});
describe('東証の呼値',()=>{
 it.each([[1000,0.1,1],[1000.1,0.5,1],[3000,0.5,1],[3000.1,1,5],[5000.1,1,10],[30000.1,10,50],[50000001,10000,100000]])('価格 %s の区分別呼値', (price,small,normal)=>{expect(tick(price,true)).toBe(small);expect(tick(price,false)).toBe(normal);});
 it('価格帯の境界を越えて丸める',()=>{expect(roundOrder(3000.1,false,true)).toBe(3005);expect(roundOrder(3000.1,false,false)).toBe(3000);expect(roundOrder(999.99,true,true)).toBe(1000);});
});
