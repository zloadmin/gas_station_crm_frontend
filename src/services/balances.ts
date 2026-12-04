import { api } from "@/lib/api";

export type PaymentType = "cash" | "cashless";

export interface BalanceFilters {
    date_from?: string;
    date_to?: string;
    service_id?: number;
    payment_type?: PaymentType | "";
}

export interface FuelBalance {
    service_id: number;
    service_name: string;
    payment_type: PaymentType;
    opening_balance: number;
    incoming: number;
    sold: number;
    closing_balance: number;
}

export interface FiscalizationData {
    payment_type: PaymentType;
    sales: number;
    fiscalizations: number;
    difference: number;
}

export interface DailyBalance {
    date: string;
    cash_sales: number;
    cash_fiscalizations: number;
    cashless_sales: number;
    cashless_fiscalizations: number;
}

export interface BalancesResponse {
    data: {
        fuel_balances: FuelBalance[];
        fiscalizations: FiscalizationData[];
        daily: DailyBalance[];
    };
}

export async function getBalances(filters: BalanceFilters = {}) {
    const params = Object.fromEntries(
        Object.entries(filters).filter(
            ([, value]) => value !== undefined && value !== null && value !== ""
        )
    );

    const response = await api.get<BalancesResponse>("/balances", { params });

    return response.data.data;
}
