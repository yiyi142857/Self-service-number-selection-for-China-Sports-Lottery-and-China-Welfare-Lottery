import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '好运选号台｜体彩福彩随机选号工具',
  description: '可在本地运行的体育彩票、福利彩票数字彩随机与手动选号工具。',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
