export type PaymentType = "cash" | "cashless";

export function formatPaymentType(value: PaymentType)
{
    if(value == "cash") return "Наличные";
    return "Безнал"
}