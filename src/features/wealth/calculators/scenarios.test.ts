import { describe, it, expect } from "vitest";
import { generateScenarioPaths } from "./scenarios";
import { calculateWealth } from "./wealth";
import type { CalculatorInput } from "../schemas/calculator";
import type { RiskLevel } from "@/shared/constants/wealth";

// 文档示例基准：目标1000万 / 15年 / 净资产100万 / 月投2万 / 6%（按当前路径约18年达成，未按期）
const docExample: CalculatorInput = {
  targetAmount: 10_000_000,
  targetYears: 15,
  currentNetWorth: 1_000_000,
  monthlyContribution: 20_000,
  expectedAnnualReturn: 0.06,
  riskLevel: "balanced" as RiskLevel,
};

describe("generateScenarioPaths", () => {
  it("文档示例基准：返回 4 条路径，顺序固定", () => {
    const paths = generateScenarioPaths(docExample);
    expect(paths).toHaveLength(4);
    expect(paths.map((p) => p.kind)).toEqual([
      "contribution_up",
      "extend_years",
      "lower_return",
      "lower_target",
    ]);
  });

  it("每条路径的 adjustedResult 与 adjustedInput 自洽（独立重算相等）", () => {
    const paths = generateScenarioPaths(docExample);
    for (const p of paths) {
      const recomputed = calculateWealth(p.adjustedInput);
      expect(recomputed).toEqual(p.adjustedResult);
    }
  });

  it("contribution_up 增量 = 月缺口的 50%，向上取整到百位", () => {
    const baseline = calculateWealth(docExample);
    const paths = generateScenarioPaths(docExample);
    const up = paths.find((p) => p.kind === "contribution_up")!;
    const step = up.adjustedInput.monthlyContribution - docExample.monthlyContribution;
    const expected = Math.ceil(
      Math.max(baseline.monthlyGap * 0.5, 500) / 100,
    ) * 100;
    expect(step).toBe(expected);
    expect(step % 100).toBe(0); // 百位整数
    expect(step).toBeGreaterThan(0);
  });

  it("extend_years：目标年限 +5，不超 50 上限", () => {
    const paths = generateScenarioPaths(docExample);
    const ext = paths.find((p) => p.kind === "extend_years")!;
    expect(ext.adjustedInput.targetYears).toBe(20); // 15 + 5
    expect(ext.adjustedInput.targetYears).toBeLessThanOrEqual(50);
  });

  it("lower_return：收益率降到 3%，保守口径缺口扩大", () => {
    const baseline = calculateWealth(docExample);
    const paths = generateScenarioPaths(docExample);
    const low = paths.find((p) => p.kind === "lower_return")!;
    expect(low.adjustedInput.expectedAnnualReturn).toBe(0.03);
    expect(low.adjustedResult.targetGapAtTargetDate).toBeGreaterThan(
      baseline.targetGapAtTargetDate,
    );
  });

  it("lower_target：目标 × 0.8 后能按期达成", () => {
    const paths = generateScenarioPaths(docExample);
    const lt = paths.find((p) => p.kind === "lower_target")!;
    expect(lt.adjustedInput.targetAmount).toBe(8_000_000);
    expect(lt.canReachOnTime).toBe(true);
  });

  it("已按期达标用户：只保留 lower_return", () => {
    // 月投 5 万，15年6%，100万净资产 → 远超 1000 万目标
    const reachable: CalculatorInput = {
      ...docExample,
      monthlyContribution: 50_000,
    };
    const baseline = calculateWealth(reachable);
    expect(baseline.canReachAtTargetDate).toBe(true);

    const paths = generateScenarioPaths(reachable);
    expect(paths.map((p) => p.kind)).toEqual(["lower_return"]);
  });

  it("50 年内完全不可达：lower_return 跳过，lower_target 在", () => {
    const unreachable: CalculatorInput = {
      targetAmount: 1_000_000_000, // 10 亿
      targetYears: 15,
      currentNetWorth: 0,
      monthlyContribution: 1,
      expectedAnnualReturn: 0.06,
      riskLevel: "balanced",
    };
    const baseline = calculateWealth(unreachable);
    expect(baseline.projectedMonthsToGoal).toBe(-1);

    const paths = generateScenarioPaths(unreachable);
    const kinds = paths.map((p) => p.kind);
    expect(kinds).not.toContain("lower_return");
    expect(kinds).toContain("lower_target");
    expect(kinds).toContain("contribution_up");
  });

  it("目标年限已是 49：extend_years 整条跳过（49+3>50）", () => {
    const input: CalculatorInput = {
      ...docExample,
      targetYears: 49,
    };
    const paths = generateScenarioPaths(input);
    const kinds = paths.map((p) => p.kind);
    expect(kinds).not.toContain("extend_years");
  });

  it("月投入为 0：不生成 contribution_up", () => {
    const input: CalculatorInput = {
      ...docExample,
      monthlyContribution: 0,
    };
    const paths = generateScenarioPaths(input);
    const kinds = paths.map((p) => p.kind);
    expect(kinds).not.toContain("contribution_up");
  });

  it("纯函数性：相同输入两次调用返回 deep equal", () => {
    const a = generateScenarioPaths(docExample);
    const b = generateScenarioPaths(docExample);
    expect(a).toEqual(b);
  });
});
