import type { Metadata } from 'next';
import { APP_NAME } from '@/config';
import { Presentation } from '@/features/about/Presentation';

export const metadata: Metadata = {
  title: `Hỏi đáp, ${APP_NAME}`,
  description: 'Cách dùng photobooth, ảnh của bạn đi đâu, và Nguyễn Minh, người làm ra nó: creative developer ở Hà Nội, đang nhận việc freelance.',
};
export default function Page() { return <Presentation />; }
