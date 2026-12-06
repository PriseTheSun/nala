import { describe, expect, it } from "vitest";
import { createSeed } from "../src/lib/seed";
import { parseBackup } from "../src/lib/model";
import { chatFinancialContext, personalInstructions } from "./ai-context";
import { randomAvatar, suggestedAvatarGroup } from "../src/lib/avatars";

describe("Preferências da Nala", () => {
  it("consulta todos os textos atuais sem depender de selecionar um prompt", () => {
    const state = createSeed();
    state.prompts[0].active = false; // Legacy activation is no longer a hidden exclusion.
    const first = personalInstructions(state);
    expect(first.promptLibrary).toHaveLength(state.prompts.length);
    expect(first.guardrails).toHaveLength(state.guardrails.length - 1);
    expect(personalInstructions(state, "monthly-analysis").guardrails).toHaveLength(state.guardrails.length);
    state.prompts[0].versions.push({ version: 2, content: "Responda de forma direta.", createdAt: new Date().toISOString() });
    state.guardrails[0].content = "Não invente números.";
    const current = personalInstructions(state);
    expect(current.promptLibrary[0].text).toBe("Responda de forma direta.");
    expect(current.guardrails[0].text).toBe("Não invente números.");
    state.prompts.splice(0, 1);
    state.guardrails = [];
    expect(personalInstructions(state).promptLibrary).not.toContainEqual(current.promptLibrary[0]);
    expect(personalInstructions(state).guardrails).toEqual([]);
  });
  it("migra backups antigos, preserva exclusões e rejeita modelos arbitrários", () => {
    const old = JSON.parse(JSON.stringify(createSeed()));
    delete old.ai; delete old.guardrails;
    const migrated = parseBackup(old);
    expect(migrated.ai.model).toBe("gpt-4.1-mini");
    expect(migrated.guardrails.length).toBeGreaterThan(0);
    expect(migrated.profile.avatar).toMatch(/^male-/);
    expect(parseBackup({ ...migrated, guardrails: [] }).guardrails).toEqual([]);
    expect(() => parseBackup({ ...migrated, ai: { model: "injected-model" } })).toThrow();
  });
  it("limita o contexto personalizado e impede URLs externas ou SVG no avatar", () => {
    const state = createSeed();
    state.guardrails = Array.from({ length: 5 }, (_, i) => ({ id: `rule-${i}`, name: "Regra", content: "a".repeat(10000) }));
    expect(() => parseBackup(state)).toThrow(/40.000/);
    const clean = createSeed();
    for (const avatar of ["https://tracker.example/avatar", "data:image/svg+xml;base64,PHN2Zz4="])
      expect(() => parseBackup({ ...clean, profile: { ...clean.profile, avatar } })).toThrow();
  });
  it("sugere avatares por nomes reconhecidos sem inventar gênero para nomes ambíguos", () => {
    expect(suggestedAvatarGroup("Érika Araújo")).toBe("female");
    expect(suggestedAvatarGroup("Erik Araújo")).toBe("male");
    expect(suggestedAvatarGroup("Alex")).toBeUndefined();
    expect(randomAvatar("Érika", () => 0)).toBe("female-01");
    expect(randomAvatar("Erik", () => 0.99)).toBe("male-10");
  });
});

it("só inclui os detalhes financeiros permitidos quando selecionados para a mensagem", () => {
  const state = createSeed();
  const sample = state.transactions.find(t => t.status !== "canceled")!;
  const month = sample.date.slice(0, 7);
  const totals = chatFinancialContext(state, month);
  for (const key of ["goals", "categories", "recentTransactions", "recurrences"])
    expect(totals).not.toHaveProperty(key);
  const withDetails = chatFinancialContext(state, month, true);
  expect(withDetails).toHaveProperty("recentTransactions");
  if (!("recentTransactions" in withDetails)) throw new Error("Faltam lançamentos");
  expect(withDetails.recentTransactions.map(t => t.description)).toContain(sample.description);
  expect(Object.keys(withDetails.recentTransactions[0]).sort()).toEqual(["amount","category","date","description","kind","status"]);
  expect(withDetails.goals.every(g => !("contributions" in g) && !("id" in g))).toBe(true);
  expect(chatFinancialContext(state, month)).toEqual(totals);
});
