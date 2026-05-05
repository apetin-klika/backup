import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import type { UseFormProps, FieldValues } from 'react-hook-form';
import type { ZodType } from 'zod';

interface UseEntityFormOptions<T extends FieldValues> extends Omit<UseFormProps<T>, 'resolver'> {
  schema: ZodType<T>;
  onSubmit?: (data: T) => Promise<void> | void;
  resetOnOpen?: boolean;
  open?: boolean;
}

export function useEntityForm<T extends FieldValues>({
  schema,
  onSubmit,
  resetOnOpen = true,
  open,
  ...formOptions
}: UseEntityFormOptions<T>) {
  const form = useForm<T>({
    resolver: zodResolver(schema as any),
    mode: 'onChange',
    reValidateMode: 'onChange',
    ...formOptions,
  });

  // Reset form when modal opens/closes
  useEffect(() => {
    if (resetOnOpen && open === false) {
      form.reset();
    }
  }, [open, resetOnOpen, form]);

  const handleSubmit = form.handleSubmit(async (data) => {
    if (onSubmit) {
      await onSubmit(data);
    }
  });

  return {
    ...form,
    onSubmit: handleSubmit,
  };
}