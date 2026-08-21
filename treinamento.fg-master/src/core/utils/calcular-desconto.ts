/**
 * Calcula o valor final de um produto após aplicar um desconto percentual.
 *
 * @param valor - valor original do produto (deve ser maior ou igual a zero)
 * @param percentualDesconto - percentual de desconto a ser aplicado (0 a 100)
 * @returns o valor final, já com o desconto aplicado
 */
export function calcularDesconto(valor: number, percentualDesconto: number): number {
    if (valor < 0) {
        throw new Error('O valor não pode ser negativo.');
    }

    if (percentualDesconto < 0 || percentualDesconto > 100) {
        throw new Error('O percentual de desconto deve estar entre 0 e 100.');
    }

    const valorDoDesconto = (valor * percentualDesconto) / 100;

    return valor - valorDoDesconto;
}
