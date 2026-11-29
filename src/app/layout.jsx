import '../styles/app.css';

export const metadata = {
  title: 'आकाश पंचांग',
  description: 'आकाश पंचांग: आज की तिथि, वार, नक्षत्र, योग, करण, सौर-चान्द्र मास, गते, ऋतु, अयन, ग्रह स्थिति और जीवंत आकाश।',
  icons: {
    icon: '/icons/icon32.png',
    apple: '/icons/icon128.png',
  },
};

export const viewport = {
  themeColor: '#05070F',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="hi">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Tiro+Devanagari+Hindi&display=swap"
        />
      </head>
      <body style={{ margin: 0, background: '#05070F' }}>{children}</body>
    </html>
  );
}
