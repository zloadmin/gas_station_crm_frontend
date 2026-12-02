import {PaymentType} from "@/types/payment_type";


export interface Fiscalization {
    id: number;
    amount: string | number;
    type: PaymentType;
    date: string;
    created_at: string;
}

export interface FiscalizationFilters {
    date_from?: string;
    date_to?: string;
    type?: PaymentType;
    per_page: number;
    page: number;
}

export interface FiscalizationResponse {
    data: Fiscalization[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number | null;
        to: number | null;
    };
}