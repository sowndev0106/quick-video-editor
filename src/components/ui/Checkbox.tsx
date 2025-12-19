import { forwardRef, InputHTMLAttributes } from "react";
import { Check } from "lucide-react";
import { cn } from "@/utils";

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  description?: string;
  indeterminate?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, description, indeterminate, checked, ...props }, ref) => {
    return (
      <label className={cn("flex items-start gap-3 cursor-pointer group", props.disabled && "cursor-not-allowed opacity-50", className)}>
        <div className="relative flex-shrink-0">
          <input
            ref={ref}
            type="checkbox"
            checked={checked}
            className="peer sr-only"
            {...props}
          />
          <div
            className={cn(
              "w-5 h-5 rounded border-2 transition-colors flex items-center justify-center",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/20",
              checked || indeterminate
                ? "bg-indigo-600 border-indigo-600"
                : "border-gray-300 bg-white group-hover:border-gray-400"
            )}
          >
            {checked && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
            {indeterminate && !checked && (
              <div className="w-2.5 h-0.5 bg-white rounded-full" />
            )}
          </div>
        </div>
        {(label || description) && (
          <div className="flex flex-col">
            {label && (
              <span className="text-sm font-medium text-gray-700">{label}</span>
            )}
            {description && (
              <span className="text-xs text-gray-500">{description}</span>
            )}
          </div>
        )}
      </label>
    );
  }
);

Checkbox.displayName = "Checkbox";
