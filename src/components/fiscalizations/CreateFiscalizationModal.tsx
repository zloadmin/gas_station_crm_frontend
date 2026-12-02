
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { X, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { Fiscalization } from "@/types/fiscalization";

interface Props {
    onClose: () => void;
    onCreated: () => void;
    fiscalization?: Fiscalization;
}

interface FormData {
    date: string;
    amount: string;
    type: "cash" | "cashless";
}

interface FieldProps {
    name: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    errors?: string[];
    type?: string;
    step?: string;
    required?: boolean;
}

function formatDateTime(value?: string | null): string {
    if (!value) {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

        return now.toISOString().slice(0, 16);
    }

    return value.replace(" ", "T").slice(0, 16);
}

function getInitialForm(
    fiscalization?: Fiscalization
): FormData {
    return {
        date: formatDateTime(fiscalization?.date),
        amount: fiscalization
            ? String(fiscalization.amount)
            : "",
        type: fiscalization?.type ?? "cash",
    };
}

function Field({
                   name,
                   label,
                   value,
                   onChange,
                   errors = [],
                   type = "number",
                   step = "any",
                   required = false,
               }: FieldProps) {
    const hasError = errors.length > 0;

    return (
        <div>
            <label
                htmlFor={name}
                className="mb-1.5 block text-sm font-medium text-slate-700"
            >
                {label}
                {required && (
                    <span className="ml-1 text-red-500">*</span>
                )}
            </label>

            <input
                id={name}
                name={name}
                type={type}
                step={
                    type === "date" || type === "datetime-local"
                        ? undefined
                        : step
                }
                min={type === "number" ? "0" : undefined}
                value={value}
                required={required}
                aria-invalid={hasError}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition ${
                    hasError
                        ? "border-red-500 bg-red-50 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                        : "border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                }`}
            />

            {errors.map((message, index) => (
                <p
                    key={index}
                    className="mt-1 text-xs text-red-600"
                >
                    {message}
                </p>
            ))}
        </div>
    );
}

export default function CreateFiscalizationModal({
                                                     onClose,
                                                     onCreated,
                                                     fiscalization,
                                                 }: Props) {
    const isEditing = !!fiscalization;

    const [form, setForm] = useState<FormData>(() =>
        getInitialForm(fiscalization)
    );

    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function updateField(
        field: keyof FormData,
        value: string
    ) {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));

        setErrors((prev) => ({
            ...prev,
            [field]: [],
        }));

        setError("");
    }

    async function handleSubmit(
        e: FormEvent<HTMLFormElement>
    ) {
        e.preventDefault();

        setLoading(true);
        setErrors({});
        setError("");

        const payload = {
            date: form.date.replace("T", " ") + ":00",
            amount: Number(form.amount),
            type: form.type,
        };

        try {
            if (fiscalization) {
                await api.put(
                    `/fiscalizations/${fiscalization.id}`,
                    payload
                );
            } else {
                await api.post("/fiscalizations", payload);
            }

            onCreated();
            onClose();
        } catch (err: any) {
            if (err.response?.status === 422) {
                const validationErrors =
                    err.response.data.errors ?? {};

                setErrors(validationErrors);

                setError(
                    Object.values(validationErrors)
                        .flat()
                        .join(" ") ||
                    err.response.data.message ||
                    "Проверьте правильность заполнения полей"
                );
            } else {
                setError(
                    err.response?.data?.message ??
                    `Не удалось ${
                        isEditing ? "обновить" : "создать"
                    } фискализацию`
                );
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            onMouseDown={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !loading
                ) {
                    onClose();
                }
            }}
        >
            <div className="w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl">

                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                            {isEditing
                                ? "Редактирование фискализации"
                                : "Новая фискализация"}
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            {isEditing
                                ? `Редактирование фискализации №${fiscalization.id}`
                                : "Заполните информацию о фискализации"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">

                        {/* Errors */}
                        {error && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                            >
                                <p className="font-medium">
                                    Не удалось сохранить фискализацию
                                </p>

                                <p className="mt-1">
                                    {error}
                                </p>
                            </div>
                        )}

                        {/* Date */}
                        <Field
                            name="date"
                            label="Дата и время фискализации"
                            type="datetime-local"
                            value={form.date}
                            onChange={(value) =>
                                updateField("date", value)
                            }
                            errors={errors.date}
                            required
                        />

                        {/* Amount */}
                        <Field
                            name="amount"
                            label="Сумма, ₽"
                            value={form.amount}
                            onChange={(value) =>
                                updateField("amount", value)
                            }
                            errors={errors.amount}
                            required
                            step="0.01"
                        />

                        {/* Type */}
                        <div>
                            <label
                                htmlFor="type"
                                className="mb-1.5 block text-sm font-medium text-slate-700"
                            >
                                Тип оплаты
                                <span className="ml-1 text-red-500">*</span>
                            </label>

                            <select
                                id="type"
                                name="type"
                                required
                                value={form.type}
                                aria-invalid={!!errors.type?.length}
                                onChange={(e) =>
                                    updateField(
                                        "type",
                                        e.target.value
                                    )
                                }
                                className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none ${
                                    errors.type?.length
                                        ? "border-red-500 bg-red-50"
                                        : "border-slate-200 focus:border-blue-500"
                                }`}
                            >
                                <option value="cash">
                                    Наличные
                                </option>
                                <option value="cashless">
                                    Безнал
                                </option>
                            </select>

                            {errors.type?.map((message, index) => (
                                <p
                                    key={index}
                                    className="mt-1 text-xs text-red-600"
                                >
                                    {message}
                                </p>
                            ))}
                        </div>

                    </div>

                    {/* Footer */}
                    <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm hover:bg-slate-50"
                        >
                            Отмена
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading && (
                                <Loader2
                                    size={16}
                                    className="animate-spin"
                                />
                            )}

                            {isEditing
                                ? "Сохранить изменения"
                                : "Создать фискализацию"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
