import { lazy } from 'react';
import { useParams } from 'react-router-dom';
import z from 'zod';
const NotFoundPage = lazy(() => import('../../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const ParamsSchema = z.object({
  deviceId: z.uuid().optional(),
  id: z.uuid().optional(),
  customerId: z.uuid().optional(),
});

export const ValidatedRoute: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { deviceId, id, customerId } = useParams<{ deviceId?: string; id?: string; customerId?: string }>();

  if (ParamsSchema.safeParse({ deviceId, id, customerId }).success === false) {
    return <NotFoundPage />;
  }

  return <>{children}</>;
};
