import './globals.css';
import PublicNav from '@/components/PublicNav';
import PageWrapper from '@/components/PageWrapper';

export const metadata = {
  title: 'Digital Heroes | Play Golf, Change the World',
  description: 'Join the ultimate subscription platform combining golf performance tracking, monthly rewards, and charity fundraising.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <PublicNav />
        <PageWrapper>{children}</PageWrapper>
      </body>
    </html>
  );
}
