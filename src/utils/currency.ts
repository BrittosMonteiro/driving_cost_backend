// Utilitário genérico: qualquer módulo pode usar. Dinheiro é guardado em centavos.

/** Converte centavos (formato do banco) para reais. */
export const centsToReais = (cents: number): number => cents / 100;

/** Converte reais para centavos, arredondando para evitar 0.1 + 0.2. */
export const reaisToCents = (reais: number): number => Math.round(reais * 100);
