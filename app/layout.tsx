import "./globals.css";
import Sync from "./Sync";

// Reading comfort is applied before the page shows, so there is no flash.
const COMFORT = `try{var c=JSON.parse(localStorage.getItem("fm:comfort")||"{}");var d=document.documentElement;for(var k in c)d.dataset[k]=c[k];if(c.font==="readable"){var l=document.createElement("link");l.id="fm-readable";l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap";document.head.appendChild(l)}}catch(e){}`;

export const metadata = {
  title: "Full Marks",
  description: "Theory practice from your own class notes.",
};
export const viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: COMFORT }} /></head>
      <body>
        {children}
        <Sync />
      </body>
    </html>
  );
}
