
"use client";

import { useState } from "react";
import { X, Save, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";

interface SelfCollection {
    id: number;
    date: string;
    amount: string | number;
}

interface Props {
    item?: SelfCollection;
    onClose: () => void;
    onCreated: () => void | Promise<void>;
}

function toLocalDateTime(value?: string) {
    if (!value) {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        return now.toISOString().slice(0, 16);
    }

    const date = new Date(value);

    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());

    return date.toISOString().slice(0, 16);
}

export default function CreateSelfCollectionModal({
                                                      item,
                                                      onClose,
                                                      onCreated,
                                                  }: Props) {
    const [date, setDate] = useState(toLocalDateTime(item?.date));
    const [amount, setAmount] = useState(
        item ? String(item.amount) : ""
    );

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [errors, setErrors] = useState<Record<string, string[]>>({});

    const isEditing = !!item;

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        setLoading(true);
        setError("");
        setErrors({});

        try {
            const data = {
                date: date.replace("T", " ") + ":00",
                amount: Number(amount),
            };

            if (isEditing) {
                await api.patch(
                    `/self-collections/${item.id}`,
                    data
                );
            } else {
                await api.post("/self-collections", data);
            }

            await onCreated();
            onClose();
        } catch (err: any) {
            console.error(err);

            if (err.response?.status === 422) {
                setErrors(err.response.data.errors ?? {});
                setError(
                    err.response.data.message ??
                    "Проверьте правильность заполнения полей"
                );
            } else {
                setError(
                    err.response?.data?.message ??
                    "Не удалось сохранить самоинкассацию"
                );
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl">

                {/* Заголовок */}
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-800">
                        {isEditing
                            ? "Редактировать самоинкассацию"
                            : "Добавить самоинкассацию"}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X size={19} />
                    </button>
                </div>

                {/* Форма */}
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4 p-5">

                        {error && (
                            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {error}
                            </div>
                        )}

                        {/* Дата */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                Дата и время
                            </label>

                            <input
                                type="datetime-local"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                            />

                            {errors.date && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.date[0]}
                                </p>
                            )}
                        </div>

                        {/* Сумма */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                Сумма, ₽
                            </label>

                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                min="0.01"
                                step="0.01"
                                required
                                placeholder="Например, 15000.00"
                                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                            />

                            {errors.amount && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.amount[0]}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Кнопки */}
                    <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Отмена
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading ? (
                                <RefreshCw size={15} className="animate-spin" />
                            ) : (
                                <Save size={15} />
                            )}

                            {isEditing ? "Сохранить" : "Добавить"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
