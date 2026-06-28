import { useParams } from 'react-router-dom';
import { PortalPage } from '@/features/portal/pages/PortalPage';

export function PortalRoute() {
  const { token = '' } = useParams();
  return <PortalPage token={token} />;
}
