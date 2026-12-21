"use client";

import { Controller } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export function TextField({ control, name, label, description, multiline, ...props }) {
  const Component = multiline ? Textarea : Input;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Component {...field} value={field.value ?? ""} id={name} aria-invalid={fieldState.invalid} {...props} />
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

// options: { value: label }
export function OptionSelect({ options, value, onChange, className, ...props }) {
  const items = Object.entries(options).map(([v, label]) => ({ value: v, label }));
  return (
    <Select items={items} value={value} onValueChange={onChange}>
      <SelectTrigger className={className} {...props}>
        <SelectValue />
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
