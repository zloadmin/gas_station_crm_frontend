export interface SelfCollectionFilters {
    date_from: string;
    date_to: string;
    per_page: number | null;
}

export interface SelfCollectionTransaction {
    id: number;
    tid: number;
    price: string;
    remote_created_at: string;
    created_at: string;
    updated_at: string;
}

export interface SelfCollection {
    id: number;
    date: string;
    amount: string;
    created_at: string;
    updated_at: string;
}

export interface CashFlowItem {
    id: number;
    type: "transaction" | "self_collection";
    date: string;
    amount: string;
    tid: number | null;
    balance: string;
}

export interface SelfCollectionResponse {
    transactions: SelfCollectionTransaction[];
    self_collection: SelfCollection[];
    cash_flow: CashFlowItem[];
    last_self_collection: SelfCollection | null;
    total_balance: string;
}