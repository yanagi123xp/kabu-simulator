import {describe,it,expect} from 'vitest';
import {vixDefaults,vixProfit,validateVix} from './vix';
describe('IG VIX USD1 CFD',()=>{
 it('100lotで2ポイント上昇すると200USD・30000円',()=>{const p=vixProfit(vixDefaults);expect(p.grossUsd).toBe(200);expect(p.netJpy).toBe(30000);expect(p.pointValueUsd).toBe(100);});
 it('売りでは指数下落が利益',()=>{expect(vixProfit({...vixDefaults,direction:'sell',exit:18}).netUsd).toBe(200);expect(vixProfit({...vixDefaults,direction:'sell'}).netUsd).toBe(-200);});
 it('0.01lotと小数の指数を計算する',()=>expect(vixProfit({...vixDefaults,lots:0.01,exit:20.1}).grossUsd).toBeCloseTo(0.001));
 it('経費と正負の受払調整額を反映',()=>{expect(vixProfit({...vixDefaults,costUsd:10,adjustmentUsd:-5}).netUsd).toBe(185);expect(vixProfit({...vixDefaults,adjustmentUsd:5}).netUsd).toBe(205);});
 it.each(['buy','sell'] as const)('損益分岐指数で損益0になる %s',direction=>{const t={...vixDefaults,direction,costUsd:10,adjustmentUsd:-5};expect(vixProfit({...t,exit:vixProfit(t).breakEven}).netUsd).toBeCloseTo(0);});
 it('同値決済では経費・調整だけの損益',()=>expect(vixProfit({...vixDefaults,exit:20,costUsd:2,adjustmentUsd:-3}).netUsd).toBe(-5));
 it.each([{lots:0},{lots:-1},{lots:0.001},{lots:1.001},{entry:0},{exit:-1},{usdJpy:0},{usdJpy:NaN},{costUsd:-1},{adjustmentUsd:Infinity}])('無効入力を拒否 %o',value=>expect(validateVix({...vixDefaults,...value})).not.toBe(''));
 it('計算オーバーフローを拒否',()=>expect(()=>vixProfit({...vixDefaults,lots:1e308,exit:100})).toThrow());
});
