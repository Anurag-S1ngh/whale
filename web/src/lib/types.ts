export type PolicyKey = "habit" | "plain" | "proof_no_censoring" | "proof" | "proof_replan";

export interface PolicyMetrics {
  baked_units: number;
  sold_units: number;
  waste_units: number;
  waste_kg: number;
  waste_cost_eur: number;
  lost_sales_units: number;
  lost_margin_eur: number;
  stockout_rate: number;
  fill_rate: number;
  profit_eur: number;
}

export interface FrontierPoint {
  knob: number;
  fill_rate: number;
  waste_kg: number;
  stockout_rate: number;
  profit_eur: number;
}

export interface Backtest {
  test_period: [string, string];
  open_days: number;
  weeks: number;
  products: string[];
  assumptions: {
    cost_ratio: number;
    habit_buffer: number;
    waste_penalty_ratio: number;
    co2_kg_per_kg: number;
    checks: number[];
  };
  censoring: { stockout_days_share: number; demand_added_units: number };
  policies: Record<PolicyKey, PolicyMetrics>;
  headline: {
    waste_cut_pct: number;
    waste_kg_per_week: number;
    waste_units_per_week: number;
    co2_kg_per_week: number;
    profit_gain_eur_per_week: number;
    fill_rate_habit: number;
    fill_rate_proof: number;
  };
  calibration: { levels: number[]; corrected: number[]; naive: number[] };
  frontier: Record<"habit" | "proof" | "proof_replan", FrontierPoint[]>;
  sensitivity: {
    cost_ratio: number;
    habit_buffer: number;
    habit_waste_kg: number;
    proof_waste_kg: number;
    habit_fill_rate: number;
    proof_fill_rate: number;
    habit_profit_eur: number;
    proof_profit_eur: number;
  }[];
  weekly_waste_kg: { week: string; habit: number; plain: number; proof: number; proof_replan: number }[];
  per_product: {
    article: string;
    price: number;
    demand: number;
    habit_waste: number;
    proof_waste: number;
    habit_lost: number;
    proof_lost: number;
  }[];
}

export interface DayInfo {
  date: string;
  weekday: string;
  short: boolean;
  demand: number;
}

export interface DayItem {
  article: string;
  price: number;
  cost: number;
  kg_per_unit: number;
  critical_ratio: number;
  forecast: { levels: number[]; values: number[]; low: number; median: number; high: number };
  habit_base: number;
  full_day_bake: number;
  actual_demand: number;
  recorded_sales: number;
  sold_out_in_data: boolean;
  typical_share: number[];
  hourly_demand: number[];
  proof: { bakes: number[]; sold: number[]; stock: number[]; waste: number; lost: number };
  habit: { bake: number; stock: number[]; waste: number; lost: number };
}

export interface DayPlan {
  date: string;
  weekday: string;
  short_day: boolean;
  close_hour: number;
  hours: number[];
  checks: number[];
  params: { cost_ratio: number; waste_penalty: number };
  totals: Record<"proof" | "habit", { waste_kg: number; lost_units: number; waste_units: number; baked: number }>;
  items: DayItem[];
}

export interface UploadPlan {
  date: string;
  days_of_history: number;
  has_time: boolean;
  sold_out_share: number | null;
  items: {
    article: string;
    price: number;
    has_price: boolean;
    low: number;
    median: number;
    high: number;
    critical_ratio: number;
    bake: number;
    kg_per_unit: number;
    last_4_same_weekday: number | null;
  }[];
}
