import { redirect } from 'next/navigation';

export default function BrokersRedirect() {
  redirect('/app/admin/brokers');
}
