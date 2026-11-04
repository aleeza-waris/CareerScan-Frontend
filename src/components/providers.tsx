'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider, type ThemeConfig } from 'antd';
import { queryClient } from '@/lib/queryClient';
import AntdAppProvider from './AntdAppProvider';

const careerScanTheme: ThemeConfig = {
  token: {
    colorPrimary: '#F2765E',
    colorInfo: '#315B8C',
    colorText: '#413333',
    colorBgBase: '#FFFFFF',
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F5EBDD',
    colorBorder: '#E5DCD0',
    borderRadius: 8,
    fontFamily: 'var(--font-geist-sans), Arial, sans-serif',
  },
};

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={careerScanTheme}>
      <AntdAppProvider>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </AntdAppProvider>
    </ConfigProvider>
  );
}
