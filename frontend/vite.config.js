import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // L'API n'autorise que cette adresse (FRONT_ORIGIN) : si le port est pris, mieux vaut s'arrêter qu'en changer.
    port: 5173,
    strictPort: true,
    // Le navigateur ne voit qu'une seule adresse pour le front et l'API : le cookie de session pourra être SameSite=Strict.
    // Seulement pendant le développement : en ligne, c'est Nginx qui fera ce relais.
    proxy: {
      '/api': 'http://127.0.0.1:3000',
    },
  },
})
