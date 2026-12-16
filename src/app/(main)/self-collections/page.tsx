
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    RefreshCw,
    Search,
    X,
    Plus,
    Wallet,
    ArrowDownCircle,
    ArrowUpCircle,
    Pencil,
    Trash2,
    CalendarDays,
} from "lucide-react";

import { api } from "@/lib/api";
import { getSelfCollections } from "@/services/self-collection";

import {
    SelfCollectionFilters,
    SelfCollectionResponse,
    SelfCollection,
    SelfCollectionTransaction,
    CashFlowItem,
} from "@/types/self-collection";

import CreateSelfCollectionModal from "@/components/self-collections/CreateSelfCollectionModal";

type Period =
    | "all"
    | "today"
    | "yesterday"
    | "last_7"
    | "last_30"
    | "this_month"
    | "last_month"
    | "custom";

const periods: { value: Period; label: string }[] = [
    { value: "all", label: "За всё время" },
    { value: "today", label: "Сегодня" },
    { value: "yesterday", label: "Вчера" },
    { value: "last_7", label: "Последние 7 дней" },
    { value: "last_30", label: "Последние 30 дней" },
    { value: "this_month", label: "Этот месяц" },
    { value: "last_month", label: "Прошлый месяц" },
    { value: "custom", label: "Произвольный период" },
];

const initialFilters: SelfCollectionFilters = {
    date_from: "",
    date_to: "",
    per_page: 10,
};

function formatDateInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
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

function formatMoney(value: string | number): string {
    return `${Number(value || 0).toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })} ₽`;
}

function formatDateTime(value: string): string {
    return new Date(value).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function getCashFlowLabel(type: CashFlowItem["type"]) {
    return type === "self_collection"
        ? "Самоинкассация"
        : "Транзакция";
}

export default function SelfCollectionsPage() {
    const [period, setPeriod] = useState<Period>("all");

    const [filters, setFilters] =
        useState<SelfCollectionFilters>(initialFilters);

    const [appliedFilters, setAppliedFilters] =
        useState<SelfCollectionFilters>(initialFilters);

    const [transactions, setTransactions] =
        useState<SelfCollectionTransaction[]>([]);

    const [selfCollections, setSelfCollections] =
        useState<SelfCollection[]>([]);

    const [cashFlow, setCashFlow] =
        useState<CashFlowItem[]>([]);

    const [lastSelfCollection, setLastSelfCollection] =
        useState<SelfCollection | null>(null);

    const [totalBalance, setTotalBalance] = useState("0");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] =
        useState<SelfCollection | undefined>(undefined);

    // Загрузка данных
    const refreshData = useCallback(
        async (nextFilters: SelfCollectionFilters) => {
            try {
                setLoading(true);
                setError("");

                const response = await getSelfCollections(nextFilters);

                setTransactions(response.transactions ?? []);
                setSelfCollections(response.self_collection ?? []);
                setCashFlow(response.cash_flow ?? []);
                setLastSelfCollection(
                    response.last_self_collection ?? null
                );
                setTotalBalance(response.total_balance ?? "0");
            } catch (err: any) {
                console.error("Ошибка загрузки самоинкассаций:", err);

                setError(
                    err.response?.data?.message ??
                    "Не удалось загрузить данные"
                );
            } finally {
                setLoading(false);
            }
        },
        []
    );

    useEffect(() => {
        refreshData(appliedFilters);
    }, [appliedFilters, refreshData]);

    // Изменение периода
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
        field: keyof SelfCollectionFilters,
        value: string | number | null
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
                setError(
                    "Дата начала не может быть больше даты окончания"
                );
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

    // Создание самоинкассации
    function openCreateModal() {
        setEditingItem(undefined);
        setModalOpen(true);
    }

    // Редактирование самоинкассации
    function openEditModal(item: SelfCollection) {
        setEditingItem(item);
        setModalOpen(true);
    }

    // Удаление самоинкассации
    async function deleteSelfCollection(item: SelfCollection) {
        const confirmed = window.confirm(
            `Удалить самоинкассацию на сумму ${formatMoney(item.amount)}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setLoading(true);

            await api.delete(`/self-collections/${item.id}`);

            await refreshData(appliedFilters);
        } catch (err: any) {
            console.error("Ошибка удаления самоинкассации:", err);

            setError(
                err.response?.data?.message ??
                "Не удалось удалить самоинкассацию"
            );
        } finally {
            setLoading(false);
        }
    }

    // Сохранение после создания или редактирования
    async function handleModalSaved() {
        await refreshData(appliedFilters);
    }

    return (
        <div className="space-y-5">

            {/* Заголовок */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">
                        Самоинкассации
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Управление самоинкассациями и контроль движения средств
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => refreshData(appliedFilters)}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? "animate-spin" : ""}
                        />
                        Обновить
                    </button>

                    <button
                        onClick={openCreateModal}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Plus size={16} />
                        Добавить
                    </button>
                </div>
            </div>

            {/* Фильтры */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">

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
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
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
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-600">
                            Записей на странице
                        </label>

                        <select
                            value={filters.per_page ?? "all"}
                            onChange={(e) => {
                                const value = e.target.value;

                                handleFilterChange(
                                    "per_page",
                                    value === "all" ? null : Number(value)
                                );
                            }}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="all">Все записи</option>
                            <option value="10">10</option>
                            <option value="15">15</option>
                            <option value="30">30</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
                        </select>
                    </div>

                    <div className="flex items-end justify-end gap-2 md:col-span-2 xl:col-span-4">
                        <button
                            onClick={applyFilters}
                            disabled={loading}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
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

            {/* Сводные показатели */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                            <Wallet size={22} />
                        </div>

                        <div>
                            <div className="text-xs font-medium text-slate-500">
                                Общий баланс
                            </div>

                            <div className="mt-1 text-xl font-bold text-slate-900">
                                {formatMoney(totalBalance)}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <ArrowDownCircle size={22} />
                        </div>

                        <div>
                            <div className="text-xs font-medium text-slate-500">
                                Последняя самоинкассация
                            </div>

                            {lastSelfCollection ? (
                                <>
                                    <div className="mt-1 text-xl font-bold text-slate-900">
                                        {formatMoney(lastSelfCollection.amount)}
                                    </div>

                                    <div className="mt-1 text-xs text-slate-400">
                                        {formatDateTime(lastSelfCollection.date)}
                                    </div>
                                </>
                            ) : (
                                <div className="mt-1 text-sm text-slate-400">
                                    Нет самоинкассаций
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 1. Таблица самоинкассаций */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Самоинкассации
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Создание, редактирование и удаление операций
                        </p>
                    </div>

                    <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {selfCollections.length} записей
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="whitespace-nowrap px-4 py-3">
                                ID
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Дата и время
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Сумма
                            </th>

                            <th className="whitespace-nowrap px-4 py-3 text-right">
                                Действия
                            </th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {selfCollections.map((item) => (
                            <tr
                                key={item.id}
                                className="transition-colors hover:bg-slate-50"
                            >
                                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                                    #{item.id}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3">
                                    {formatDateTime(item.date)}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                                    {formatMoney(item.amount)}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            onClick={() => openEditModal(item)}
                                            title="Редактировать"
                                            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                                        >
                                            <Pencil size={15} />
                                        </button>

                                        <button
                                            onClick={() => deleteSelfCollection(item)}
                                            title="Удалить"
                                            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {!loading && selfCollections.length === 0 && (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="py-10 text-center text-slate-400"
                                >
                                    Нет самоинкассаций
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 2. Таблица транзакций */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Операции
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Список транзакций, участвующих в движении средств
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="whitespace-nowrap px-4 py-3">
                                ID
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                TID
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Дата операции
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Сумма
                            </th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {transactions.map((item) => (
                            <tr
                                key={item.id}
                                className="transition-colors hover:bg-slate-50"
                            >
                                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                                    #{item.id}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3">
                                    {item.tid}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3">
                                    {formatDateTime(item.remote_created_at)}
                                </td>

                                <td className="whitespace-nowrap px-4 py-3 font-medium text-green-600">
                                    +{formatMoney(item.price)}
                                </td>
                            </tr>
                        ))}

                        {!loading && transactions.length === 0 && (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="py-10 text-center text-slate-400"
                                >
                                    Нет операций
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 3. Таблица движения средств */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Движение средств
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Хронология транзакций и самоинкассаций с балансом после каждой операции
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                        <tr>
                            <th className="whitespace-nowrap px-4 py-3">
                                Тип операции
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Дата и время
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                TID
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Сумма
                            </th>

                            <th className="whitespace-nowrap px-4 py-3">
                                Баланс после операции
                            </th>
                        </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                        {cashFlow.map((item, index) => {
                            const isSelfCollection =
                                item.type === "self_collection";

                            const amount = Number(item.amount);

                            return (
                                <tr
                                    key={`${item.type}-${item.id}-${index}`}
                                    className={`transition-colors hover:bg-slate-50 ${
                                        isSelfCollection
                                            ? "bg-amber-50/60 font-bold"
                                            : ""
                                    }`}
                                >
                                    <td className="whitespace-nowrap px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            {isSelfCollection ? (
                                                <ArrowDownCircle
                                                    size={16}
                                                    className="text-orange-600"
                                                />
                                            ) : (
                                                <ArrowUpCircle
                                                    size={16}
                                                    className="text-green-600"
                                                />
                                            )}

                                            <span>
                                                    {getCashFlowLabel(item.type)}
                                                </span>

                                            {isSelfCollection && (
                                                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                                        ИНКАССАЦИЯ
                                                    </span>
                                            )}
                                        </div>
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatDateTime(item.date)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {item.tid ?? "—"}
                                    </td>

                                    <td
                                        className={`whitespace-nowrap px-4 py-3 ${
                                            amount < 0
                                                ? "text-red-600"
                                                : "text-green-600"
                                        }`}
                                    >
                                        {amount > 0 ? "+" : ""}
                                        {formatMoney(amount)}
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-3">
                                        {formatMoney(item.balance)}
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && cashFlow.length === 0 && (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="py-10 text-center text-slate-400"
                                >
                                    Нет движения средств
                                </td>
                            </tr>
                        )}
                        </tbody>

                        {cashFlow.length > 0 && (
                            <tfoot className="border-t border-slate-200 bg-slate-50">
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-4 py-3 font-semibold"
                                >
                                    Итоговый баланс
                                </td>

                                <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                                    {formatMoney(totalBalance)}
                                </td>
                            </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>

            {/* Модалка создания / редактирования */}
            {modalOpen && (
                <CreateSelfCollectionModal
                    item={editingItem}
                    onClose={() => {
                        setModalOpen(false);
                        setEditingItem(undefined);
                    }}
                    onCreated={handleModalSaved}
                />
            )}
        </div>
    );
}
