import type { Metadata } from 'next';
import { APP_NAME } from '@/config';
import { Presentation } from '@/features/about/Presentation';

export const metadata: Metadata = {
  title: `Hỏi đáp và người làm, ${APP_NAME}`,
  description: 'Cách dùng photobooth, ảnh của bạn đi đâu, và người đã làm ra nó: Nguyễn Minh, creative developer ở Hà Nội, nhận dự án freelance.',
};
export default function Page() { return <Presentation />; }
