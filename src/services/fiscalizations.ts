import { api } from "@/lib/api";
import {
    FiscalizationFilters,
    FiscalizationResponse,
} from "@/types/fiscalization";

export async function getFiscalizations(
    filters: FiscalizationFilters
): Promise<FiscalizationResponse> {
    const { data } = await api.get("/fiscalizations", {
        params: filters,
    });

    return data;
}