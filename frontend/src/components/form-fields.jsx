"use client";

import { Controller } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function TextField({ control, name, id = name, label, description, multiline, ...props }) {
  const Component = multiline ? Textarea : Input;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Component {...field} value={field.value ?? ""} id={id} aria-invalid={fieldState.invalid} {...props} />
          {description && <FieldDescription>{description}</FieldDescription>}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}

export function SwitchField({ control, name, label }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal">
          <Switch id={name} checked={field.value} onCheckedChange={field.onChange} />
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
        </Field>
      )}
    />
  );
}

export function SelectField({ control, name, label, options, placeholder, className }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <OptionSelect id={name} options={options} value={field.value == null ? null : String(field.value)} onChange={field.onChange} placeholder={placeholder} aria-invalid={fieldState.invalid} className={cn("w-full", className)} />
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}

// options: { value: label } বা ক্রম ঠিক রাখতে [[value, label]]
export function OptionSelect({ options, value, onChange, className, placeholder, ...props }) {
  const items = (Array.isArray(options) ? options : Object.entries(options)).map(([v, label]) => ({ value: String(v), label }));
  return (
    <Select items={items} value={value} onValueChange={onChange}>
      <SelectTrigger className={className} {...props}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((i) => (
          <SelectItem key={i.value} value={i.value}>
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
