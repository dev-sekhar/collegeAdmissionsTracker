import './globals.css';

export const metadata = {
  title: 'Admissions Atlas | University admissions explorer',
  description: 'Undergraduate programme research, application dates and entry requirements with official sources.',
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
