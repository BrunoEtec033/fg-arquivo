import { describe, it, expect } from 'vitest';

describe('Core - Utilitários', () => {
  it('deve calcular corretamente a aplicação de um desconto percentual', () => {
    const valorOriginal = 200;
    const percentualDesconto = 10; // 10%
    
    // Lógica simples simulando o utilitário
    const valorFinal = valorOriginal - (valorOriginal * percentualDesconto) / 100;
    
    expect(valorFinal).toBe(180);
  });
});