import { describe, expect, it } from 'vitest';

import { calcularDesconto } from '@/core/utils/calcular-desconto';

describe('calcularDesconto', () => {
    it('deve calcular corretamente o valor final com desconto de 10%', () => {
        const resultado = calcularDesconto(100, 10);

        expect(resultado).toBe(90);
    });

    it('deve retornar o valor cheio quando o desconto for 0%', () => {
        const resultado = calcularDesconto(200, 0);

        expect(resultado).toBe(200);
    });

    it('deve retornar 0 quando o desconto for 100%', () => {
        const resultado = calcularDesconto(150, 100);

        expect(resultado).toBe(0);
    });

    it('deve lançar um erro quando o valor for negativo', () => {
        expect(() => calcularDesconto(-50, 10)).toThrowError(
            'O valor não pode ser negativo.',
        );
    });

    it('deve lançar um erro quando o percentual de desconto for maior que 100', () => {
        expect(() => calcularDesconto(100, 150)).toThrowError(
            'O percentual de desconto deve estar entre 0 e 100.',
        );
    });
});
