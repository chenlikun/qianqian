/**
 * 金额与数字格式化工具。货币默认人民币，全站统一口径。
 */

const CNY = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  maximumFractionDigits: 0,
});

const CNY_DECIMAL = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  maximumFractionDigits: 2,
});

/** 整数货币，如 ¥1,000,000 */
export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "¥0";
  return CNY.format(value);
}

/** 带小数货币，用于月均投入等需要精度的场景 */
export function formatCurrencyDecimal(value: number): string {
  if (!Number.isFinite(value)) return "¥0";
  return CNY_DECIMAL.format(value);
}

/** 紧凑货币：1000万、12.5万 等，用于大数字展示 */
export function formatCurrencyCompact(value: number): string {
  if (!Number.isFinite(value)) return "¥0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_0000_0000) return `${sign}${(abs / 1_0000_0000).toFixed(2)}亿`;
  if (abs >= 1_0000) return `${sign}${(abs / 1_0000).toFixed(1)}万`;
  return CNY.format(value);
}

/** 百分比，0.103 → 10.3% */
export function formatPercent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) return "0%";
  return `${(ratio * 100).toFixed(digits)}%`;
}

/** 通用数字千分位 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("zh-CN").format(value);
}

/** 月数转可读时长：13 → 1年1个月，24 → 2年 */
export function formatDuration(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "0个月";
  const years = Math.floor(months / 12);
  const restMonths = Math.round(months % 12);
  const parts: string[] = [];
  if (years > 0) parts.push(`${years}年`);
  if (restMonths > 0) parts.push(`${restMonths}个月`);
  return parts.length > 0 ? parts.join("") : "不足1个月";
}

/** 日期 YYYY-MM-DD → 中文展示 */
export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

/** 当前月份的 YYYY-MM-01 */
export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}
