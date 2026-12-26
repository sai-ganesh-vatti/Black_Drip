/**
 * /customizer layout — intentionally bare.
 * Opts OUT of the root layout's Navbar / Footer / <main> wrapper
 * so the 3D customizer can take 100dvh with its own grid.
 * Fonts follow the Black Drip studio design (Mona Sans, Commissioner, Red Hat Mono).
 */
export default function CustomizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@500;600;700&family=Commissioner:wght@400;500;600&family=Red+Hat+Mono:wght@400;500&display=swap"
        rel="stylesheet"
      />
      {children}
    </>
  );
}
