import { defineConfig } from 'vitest/config'

// Configuração própria dos testes: sem os plugins do TanStack Start, só os atalhos @/ do tsconfig.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/**/*.test.{ts,js}'],
    environment: 'node',
  },
})
