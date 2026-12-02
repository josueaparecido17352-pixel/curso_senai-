import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Expõe apenas variáveis VITE_* e NEXT_PUBLIC_* para o cliente.
  // SUPABASE_SECRET_KEY e SUPABASE_JWKS_URL nunca entram no bundle do navegador.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
});
