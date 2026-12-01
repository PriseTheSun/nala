import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { NumericFormat } from "react-number-format";
import { centsToDecimal, decimalToCents } from "../lib/currency";
import { money } from "../lib/finance";

type MoneyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "step"
> & {
  /** Values and limits are always integer cents, including the named form value. */
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (cents: string) => void;
  min?: number;
  max?: number;
};

export function MoneyInput({
  value,
  defaultValue = "",
  onValueChange,
  name,
  min = 0,
  max = 100_000_000_000,
  className = "",
  ...props
}: MoneyInputProps) {
  const [internalValue, setInternalValue] = useState(String(defaultValue));
  const cents = String(value ?? internalValue);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const number = Number(cents);
    const error = cents === "" ? ""
      : !/^-?\d+$/.test(cents) || !Number.isSafeInteger(number)
        ? "Informe um valor monetário válido."
        : number < min ? `Informe um valor a partir de ${money(min)}.`
          : number > max ? `Informe um valor de até ${money(max)}.` : "";
    input.current?.setCustomValidity(error);
  }, [cents, min, max]);
  return (
    <>
      <NumericFormat
        {...props}
        getInputRef={input}
        className={`input money-input ${className}`.trim()}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="R$ 0,00"
        prefix="R$ "
        thousandSeparator="."
        decimalSeparator=","
        decimalScale={2}
        fixedDecimalScale
        allowNegative
        valueIsNumericString
        value={centsToDecimal(cents)}
        onValueChange={(values, source) => {
          if (source.source === "prop") return;
          const next = decimalToCents(values.value);
          setInternalValue(next);
          onValueChange?.(next);
        }}
      />
      {name && <input type="hidden" name={name} value={cents} disabled={props.disabled} />}
    </>
  );
}
