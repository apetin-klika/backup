import { useEffect, useRef } from 'react';

export const usePrevious = <TValue>(value: TValue) => {
  const ref = useRef<TValue | null>(null);

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
};
