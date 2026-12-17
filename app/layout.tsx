export const metadata = { title: "Full Marks" };
export const viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: 680, margin: "0 auto", padding: 16, lineHeight: 1.5 }}>
        {children}
      </body>
    </html>
  );
}
