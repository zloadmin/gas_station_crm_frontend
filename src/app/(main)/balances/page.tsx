
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
    RefreshCw,
    Search,
    X,
    Wallet,
    Fuel,
    Receipt,
    CalendarDays,
    AlertCircle,
} from "lucide-react";

import { api } from "@/lib/api";

type Period =
    | "all"
    | "today"
    | "yesterday"
    | "last_7"
    | "last_30"
    | "this_week"
    | "last_week"
    | "this_month"
    | "last_month"
    | "custom";

type PaymentType = "cash" | "cashless";

type BalanceFilters = {
    date_from: string;
    date_to: string;
    service_id: string;
    payment_type: string;
};

type FuelBalance = {
    service_id: number;
    service_name: string;
    payment_type: PaymentType;
    opening_balance: number;
    incoming: number;
    sold: number;
    closing_balance: number;
};

type FiscalizationData = {
    payment_type: PaymentType;
    sales: number;
    fiscalizations: number;
    difference: number;
};

type DailyData = {
    date: string;
    cash_sales: number;
    cash_fiscalizations: number;
    cashless_sales: number;
    cashless_fiscalizations: number;
};

type BalancesResponse = {
    data: {
        fuel_balances: FuelBalance[];
        fiscalizations: FiscalizationData[];
        daily: DailyData[];
    };
};

const periods: { value: Period; label: string }[] = [
    { value: "all", label: "За всё время" },
    { value: "today", label: "Сегодня" },
    { value: "yesterday", label: "Вчера" },
    { value: "last_7", label: "Последние 7 дней" },
    { value: "last_30", label: "Последние 30 дней" },
    { value: "this_week", label: "Эта неделя" },
    { value: "last_week", label: "Прошлая неделя" },
    { value: "this_month", label: "Этот месяц" },
    { value: "last_month", label: "Прошлый месяц" },
    { value: "custom", label: "Произвольный период" },
];

const services = [
    { id: 182, name: "АИ-92" },
    { id: 183, name: "АИ-95" },
];

const initialFilters: BalanceFilters = {
    date_from: "",
    date_to: "",
    service_id: "",
    payment_type: "",
};

function formatDateInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
    const [year, month, day] = date.split("-");

    return `${day}.${month}.${year}`;
}

function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);

    return result;
}

function getPeriodDates(period: Period) {
    const today = new Date();

    let from = new Date(today);
    let to = new Date(today);

    const day = today.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;

    switch (period) {
        case "all":
            return {
                date_from: "",
                date_to: "",
            };

        case "today":
            break;

        case "yesterday":
            from = addDays(today, -1);
            to = addDays(today, -1);
            break;

        case "last_7":
            from = addDays(today, -6);
            break;

        case "last_30":
            from = addDays(today, -29);
            break;

        case "this_week":
            from = addDays(today, mondayOffset);
            break;

        case "last_week":
            from = addDays(today, mondayOffset - 7);
            to = addDays(today, mondayOffset - 1);
            break;

        case "this_month":
            from = new Date(today.getFullYear(), today.getMonth(), 1);
            break;

        case "last_month":
            from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            to = new Date(today.getFullYear(), today.getMonth(), 0);
            break;

        case "custom":
            return {
                date_from: "",
                date_to: "",
            };
    }

    return {
        date_from: formatDateInput(from),
        date_to: formatDateInput(to),
    };
}

function formatMoney(value: number): string {
    return `${Number(value || 0).toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })} ₽`;
}

function formatNumber(value: number): string {
    return Number(value || 0).toLocaleString("ru-RU", {
        maximumFractionDigits: 2,
    });
}

function getPaymentLabel(value: PaymentType) {
    return value === "cash" ? "Наличные" : "Безнал";
}

function getPaymentColor(value: PaymentType) {
    return value === "cash"
        ? "bg-emerald-50 text-emerald-700"
        : "bg-blue-50 text-blue-700";
}

function getDifferenceColor(value: number) {
    if (value > 0) return "text-red-600";
    if (value < 0) return "text-orange-600";

    return "text-green-600";
}

function getDifferenceLabel(value: number) {
    if (value > 0) return "Не фискализировано";
    if (value < 0) return "Избыток фискализации";

    return "Расхождений нет";
}

function StatCard({
                      title,
                      value,
                      description,
                      icon,
                      color,
                      valueColor,
                  }: {
    title: string;
    value: string;
    description?: string;
    icon: ReactNode;
    color: string;
    valueColor?: string;
}) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
                <div className={`rounded-xl p-3 ${color}`}>
                    {icon}
                </div>

                <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-500">
                        {title}
                    </div>

                    <div className={`mt-1 text-xl font-bold ${valueColor ?? "text-slate-900"}`}>
                        {value}
                    </div>

                    {description && (
                        <div className="mt-1 text-xs text-slate-400">
                            {description}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function BalancesPage() {
    const [period, setPeriod] = useState<Period>("all");

    const [filters, setFilters] =
        useState<BalanceFilters>(initialFilters);

    const [appliedFilters, setAppliedFilters] =
        useState<BalanceFilters>(initialFilters);

    const [fuelBalances, setFuelBalances] =
        useState<FuelBalance[]>([]);

    const [fiscalizations, setFiscalizations] =
        useState<FiscalizationData[]>([]);

    const [dailyData, setDailyData] =
        useState<DailyData[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Загрузка данных из API
    const refreshData = useCallback(
        async (nextFilters: BalanceFilters) => {
            try {
                setLoading(true);
                setError("");

                const params: Record<string, string> = {};

                if (nextFilters.date_from) {
                    params.date_from = nextFilters.date_from;
                }

                if (nextFilters.date_to) {
                    params.date_to = nextFilters.date_to;
                }

                if (nextFilters.service_id) {
                    params.service_id = nextFilters.service_id;
                }

                if (nextFilters.payment_type) {
                    params.payment_type = nextFilters.payment_type;
                }

                const response = await api.get<BalancesResponse>(
                    "/balances",
                    { params }
                );

                const data = response.data.data;

                setFuelBalances(data.fuel_balances ?? []);
                setFiscalizations(data.fiscalizations ?? []);
                setDailyData(data.daily ?? []);
            } catch (err) {
                console.error("Ошибка загрузки остатков:", err);
                setError("Не удалось загрузить данные");
            } finally {
                setLoading(false);
            }
        },
        []
    );

    // Загрузка при открытии страницы и изменении применённых фильтров
    useEffect(() => {
        refreshData(appliedFilters);
    }, [appliedFilters, refreshData]);

    // Применение периода
    function handlePeriodChange(value: Period) {
        setPeriod(value);
        setError("");

        if (value === "custom") {
            return;
        }

        const dates = getPeriodDates(value);

        const nextFilters = {
            ...filters,
            ...dates,
        };

        setFilters(nextFilters);
        setAppliedFilters(nextFilters);
    }

    // Изменение фильтров
    function handleFilterChange(
        field: keyof BalanceFilters,
        value: string
    ) {
        setFilters((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    // Применение фильтров
    function applyFilters() {
        setError("");

        if (period !== "all") {
            if (!filters.date_from || !filters.date_to) {
                setError("Укажите начало и конец периода");
                return;
            }

            if (filters.date_from > filters.date_to) {
                setError("Дата начала не может быть больше даты окончания");
                return;
            }
        }

        setAppliedFilters({ ...filters });
    }

    // Сброс фильтров
    function resetFilters() {
        setPeriod("all");
        setFilters(initialFilters);
        setAppliedFilters(initialFilters);
        setError("");
    }

    // Общие показатели остатков
    const fuelSummary = useMemo(() => {
        return fuelBalances.reduce(
            (sum, item) => {
                sum.opening += Number(item.opening_balance || 0);
                sum.incoming += Number(item.incoming || 0);
                sum.sold += Number(item.sold || 0);
                sum.balance += Number(item.closing_balance || 0);

                return sum;
            },
            {
                opening: 0,
                incoming: 0,
                sold: 0,
                balance: 0,
            }
        );
    }, [fuelBalances]);

    // Общие показатели фискализации
    const fiscalSummary = useMemo(() => {
        return fiscalizations.reduce(
            (sum, item) => {
                sum.sales += Number(item.sales || 0);
                sum.fiscalizations += Number(item.fiscalizations || 0);
                sum.difference += Number(
                    item.difference ??
                    (item.sales - item.fiscalizations)
                );

                return sum;
            },
            {
                sales: 0,
                fiscalizations: 0,
                difference: 0,
            }
        );
    }, [fiscalizations]);

    // Денежные показатели отдельно по способам оплаты
    const cashFiscalization = fiscalizations.find(
        (item) => item.payment_type === "cash"
    );

    const cashlessFiscalization = fiscalizations.find(
        (item) => item.payment_type === "cashless"
    );

    // Детализация по маркам топлива
    const byServices = useMemo(() => {
        const grouped = new Map<number, {
            service_id: number;
            service_name: string;
            opening: number;
            incoming: number;
            sold: number;
            balance: number;
        }>();

        fuelBalances.forEach((item) => {
            const current = grouped.get(item.service_id) ?? {
                service_id: item.service_id,
                service_name: item.service_name,
                opening: 0,
                incoming: 0,
                sold: 0,
                balance: 0,
            };

            current.opening += Number(item.opening_balance || 0);
            current.incoming += Number(item.incoming || 0);
            current.sold += Number(item.sold || 0);
            current.balance += Number(item.closing_balance || 0);

            grouped.set(item.service_id, current);
        });

        return Array.from(grouped.values());
    }, [fuelBalances]);

    const selectedPeriodLabel =
        periods.find((item) => item.value === period)?.label ??
        "За всё время";

    return (
        <div className="space-y-5">
            {/* Заголовок */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">
                        Остатки и кассовый разрыв
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Контроль движения топлива и нефискализированной выручки
                    </p>
                </div>

                <button
                    onClick={() => refreshData(appliedFilters)}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw
                        size={15}
                        className={loading ? "animate-spin" : ""}
                    />
                    Обновить
                </button>
            </div>

            {/* Фильтры */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Период
                        </label>

                        <select
                            value={period}
                            onChange={(e) =>
                                handlePeriodChange(e.target.value as Period)
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                            {periods.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Дата с
                        </label>

                        <input
                            type="date"
                            value={filters.date_from}
                            disabled={period === "all"}
                            onChange={(e) => {
                                setPeriod("custom");
                                handleFilterChange("date_from", e.target.value);
                            }}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Дата по
                        </label>

                        <input
                            type="date"
                            value={filters.date_to}
                            disabled={period === "all"}
                            onChange={(e) => {
                                setPeriod("custom");
                                handleFilterChange("date_to", e.target.value);
                            }}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Марка топлива
                        </label>

                        <select
                            value={filters.service_id}
                            onChange={(e) =>
                                handleFilterChange("service_id", e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="">Все марки</option>

                            {services.map((service) => (
                                <option key={service.id} value={service.id}>
                                    {service.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Способ оплаты
                        </label>

                        <select
                            value={filters.payment_type}
                            onChange={(e) =>
                                handleFilterChange("payment_type", e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="">Все</option>
                            <option value="cash">Наличные</option>
                            <option value="cashless">Безнал</option>
                        </select>
                    </div>

                    <div className="flex items-end justify-end gap-2 md:col-span-2 xl:col-span-5">
                        <button
                            onClick={applyFilters}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Search size={15} />
                            Применить
                        </button>

                        <button
                            onClick={resetFilters}
                            title="Сбросить фильтры"
                            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                    <CalendarDays size={14} />

                    Выбранный период:{" "}
                    {period === "all"
                        ? "За всё время"
                        : `${filters.date_from || "—"} — ${filters.date_to || "—"}`}
                </div>
            </div>

            {/* Ошибка */}
            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {error}
                </div>
            )}

            {/* Загрузка */}
            {loading && (
                <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
                    <RefreshCw size={16} className="animate-spin" />
                    Загрузка данных...
                </div>
            )}

            {/* Карточки остатков */}
            <div>
                <h2 className="mb-3 font-semibold text-slate-900">
                    Остатки топлива
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {fuelBalances.map((item) => (
                        <StatCard
                            key={`${item.service_id}-${item.payment_type}`}
                            title={`${item.service_name} · ${getPaymentLabel(item.payment_type)}`}
                            value={`${formatNumber(item.closing_balance)} л`}
                            description={`Приход: ${formatNumber(item.incoming)} л · Продано: ${formatNumber(item.sold)} л`}
                            icon={<Fuel size={21} />}
                            color={getPaymentColor(item.payment_type)}
                        />
                    ))}

                    {!loading && fuelBalances.length === 0 && (
                        <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                            Нет данных
                        </div>
                    )}
                </div>
            </div>

            {/* Общий денежный контроль */}
            <div>
                <h2 className="mb-3 font-semibold text-slate-900">
                    Нефискализированные средства
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {cashFiscalization && (
                        <StatCard
                            title="Наличные"
                            value={formatMoney(
                                cashFiscalization.difference ??
                                (cashFiscalization.sales - cashFiscalization.fiscalizations)
                            )}
                            description="Продажи минус фискализации"
                            icon={<Wallet size={21} />}
                            color="bg-emerald-50 text-emerald-600"
                            valueColor="text-red-600"
                        />
                    )}

                    {cashlessFiscalization && (
                        <StatCard
                            title="Безнал"
                            value={formatMoney(
                                cashlessFiscalization.difference ??
                                (cashlessFiscalization.sales - cashlessFiscalization.fiscalizations)
                            )}
                            description="Продажи минус фискализации"
                            icon={<Receipt size={21} />}
                            color="bg-blue-50 text-blue-600"
                            valueColor="text-red-600"
                        />
                    )}

                    <StatCard
                        title="Всего не фискализировано"
                        value={formatMoney(fiscalSummary.difference)}
                        description="Общая разница"
                        icon={<AlertCircle size={21} />}
                        color="bg-red-50 text-red-600"
                        valueColor={
                            fiscalSummary.difference > 0
                                ? "text-red-600"
                                : fiscalSummary.difference < 0
                                    ? "text-orange-600"
                                    : "text-green-600"
                        }
                    />
                </div>
            </div>

            {/* Таблица движения топлива */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Движение топлива
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Остатки рассчитываются отдельно по марке топлива и способу оплаты
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="whitespace-nowrap px-4 py-3">
                                Марка топлива
                            </th>
                            <th className="whitespace-nowrap px-4 py-3">
                                Способ оплаты
                            </th>
                            <th className="whitespace-nowrap px-4 py-3">
                                Начальный остаток, л
                            </th>
                            <th className="whitespace-nowrap px-4 py-3">
                                Приход, л
                            </th>
                            <th className="whitespace-nowrap px-4 py-3">
                                Продано, л
                            </th>
                            <th className="whitespace-nowrap px-4 py-3">
                                Конечный остаток, л
                            </th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {fuelBalances.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-12 text-center text-slate-400">
                                    {loading ? "Загрузка..." : "Нет данных"}
                                </td>
                            </tr>
                        ) : (
                            fuelBalances.map((item) => (
                                <tr
                                    key={`${item.service_id}-${item.payment_type}`}
                                    className="transition-colors hover:bg-slate-50"
                                >
                                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                                        {item.service_name}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                            <span className={`rounded-md px-2 py-1 text-xs font-medium ${getPaymentColor(item.payment_type)}`}>
                                                {getPaymentLabel(item.payment_type)}
                                            </span>
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatNumber(item.opening_balance)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3 text-green-600">
                                        +{formatNumber(item.incoming)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3 text-red-600">
                                        −{formatNumber(item.sold)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                                        {formatNumber(item.closing_balance)}
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>

                        {fuelBalances.length > 0 && (
                            <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
                            <tr>
                                <td colSpan={2} className="px-4 py-3">
                                    Итого
                                </td>

                                <td className="px-4 py-3">
                                    {formatNumber(fuelSummary.opening)}
                                </td>

                                <td className="px-4 py-3 text-green-600">
                                    +{formatNumber(fuelSummary.incoming)}
                                </td>

                                <td className="px-4 py-3 text-red-600">
                                    −{formatNumber(fuelSummary.sold)}
                                </td>

                                <td className="px-4 py-3">
                                    {formatNumber(fuelSummary.balance)}
                                </td>
                            </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>

            {/* Сводка по маркам */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Остатки по маркам топлива
                    </h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="px-4 py-3">Марка топлива</th>
                            <th className="px-4 py-3">Начальный остаток, л</th>
                            <th className="px-4 py-3">Приход, л</th>
                            <th className="px-4 py-3">Продано, л</th>
                            <th className="px-4 py-3">Остаток, л</th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {byServices.map((item) => (
                            <tr key={item.service_id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-semibold">
                                    {item.service_name}
                                </td>

                                <td className="px-4 py-3">
                                    {formatNumber(item.opening)}
                                </td>

                                <td className="px-4 py-3 text-green-600">
                                    +{formatNumber(item.incoming)}
                                </td>

                                <td className="px-4 py-3 text-red-600">
                                    −{formatNumber(item.sold)}
                                </td>

                                <td className="px-4 py-3 font-semibold">
                                    {formatNumber(item.balance)}
                                </td>
                            </tr>
                        ))}

                        {!loading && byServices.length === 0 && (
                            <tr>
                                <td colSpan={5} className="py-10 text-center text-slate-400">
                                    Нет данных
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Сверка продаж и фискализаций */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Сверка продаж и фискализаций
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Денежная сверка по способу оплаты, без распределения по маркам топлива
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="px-4 py-3">Способ оплаты</th>
                            <th className="px-4 py-3">Продажи, ₽</th>
                            <th className="px-4 py-3">Фискализации, ₽</th>
                            <th className="px-4 py-3">Разница, ₽</th>
                            <th className="px-4 py-3">Статус</th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {fiscalizations.map((item) => {
                            const difference = Number(
                                item.difference ??
                                (item.sales - item.fiscalizations)
                            );

                            return (
                                <tr
                                    key={item.payment_type}
                                    className="hover:bg-slate-50"
                                >
                                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                                        {getPaymentLabel(item.payment_type)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.sales)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.fiscalizations)}
                                    </td>

                                    <td className={`whitespace-nowrap px-4 py-3 font-semibold ${getDifferenceColor(difference)}`}>
                                        {difference > 0 ? "+" : ""}
                                        {formatMoney(difference)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                            <span className={`rounded-md px-2 py-1 text-xs font-medium ${
                                                difference > 0
                                                    ? "bg-red-50 text-red-700"
                                                    : difference < 0
                                                        ? "bg-orange-50 text-orange-700"
                                                        : "bg-green-50 text-green-700"
                                            }`}>
                                                {getDifferenceLabel(difference)}
                                            </span>
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && fiscalizations.length === 0 && (
                            <tr>
                                <td colSpan={5} className="py-10 text-center text-slate-400">
                                    Нет данных
                                </td>
                            </tr>
                        )}
                        </tbody>

                        <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
                        <tr>
                            <td className="px-4 py-3">Итого</td>

                            <td className="px-4 py-3">
                                {formatMoney(fiscalSummary.sales)}
                            </td>

                            <td className="px-4 py-3">
                                {formatMoney(fiscalSummary.fiscalizations)}
                            </td>

                            <td className={`px-4 py-3 ${getDifferenceColor(fiscalSummary.difference)}`}>
                                {fiscalSummary.difference > 0 ? "+" : ""}
                                {formatMoney(fiscalSummary.difference)}
                            </td>

                            <td className="px-4 py-3">—</td>
                        </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {/* История по дням */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Динамика нефискализированных средств
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Ежедневная разница между продажами и фискализациями
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="px-4 py-3">Дата</th>
                            <th className="px-4 py-3">Продажи нал, ₽</th>
                            <th className="px-4 py-3">Фиск. нал, ₽</th>
                            <th className="px-4 py-3">Разница, ₽</th>
                            <th className="px-4 py-3">Продажи безнал, ₽</th>
                            <th className="px-4 py-3">Фиск. безнал, ₽</th>
                            <th className="px-4 py-3">Разница, ₽</th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {dailyData.map((item) => {
                            const cashDifference =
                                Number(item.cash_sales || 0) -
                                Number(item.cash_fiscalizations || 0);

                            const cashlessDifference =
                                Number(item.cashless_sales || 0) -
                                Number(item.cashless_fiscalizations || 0);

                            return (
                                <tr key={item.date} className="hover:bg-slate-50">
                                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                                        {formatDate(item.date)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.cash_sales)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.cash_fiscalizations)}
                                    </td>

                                    <td className={`whitespace-nowrap px-4 py-3 font-semibold ${getDifferenceColor(cashDifference)}`}>
                                        {cashDifference > 0 ? "+" : ""}
                                        {formatMoney(cashDifference)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.cashless_sales)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.cashless_fiscalizations)}
                                    </td>

                                    <td className={`whitespace-nowrap px-4 py-3 font-semibold ${getDifferenceColor(cashlessDifference)}`}>
                                        {cashlessDifference > 0 ? "+" : ""}
                                        {formatMoney(cashlessDifference)}
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && dailyData.length === 0 && (
                            <tr>
                                <td colSpan={7} className="py-10 text-center text-slate-400">
                                    Нет данных
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
