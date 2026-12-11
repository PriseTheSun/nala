import { describe, expect, it } from 'vitest';
import { combineReports, mergeMovements, sharingModulesSchema, sharedReportCsv } from './sharing';
import { transactionsCsv, monthSummary, categoryTotals, movementProjection } from './finance';
import type { State, Transaction } from './model';
const alice = { id: 'alice', name: 'Alice', avatar: 'female-01' };
const bob = { id: 'bob', name: 'Bob', avatar: 'male-01' };
const expense: Transaction = { id: 'same-id', kind: 'expense', description: 'Compra', amount: 10000, category: 'Casa', date: '2026-12-11', status: 'planned' };
const report = (transactions: Transaction[]) => { const state = { transactions } as State; return { summary: monthSummary(state,'2026-12'), categories: categoryTotals(state,'2026-12'), projection: movementProjection(state,'2026-12',6) }; };
describe('Lista unificada e consentimento de módulos', () => {
  it('exige um módulo conhecido, não vazio e sem repetições', () => {
    for (const value of [[], ['credentials'], ['transactions','transactions']]) expect(sharingModulesSchema.safeParse(value).success).toBe(false);
    expect(sharingModulesSchema.parse(['transactions','goals','reports'])).toHaveLength(3);
  });
  it('identifica autores sem colidir IDs e só permite alterar registros próprios', () => {
    const merged = mergeMovements([expense], alice, [{ data: expense, author: bob, editable: false }]);
    expect(merged).toHaveLength(2);expect(new Set(merged.map(row=>row.id)).size).toBe(2);
    expect(merged[0]).toMatchObject({sourceId:'same-id',author:alice,editable:true});expect(merged[1]).toMatchObject({author:bob,editable:false});
    expect(transactionsCsv(merged,row=>row.author.name)).toContain('"Autor"');expect(transactionsCsv(merged,row=>row.author.name)).toContain('"Bob"');
  });
  it('evita contar cópias antigas idênticas e preserva alterações independentes', () => {
    const identical={data:{...expense,id:'old-copy'},author:alice,ledgerId:'legacy',revision:0,sourceTransactionId:expense.id,editable:true};
    expect(mergeMovements([expense],alice,[identical])).toHaveLength(1);
    const changed={...identical,data:{...identical.data,amount:12000}};
    expect(mergeMovements([expense],alice,[changed])).toHaveLength(2);
    expect(mergeMovements([],alice,[identical])).toHaveLength(1);
  });
  it('soma os relatórios por mês e categoria sem expor descrições no CSV', () => {
    const own=report([expense]);const peer=report([{...expense,id:'income',description:'Descrição privada',kind:'income',amount:25000,status:'paid'},{...expense,id:'other',amount:5000}]);
    const merged=combineReports(own,peer);
    expect(merged.summary).toMatchObject({income:25000,expense:15000,result:10000,paidIncome:25000});
    expect(merged.categories).toEqual([{name:'Casa',value:15000}]);expect(merged.projection[0]).toMatchObject({transactionCount:3,balance:10000});
    expect(sharedReportCsv(merged)).not.toContain('Descrição privada');expect(sharedReportCsv(merged)).toContain('"Categoria: Casa";"150,00"');
  });
});
