import { api } from "@/lib/api";
import {
    SelfCollectionFilters,
    SelfCollectionResponse,
} from "@/types/self-collection";

export async function getSelfCollections(
    filters: SelfCollectionFilters
): Promise<SelfCollectionResponse> {
    const { data } = await api.get<SelfCollectionResponse>(
        "/self-collections/dashboard",
        {
            params: filters,
        }
    );

    return data;
}